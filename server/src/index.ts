// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Bun WebSocket Server Entry Point
// ═══════════════════════════════════════════════════════════════

import {
  ClientMessageType,
  GameMode,
  ServerMessageType,
  MatchmakingRegion,
  QueueStatus,
} from "@polymer/shared";
import { SERVER_CONFIG } from "./config.js";
import { RoomManager } from "./room/RoomManager.js";
import { parseClientMessage, type SocketData } from "./networking/MessageHandler.js";
import { sendMessage } from "./networking/StateSyncer.js";
import { registerAccount, loginAccount, validateSession, logout } from "./auth/AuthSystem.js";
import { checkRateLimit, validateCommand, cleanupPlayer } from "./auth/AntiCheat.js";
import { getDatabase } from "./db/Database.js";
import { getMatchmakingQueue } from "./matchmaking/MatchmakingQueue.js";
import { getSeasonManager } from "./season/SeasonManager.js";
import { getAchievementManager } from "./social/AchievementManager.js";
import { getSocialManager } from "./social/SocialManager.js";
import { getNotificationManager } from "./social/NotificationManager.js";

const roomManager = new RoomManager();
const matchmaking = getMatchmakingQueue();
const season = getSeasonManager();
const achievements = getAchievementManager();
const social = getSocialManager();
const notifications = getNotificationManager();

// ── Wire matchmaking callbacks ──
matchmaking.start(
  (match) => {
    try {
      const room = roomManager.createRoom(match.gameMode);
      for (const player of match.players) {
        const cb = connectedSockets.get(player.accountId);
        if (cb) {
          sendMessage(cb, {
            type: ServerMessageType.QUEUE_MATCHED,
            roomId: room.id,
            region: match.region,
            serverHost: `${SERVER_CONFIG.HOST}:${SERVER_CONFIG.PORT}`,
          });
          notifications.notifyMatchFound(player.accountId, match.gameMode);
        }
      }
    } catch (e) {
      console.error("[Matchmaking] Failed to create room for match:", e);
    }
  },
  (accountId, update) => {
    const ws = connectedSockets.get(accountId);
    if (ws) {
      sendMessage(ws, { type: ServerMessageType.QUEUE_UPDATE, update });
    }
  },
);

// Track connected sockets by accountId for push notifications
const connectedSockets = new Map<string, import("bun").ServerWebSocket<SocketData>>();

// Helper to push notification to connected player
function pushNotification(accountId: string, notification: import("@polymer/shared").GameNotification): void {
  const ws = connectedSockets.get(accountId);
  if (ws) {
    sendMessage(ws, { type: ServerMessageType.NOTIFICATION_NEW, notification });
  }
}

// Override social manager callbacks to use push
social.setCallbacks(
  (accountId, status) => {
    const ws = connectedSockets.get(accountId);
    if (ws) {
      sendMessage(ws, { type: ServerMessageType.FRIEND_STATUS_CHANGED, accountId, onlineStatus: status });
    }
  },
  (accountId, notification) => {
    pushNotification(accountId, notification);
  },
);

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

    // Season REST API
    if (url.pathname === "/api/season") {
      return Response.json(season.getSeason());
    }

    // Achievements REST API
    if (url.pathname === "/api/achievements") {
      return Response.json(achievements.getAllAchievements());
    }

    // Queue stats REST API
    if (url.pathname === "/api/queue/stats") {
      return Response.json(matchmaking.getStats());
    }

    // Social stats REST API
    if (url.pathname === "/api/social/stats") {
      return Response.json(social.getStats());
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

    async message(ws, raw) {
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
              // Track socket and social
              connectedSockets.set(result.data.account.id, ws);
              social.registerUser(result.data.account.id, result.data.account.username, result.data.account.displayName, 1000);
              social.setOnline(result.data.account.id);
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
              // Track socket and social
              connectedSockets.set(result.data.account.id, ws);
              social.registerUser(result.data.account.id, result.data.account.username, result.data.account.displayName, 1000);
              social.setOnline(result.data.account.id);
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
              // Track socket and social
              connectedSockets.set(result.data.accountId, ws);
              social.registerUser(result.data.accountId, result.data.account.username, result.data.account.displayName, 1000);
              social.setOnline(result.data.accountId);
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

        // ── Matchmaking ──
        case ClientMessageType.QUEUE_JOIN: {
          if (!ws.data.accountId) {
            sendMessage(ws, { type: ServerMessageType.QUEUE_ERROR, message: "Not authenticated" });
            return;
          }
          const acctProfile = await getDatabase().getProfile(ws.data.accountId);
          matchmaking.enqueue({
            accountId: ws.data.accountId,
            username: ws.data.username ?? "Player",
            elo: acctProfile?.rank?.elo ?? 1000,
            gameMode: msg.gameMode,
            region: msg.region ?? MatchmakingRegion.AUTO,
            queuedAt: Date.now(),
            eloRange: 200,
          });
          social.setInQueue(ws.data.accountId);
          sendMessage(ws, {
            type: ServerMessageType.QUEUE_UPDATE,
            update: {
              status: QueueStatus.QUEUED,
              position: 0,
              estimatedWaitSeconds: 30,
              playersInQueue: matchmaking.getStats().currentQueueSize,
            },
          });
          return;
        }
        case ClientMessageType.QUEUE_LEAVE: {
          if (ws.data.accountId) {
            matchmaking.dequeue(ws.data.accountId);
            social.setOnline(ws.data.accountId);
          }
          return;
        }

        // ── Social / Friends ──
        case ClientMessageType.FRIEND_ADD: {
          if (!ws.data.accountId) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Not authenticated" });
            return;
          }
          const addResult = social.sendFriendRequest(ws.data.accountId, msg.targetUsername);
          if (!addResult.success) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: addResult.error ?? "Failed" });
          } else if (addResult.request) {
            // Notify target if they're online
            const targetWs = connectedSockets.get(addResult.request.toAccountId);
            if (targetWs) {
              sendMessage(targetWs, { type: ServerMessageType.FRIEND_REQUEST_RECEIVED, from: addResult.request });
            }
          }
          return;
        }
        case ClientMessageType.FRIEND_ACCEPT: {
          if (!ws.data.accountId) return;
          const acceptRes = social.acceptFriendRequest(ws.data.accountId, msg.fromAccountId);
          if (!acceptRes.success) {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: acceptRes.error ?? "Failed" });
          }
          // Refresh friend list for both
          const myList = social.getFriendList(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.FRIEND_LIST_RESULT, friends: myList.friends, pendingRequests: myList.pendingRequests });
          return;
        }
        case ClientMessageType.FRIEND_REMOVE: {
          if (!ws.data.accountId) return;
          social.removeFriend(ws.data.accountId, msg.targetAccountId);
          return;
        }
        case ClientMessageType.FRIEND_BLOCK: {
          if (!ws.data.accountId) return;
          social.blockPlayer(ws.data.accountId, msg.targetAccountId);
          return;
        }
        case ClientMessageType.FRIEND_LIST: {
          if (!ws.data.accountId) return;
          const list = social.getFriendList(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.FRIEND_LIST_RESULT, friends: list.friends, pendingRequests: list.pendingRequests });
          return;
        }
        case ClientMessageType.SEND_DM: {
          if (!ws.data.accountId) return;
          const dmResult = social.sendDM(ws.data.accountId, msg.toAccountId, msg.message);
          if (dmResult.success && dmResult.dm) {
            // Push DM to recipient if online
            const recipientWs = connectedSockets.get(msg.toAccountId);
            if (recipientWs) {
              sendMessage(recipientWs, { type: ServerMessageType.DM_RECEIVED, message: dmResult.dm });
            }
          } else {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: dmResult.error ?? "Failed" });
          }
          return;
        }
        case ClientMessageType.GET_DMS: {
          if (!ws.data.accountId) return;
          const dms = social.getDMHistory(ws.data.accountId, msg.withAccountId, msg.page);
          sendMessage(ws, { type: ServerMessageType.DM_HISTORY, messages: dms.messages, total: dms.total });
          return;
        }
        case ClientMessageType.INVITE_TO_MATCH: {
          if (!ws.data.accountId) return;
          social.sendMatchInvite(ws.data.accountId, msg.targetAccountId, msg.roomId);
          const inviterName = ws.data.username ?? "Someone";
          const targetWs = connectedSockets.get(msg.targetAccountId);
          if (targetWs) {
            sendMessage(targetWs, { type: ServerMessageType.MATCH_INVITE_RECEIVED, fromUsername: inviterName, roomId: msg.roomId });
          }
          return;
        }

        // ── Season / Battle Pass ──
        case ClientMessageType.GET_SEASON: {
          const currentSeason = season.getSeason();
          sendMessage(ws, { type: ServerMessageType.SEASON_INFO, season: currentSeason });
          return;
        }
        case ClientMessageType.GET_SEASON_PROGRESS: {
          if (!ws.data.accountId) return;
          const progress = season.getPlayerProgress(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.SEASON_PROGRESS, progress });
          return;
        }
        case ClientMessageType.CLAIM_REWARD: {
          if (!ws.data.accountId) return;
          const claimResult = season.claimReward(ws.data.accountId, msg.tier);
          if (claimResult) {
            sendMessage(ws, { type: ServerMessageType.SEASON_REWARD_CLAIMED, tier: msg.tier, reward: claimResult });
          } else {
            sendMessage(ws, { type: ServerMessageType.ERROR, message: "Cannot claim reward" });
          }
          return;
        }
        case ClientMessageType.BUY_BATTLE_PASS: {
          if (!ws.data.accountId) return;
          season.activateBattlePass(ws.data.accountId);
          const bpProgress = season.getPlayerProgress(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.SEASON_PROGRESS, progress: bpProgress });
          return;
        }

        // ── Achievements ──
        case ClientMessageType.GET_ACHIEVEMENTS: {
          sendMessage(ws, { type: ServerMessageType.ACHIEVEMENTS_LIST, achievements: achievements.getAllAchievements() });
          return;
        }
        case ClientMessageType.GET_MY_ACHIEVEMENTS: {
          if (!ws.data.accountId) return;
          const myAchievements = achievements.getPlayerAchievements(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.PLAYER_ACHIEVEMENTS, achievements: myAchievements });
          return;
        }

        // ── Notifications ──
        case ClientMessageType.GET_NOTIFICATIONS: {
          if (!ws.data.accountId) return;
          const notifs = notifications.getNotifications(ws.data.accountId);
          const unread = notifications.getUnreadCount(ws.data.accountId);
          sendMessage(ws, { type: ServerMessageType.NOTIFICATIONS, notifications: notifs, total: notifs.length, unreadCount: unread });
          return;
        }
        case ClientMessageType.MARK_NOTIFICATION_READ: {
          if (!ws.data.accountId) return;
          notifications.markRead(ws.data.accountId, msg.notificationId);
          return;
        }

        // ── Cluster Status ──
        case ClientMessageType.GET_CLUSTER_STATUS: {
          const roomList = roomManager.getRoomList();
          const totalPlayers = roomList.reduce((acc, r) => acc + r.players, 0);
          sendMessage(ws, {
            type: ServerMessageType.CLUSTER_STATUS,
            status: {
              totalNodes: 1,
              totalRooms: roomList.length,
              totalPlayers,
              totalPlayersInQueue: matchmaking.getStats().currentQueueSize,
              regions: {
                local: { nodes: 1, players: totalPlayers, rooms: roomList.length },
              },
            },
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
      // Clean up social state
      if (ws.data.accountId) {
        social.setOffline(ws.data.accountId);
        matchmaking.dequeue(ws.data.accountId);
        connectedSockets.delete(ws.data.accountId);
        notifications.unregisterPushCallback(ws.data.accountId);
      }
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
