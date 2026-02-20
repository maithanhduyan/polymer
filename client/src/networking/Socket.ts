// ═══════════════════════════════════════════════════════════════
// Polymer Wars — WebSocket Connection Manager
// ═══════════════════════════════════════════════════════════════

import type { ClientMessage, ServerMessage } from "@polymer/shared";
import { GAME_CONFIG } from "../config.js";

type MessageHandler = (msg: ServerMessage) => void;

export class Socket {
  private ws: WebSocket | null = null;
  private handlers: MessageHandler[] = [];
  private url: string;

  constructor(url: string = GAME_CONFIG.SERVER_URL) {
    this.url = url;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log("[Socket] Connected to server");
        resolve();
      };

      this.ws.onerror = (e) => {
        console.error("[Socket] Error:", e);
        reject(e);
      };

      this.ws.onmessage = (event) => {
        try {
          const msg: ServerMessage = JSON.parse(event.data);
          for (const handler of this.handlers) {
            handler(msg);
          }
        } catch (e) {
          console.error("[Socket] Failed to parse message:", e);
        }
      };

      this.ws.onclose = () => {
        console.log("[Socket] Disconnected");
      };
    });
  }

  send(msg: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  onMessage(handler: MessageHandler): void {
    this.handlers.push(handler);
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
