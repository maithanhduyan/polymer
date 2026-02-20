// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Message Handler (parse & validate client commands)
// ═══════════════════════════════════════════════════════════════

import type { ClientMessage } from "@polymer/shared";

export interface SocketData {
  playerId: number;
  roomId: string | null;
  accountId: string | null;
  authToken: string | null;
  username: string | null;
}

/** Parse raw WebSocket message into typed ClientMessage */
export function parseClientMessage(raw: string | Buffer): ClientMessage | null {
  try {
    const text = typeof raw === "string" ? raw : raw.toString("utf-8");
    const msg = JSON.parse(text);
    if (!msg || typeof msg.type !== "string") return null;
    return msg as ClientMessage;
  } catch {
    return null;
  }
}
