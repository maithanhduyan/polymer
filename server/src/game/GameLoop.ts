// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Game Loop (20 ticks/second)
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";
import type { GameState } from "./GameState.js";
import type { Player } from "../room/Player.js";

export type TickCallback = (state: GameState, players: Map<number, Player>) => void;

export class GameLoop {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private state: GameState;
  private players: Map<number, Player>;
  private onTick: TickCallback;

  constructor(state: GameState, players: Map<number, Player>, onTick: TickCallback) {
    this.state = state;
    this.players = players;
    this.onTick = onTick;
  }

  start(): void {
    if (this.intervalId) return;
    console.log(`[GameLoop] Starting at ${BALANCE.TICK_RATE} ticks/s`);
    this.intervalId = setInterval(() => {
      this.state.tick++;
      this.onTick(this.state, this.players);
    }, BALANCE.TICK_INTERVAL_MS);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("[GameLoop] Stopped");
    }
  }

  get isRunning(): boolean {
    return this.intervalId !== null;
  }
}
