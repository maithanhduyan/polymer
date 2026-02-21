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
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000; // ms
  private shouldReconnect = true;
  onDisconnect?: () => void;
  onReconnecting?: (attempt: number) => void;

  constructor(url: string = GAME_CONFIG.SERVER_URL) {
    this.url = url;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log("[Socket] Connected to server");
        this.reconnectAttempts = 0;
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
        this.onDisconnect?.();
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.attemptReconnect();
        }
      };
    });
  }

  private attemptReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.min(this.reconnectAttempts, 3);
    console.log(`[Socket] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    this.onReconnecting?.(this.reconnectAttempts);

    setTimeout(() => {
      if (!this.shouldReconnect) return;
      const ws = new WebSocket(this.url);

      ws.onopen = () => {
        console.log("[Socket] Reconnected");
        this.ws = ws;
        this.reconnectAttempts = 0;
        this.setupMessageHandler(ws);
      };

      ws.onerror = () => {
        // Will trigger onclose which retries
      };

      ws.onclose = () => {
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.attemptReconnect();
        }
      };

      this.setupMessageHandler(ws);
    }, delay);
  }

  private setupMessageHandler(ws: WebSocket): void {
    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        for (const handler of this.handlers) {
          handler(msg);
        }
      } catch (e) {
        console.error("[Socket] Failed to parse message:", e);
      }
    };
  }

  send(msg: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  onMessage(handler: MessageHandler): void {
    this.handlers.push(handler);
  }

  removeHandler(handler: MessageHandler): void {
    const idx = this.handlers.indexOf(handler);
    if (idx !== -1) this.handlers.splice(idx, 1);
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.ws?.close();
    this.ws = null;
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
