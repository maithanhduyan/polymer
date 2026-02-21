// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Bun WebSocket Server Entry Point
// ═══════════════════════════════════════════════════════════════

import {
  ClientMessageType,
  GameMode,
  ServerMessageType,
} from "@polymer/shared";
import { SERVER_CONFIG } from "./config.js";
import { RoomManager } from "./room/RoomManager.js";
import { parseClientMessage, type SocketData } from "./networking/MessageHandler.js";
import { sendMessage } from "./networking/StateSyncer.js";
import { registerAccount, loginAccount, validateSession, logout } from "./auth/AuthSystem.js";
import { checkRateLimit, validateCommand, cleanupPlayer } from "./auth/AntiCheat.js";
import { getDatabase } from "./db/Database.js";

const roomManager = new RoomManager();

const server = Bun.serve<SocketData>({
  port: SERVER_CONFIG.PORT,
  hostname: SERVER_CONFIG.HOST,

  fetch(req, server) {
    const url = new URL(req.url);

    // Health check (enhanced with metrics)
    if (url.pathname === "/health") {
      const roomList = roomManager.getRoomList();
      const totalPlayers = roomList.reduce((acc, r) => acc + r.players, 0);
      const mem = process.memoryUsage();
      return Response.json({
        status: "ok",
        uptime: Math.floor(process.uptime()),
        rooms: roomList.length,
        players: totalPlayers,
        memoryMB: Math.round(mem.heapUsed / 1024 / 1024),
        version: "6.0.0",
      });
    }

    // Prometheus-compatible metrics endpoint
    if (url.pathname === "/metrics") {
      const rooms = roomManager.getRoomList();
      const totalPlayers = rooms.reduce((acc, r) => acc + r.players, 0);
      const mem = process.memoryUsage();
      const lines = [
        "# HELP polymer_rooms_total Number of active game rooms",
        "# TYPE polymer_rooms_total gauge",
        `polymer_rooms_total ${rooms.length}`,
        "# HELP polymer_players_total Number of connected players",
        "# TYPE polymer_players_total gauge",
        `polymer_players_total ${totalPlayers}`,
        "# HELP polymer_uptime_seconds Server uptime in seconds",
        "# TYPE polymer_uptime_seconds gauge",
        `polymer_uptime_seconds ${Math.floor(process.uptime())}`,
        "# HELP polymer_memory_heap_bytes Heap memory used",
        "# TYPE polymer_memory_heap_bytes gauge",
        `polymer_memory_heap_bytes ${mem.heapUsed}`,
        "# HELP polymer_memory_rss_bytes RSS memory",
        "# TYPE polymer_memory_rss_bytes gauge",
        `polymer_memory_rss_bytes ${mem.rss}`,
      ];
      return new Response(lines.join("\n") + "\n", {
        status: 200,
        headers: { "Content-Type": "text/plain; version=0.0.4" },
      });
    }

    // Room list API
    if (url.pathname === "/api/rooms") {
      return Response.json(roomManager.getRoomList());
    }

    // Leaderboard REST API
    if (url.pathname === "/api/leaderboard") {
      const page = Number(url.searchParams.get("page") ?? "0");
      const pageSize = Math.min(Number(url.searchParams.get("pageSize") ?? "20"), 100);
      return getDatabase().getLeaderboard(page, pageSize).then((data) => Response.json(data));
    }

    // Profile REST API
    if (url.pathname.startsWith("/api/profile/")) {
      const accountId = url.pathname.slice("/api/profile/".length);
      return getDatabase().getProfile(accountId).then((profile) => {
        if (!profile) return new Response("Not found", { status: 404 });
        return Response.json(profile);
      });
    }

    // Match history REST API
    if (url.pathname.startsWith("/api/matches/")) {
      const accountId = url.pathname.slice("/api/matches/".length);
      const page = Number(url.searchParams.get("page") ?? "0");
      const pageSize = Math.min(Number(url.searchParams.get("pageSize") ?? "10"), 50);
      return getDatabase().getMatchHistory(accountId, page, pageSize).then((data) => Response.json(data));
    }

    // WebSocket upgrade
    if (url.pathname === "/ws") {
      const success = server.upgrade(req, {
        data: {
          playerId: 0,
          roomId: null,
          accountId: null,
          authToken: null,
          username: null,
        } satisfies SocketData,
      });
      if (success) return undefined;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    return new Response("Polymer Wars Server", { status: 200 });
  },

  websocket: {
    open(_ws) {
      console.log("[WS] Client connected");
    },

    message(ws, raw) {
      const msg = parseClientMessage(raw as string);
      if (!msg) return;

      // ── Auth messages (no room/rate-limit needed) ──
      switch (msg.type) {
        case ClientMessageType.LOGIN: {
          loginAccount(msg.username, msg.password).then((result) => {
            if (result.success) {
              ws.data.accountId = result.data.account.id;
              ws.data.authToken = result.data.token;
              ws.data.username = result.data.account.username;
              sendMessage(ws, {
                type: ServerMessageType.AUTH_SUCCESS,
                token: result.data.token,
                account: result.data.account,
              });
            } else {
              sendMessage(ws, {
                type: ServerMessageType.AUTH_ERROR,
                message: result.error.message,
              });
            }
          });
          return;
        }
        case ClientMessageType.REGISTER: {
          registerAccount(msg.username, msg.password, msg.displayName).then((result) => {
            if (result.success) {
              ws.data.accountId = result.data.account.id;
              ws.data.authToken = result.data.token;
              ws.data.username = result.data.account.username;
              sendMessage(ws, {
                type: ServerMessageType.AUTH_SUCCESS,
                token: result.data.token,
                account: result.data.account,
              });
            } else {
              sendMessage(ws, {
                type: ServerMessageType.AUTH_ERROR,
                message: result.error.message,
              });
            }
          });
          return;
        }
        case ClientMessageType.AUTH_TOKEN: {
          validateSession(msg.token).then((result) => {
            if (result.success) {
              ws.data.accountId = result.data.accountId;
              ws.data.authToken = msg.token;
              ws.data.username = result.data.account.username;
              sendMessage(ws, {
                type: ServerMessageType.AUTH_SUCCESS,
                token: msg.token,
                account: result.data.account,
              });
            } else {
              sendMessage(ws, {
                type: ServerMessageType.AUTH_ERROR,
                message: result.error.message,
              });
            }
          });
          return;
        }
        case ClientMessageType.LOGOUT: {
          if (ws.data.authToken) {
            logout(ws.data.authToken);
          }
          ws.data.accountId = null;
          ws.data.authToken = null;
          ws.data.username = null;
          sendMessage(ws, { type: ServerMessageType.LOGGED_OUT });
          return;
        }
        case ClientMessageType.GET_PROFILE: {
          const targetId = msg.accountId ?? ws.data.accountId;
          if (!targetId) {
            sendMessage(ws, { type: ServerMessageType.AUTH_ERROR, message: "Not authenticated" });
            return;
          }
          getDatabase().getProfile(targetId).then((profile) => {
            if (profile) {
              sendMessage(ws, { type: ServerMessageType.PROFILE, profile });
            } else {
              sendMessage(ws, { type: ServerMessageType.AUTH_ERROR, message: "Profile not found" });
            }
          });
          return;
        }
        case ClientMessageType.GET_LEADERBOARD: {
          getDatabase().getLeaderboard(msg.page, msg.pageSize).then((data) => {
            sendMessage(ws, {
              type: ServerMessageType.LEADERBOARD,
              entries: data.entries,
              total: data.total,
              page: msg.page,
            });
          });
          return;
        }
        case ClientMessageType.GET_MATCH_HISTORY: {
          const targetId = msg.accountId ?? ws.data.accountId;
          if (!targetId) {
            sendMessage(ws, { type: ServerMessageType.AUTH_ERROR, message: "Not authenticated" });
            return;
          }
          getDatabase().getMatchHistory(targetId, msg.page, msg.pageSize).then((data) => {
            sendMessage(ws, {
              type: ServerMessageType.MATCH_HISTORY,
              matches: data.matches,
              total: data.total,
              page: msg.page,
            });
          });
          return;
        }
      }

      // ── Anti-cheat: rate limiting ──
      const currentTick = ws.data.roomId
        ? (roomManager.getRoom(ws.data.roomId)?.currentTick ?? 0)
        : 0;
      const rlResult = checkRateLimit(ws.data.playerId, currentTick);
      if (!rlResult.allowed) {
        sendMessage(ws, { type: ServerMessageType.ERROR, message: rlResult.message ?? "Rate limited" });
        return;
      }

      // ── Anti-cheat: command validation ──
      const cmdResult = validateCommand(ws.data.playerId, msg);
      if (!cmdResult.allowed) {
        sendMessage(ws, { type: ServerMessageType.ERROR, message: cmdResult.message ?? "Invalid command" });
        return;
      }

      // ── Gameplay messages ──
      switch (msg.type) {
        case ClientMessageType.CREATE_ROOM: {
          try {
            const room = roomManager.createRoom(msg.gameMode ?? GameMode.FFA);
            const player = room.addPlayer(msg.playerName, ws);
            if (player) {
              sendMessage(ws, { type: ServerMessageType.ROOM_CREATED, roomId: room.id });
              sendMessage(ws, {
                type: ServerMessageType.ROOM_JOINED,
                roomId: room.id,
                playerId: player.id,
              });
            }
          } catch (e) {
            sendMessage(ws, {
              type: ServerMessageType.ERROR,
              message: (e as Error).message,
            });
          }
          break;
        }

        case ClientMessageType.JOIN_ROOM: {
          const room = roomManager.getRoom(msg.roomId);
          if (!room) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Room not found" });
            return;
          }
          const player = room.addPlayer(msg.playerName, ws);
          if (!player) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Cannot join room" });
            return;
          }
          sendMessage(ws, {
            type: ServerMessageType.ROOM_JOINED,
            roomId: room.id,
            playerId: player.id,
          });
          break;
        }

        case ClientMessageType.LEAVE_ROOM: {
          if (ws.data.roomId) {
            const room = roomManager.getRoom(ws.data.roomId);
            if (room) {
              room.removePlayer(ws.data.playerId);
              if (room.playerCount === 0) {
                roomManager.removeRoom(room.id);
              }
            }
            ws.data.roomId = null;
            ws.data.playerId = 0;
            sendMessage(ws, { type: ServerMessageType.ROOM_LEFT });
          }
          break;
        }

        case ClientMessageType.SPECTATE: {
          const room = roomManager.getRoom(msg.roomId);
          if (!room) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Room not found" });
            return;
          }
          room.addSpectator(msg.playerName, ws);
          sendMessage(ws, {
            type: ServerMessageType.ROOM_JOINED,
            roomId: room.id,
            playerId: 0, // spectators have no player id
          });
          break;
        }

        case ClientMessageType.RECONNECT: {
          const room = roomManager.getRoom(msg.roomId);
          if (!room) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Room not found" });
            return;
          }
          const reconnected = room.reconnectPlayer(msg.token, ws);
          if (!reconnected) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Reconnect failed: invalid token or timeout" });
            return;
          }
          sendMessage(ws, {
            type: ServerMessageType.ROOM_JOINED,
            roomId: room.id,
            playerId: reconnected.id,
          });
          break;
        }

        default: {
          // Forward gameplay commands to room
          if (ws.data.roomId) {
            const room = roomManager.getRoom(ws.data.roomId);
            if (room) {
              room.handleMessage(ws.data.playerId, msg);
            }
          }
          break;
        }
      }
    },

    close(ws) {
      console.log("[WS] Client disconnected");
      cleanupPlayer(ws.data.playerId);
      if (ws.data.roomId) {
        const room = roomManager.getRoom(ws.data.roomId);
        if (room) {
          room.removePlayer(ws.data.playerId);
          if (room.playerCount === 0) {
            roomManager.removeRoom(room.id);
          }
        }
      }
    },
  },
});

console.log(`
╔═══════════════════════════════════════════╗
║       ⚔️  POLYMER WARS SERVER ⚔️          ║
║  Running on ${server.hostname}:${server.port}              ║
║  WebSocket: ws://${server.hostname}:${server.port}/ws     ║
╚═══════════════════════════════════════════╝
`);
