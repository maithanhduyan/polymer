// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Diplomacy System (§7)
// Alliance, betray, distress signal
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";
import type { Player } from "../room/Player.js";

export interface Alliance {
  player1Id: number;
  player2Id: number;
  /** Tick when alliance expires */
  expiresAtTick: number;
}

export interface DiplomacyEvent {
  type: "alliance_formed" | "alliance_broken" | "distress_signal";
  player1Id: number;
  player2Id?: number;
  reason?: string;
  x?: number;
  y?: number;
}

export class DiplomacySystem {
  /** Active alliances */
  private alliances = new Map<string, Alliance>();
  /** Per-player betray cooldowns (tick when cooldown ends) */
  private betrayCooldowns = new Map<number, number>();

  private allianceKey(a: number, b: number): string {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  /** Check if two players are currently allied */
  areAllied(a: number, b: number): boolean {
    return this.alliances.has(this.allianceKey(a, b));
  }

  /** Get the current ally of a player (if any) */
  getAllyOf(playerId: number): number | undefined {
    for (const alliance of this.alliances.values()) {
      if (alliance.player1Id === playerId) return alliance.player2Id;
      if (alliance.player2Id === playerId) return alliance.player1Id;
    }
    return undefined;
  }

  /** Request alliance between two players */
  requestAlliance(
    requesterId: number,
    targetId: number,
    currentTick: number,
  ): DiplomacyEvent | null {
    // Can't ally with yourself
    if (requesterId === targetId) return null;

    // Already allied?
    if (this.areAllied(requesterId, targetId)) return null;

    // Already in an alliance with someone else?
    if (this.getAllyOf(requesterId) !== undefined) return null;
    if (this.getAllyOf(targetId) !== undefined) return null;

    // On betray cooldown?
    const cooldown = this.betrayCooldowns.get(requesterId);
    if (cooldown && currentTick < cooldown) return null;

    const expiresAtTick =
      currentTick + BALANCE.ALLIANCE_MAX_DURATION * BALANCE.TICK_RATE;

    const key = this.allianceKey(requesterId, targetId);
    const alliance: Alliance = {
      player1Id: Math.min(requesterId, targetId),
      player2Id: Math.max(requesterId, targetId),
      expiresAtTick,
    };
    this.alliances.set(key, alliance);

    return {
      type: "alliance_formed",
      player1Id: alliance.player1Id,
      player2Id: alliance.player2Id,
    };
  }

  /** Betray an alliance */
  betray(
    betrayerId: number,
    _targetId: number,
    currentTick: number,
  ): DiplomacyEvent | null {
    const allyId = this.getAllyOf(betrayerId);
    if (allyId === undefined) return null;

    const key = this.allianceKey(betrayerId, allyId);
    this.alliances.delete(key);

    // Set cooldown
    this.betrayCooldowns.set(
      betrayerId,
      currentTick + BALANCE.BETRAY_COOLDOWN * BALANCE.TICK_RATE,
    );

    return {
      type: "alliance_broken",
      player1Id: betrayerId,
      player2Id: allyId,
      reason: "betrayal",
    };
  }

  /** Send distress signal — broadcasts player's HQ position */
  distressSignal(
    player: Player,
    hqX: number,
    hqY: number,
  ): DiplomacyEvent {
    return {
      type: "distress_signal",
      player1Id: player.id,
      x: hqX,
      y: hqY,
    };
  }

  /** Tick: expire alliances */
  tick(currentTick: number): DiplomacyEvent[] {
    const events: DiplomacyEvent[] = [];

    for (const [key, alliance] of this.alliances) {
      if (currentTick >= alliance.expiresAtTick) {
        this.alliances.delete(key);
        events.push({
          type: "alliance_broken",
          player1Id: alliance.player1Id,
          player2Id: alliance.player2Id,
          reason: "expired",
        });
      }
    }

    return events;
  }

  /** Get all active alliances (for snapshot) */
  getAllAlliances(): Alliance[] {
    return Array.from(this.alliances.values());
  }
}
