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

const roomManager = new RoomManager();

const server = Bun.serve<SocketData>({
  port: SERVER_CONFIG.PORT,
  hostname: SERVER_CONFIG.HOST,

  fetch(req, server) {
    const url = new URL(req.url);

    // Health check
    if (url.pathname === "/health") {
      return new Response("OK", { status: 200 });
    }

    // Room list API
    if (url.pathname === "/api/rooms") {
      return Response.json(roomManager.getRoomList());
    }

    // WebSocket upgrade
    if (url.pathname === "/ws") {
      const success = server.upgrade(req, {
        data: { playerId: 0, roomId: null } satisfies SocketData,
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
