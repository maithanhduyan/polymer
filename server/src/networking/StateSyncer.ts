// ═══════════════════════════════════════════════════════════════
// Polymer Wars — State Syncer (build & send state deltas)
// ═══════════════════════════════════════════════════════════════

import type { ServerMessage } from "@polymer/shared";
import type { ServerWebSocket } from "bun";
import type { SocketData } from "./MessageHandler.js";

/** Send a message to a single client */
export function sendMessage(ws: ServerWebSocket<SocketData>, message: ServerMessage): void {
  ws.send(JSON.stringify(message));
}

/** Broadcast a message to multiple clients */
export function broadcastMessage(
  clients: Iterable<ServerWebSocket<SocketData> | null>,
  message: ServerMessage,
): void {
  const data = JSON.stringify(message);
  for (const ws of clients) {
    if (ws) {
      ws.send(data);
    }
  }
}
