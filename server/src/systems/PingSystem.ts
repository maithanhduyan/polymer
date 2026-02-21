// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Tactical Ping System
// ═══════════════════════════════════════════════════════════════
// Players can drop pings on the map visible to allies.
// Rate-limited (PING_COOLDOWN_TICKS between pings per player).
// Pings expire after PING_DURATION_TICKS.

import { BALANCE } from "@polymer/shared";
import type { PingType, TacticalPing } from "@polymer/shared";

let nextPingId = 1;

export interface PingSystemState {
  activePings: TacticalPing[];
  /** Last tick each player sent a ping (for cooldown). */
  lastPingTick: Map<number, number>;
}

export function createPingSystemState(): PingSystemState {
  return {
    activePings: [],
    lastPingTick: new Map(),
  };
}

/**
 * Attempt to create a ping. Returns the TacticalPing if accepted, null if rate-limited.
 */
export function tryCreatePing(
  state: PingSystemState,
  playerId: number,
  pingType: PingType,
  x: number,
  y: number,
  currentTick: number,
): TacticalPing | null {
  // Check cooldown
  const lastTick = state.lastPingTick.get(playerId) ?? 0;
  if (currentTick - lastTick < BALANCE.PING_COOLDOWN_TICKS) {
    return null;
  }

  // Check max active pings per player
  const playerPings = state.activePings.filter((p) => p.playerId === playerId);
  if (playerPings.length >= BALANCE.PING_MAX_ACTIVE) {
    // Remove oldest player ping to make room
    const oldest = playerPings[0];
    if (oldest) {
      state.activePings = state.activePings.filter((p) => p.id !== oldest.id);
    }
  }

  const ping: TacticalPing = {
    id: nextPingId++,
    type: pingType,
    playerId,
    x,
    y,
    expiresAtTick: currentTick + BALANCE.PING_DURATION_TICKS,
  };

  state.activePings.push(ping);
  state.lastPingTick.set(playerId, currentTick);
  return ping;
}

/** Remove expired pings. Call every tick. */
export function tickPingSystem(
  state: PingSystemState,
  currentTick: number,
): void {
  state.activePings = state.activePings.filter(
    (p) => p.expiresAtTick > currentTick,
  );
}
