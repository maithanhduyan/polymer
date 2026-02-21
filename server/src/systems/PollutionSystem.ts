// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Pollution System (§8.1)
// Track pollution per player, apply speed debuffs, spawn mutants
// ═══════════════════════════════════════════════════════════════

import { BALANCE, BuildingType, UnitType } from "@polymer/shared";
import type { GameState, ServerUnit } from "../game/GameState.js";
import type { Player } from "../room/Player.js";
import { nextEntityId } from "../utils/IdGenerator.js";

export type PollutionLevel = "low" | "medium" | "high" | "critical";

export interface PollutionEvent {
  type: "mutant_spawned";
  unit: ServerUnit;
}

export class PollutionSystem {
  /** Per-player mutant spawn timers (tick when next mutant spawns) */
  private mutantTimers = new Map<number, number>();

  /** Get pollution level for a player */
  getPollutionLevel(pollution: number): PollutionLevel {
    if (pollution >= BALANCE.POLLUTION_CRITICAL_THRESHOLD) return "critical";
    if (pollution >= BALANCE.POLLUTION_HIGH_THRESHOLD) return "high";
    if (pollution >= BALANCE.POLLUTION_MEDIUM_THRESHOLD) return "medium";
    return "low";
  }

  /** Get speed multiplier for a player based on pollution */
  getSpeedMultiplier(pollution: number): number {
    const level = this.getPollutionLevel(pollution);
    switch (level) {
      case "critical":
      case "high":
        return 0.8; // -20% speed
      case "medium":
        return 0.9; // -10% speed
      default:
        return 1.0;
    }
  }

  /** Tick: accumulate pollution from production buildings, spawn mutants */
  tick(
    state: GameState,
    players: Map<number, Player>,
  ): PollutionEvent[] {
    const events: PollutionEvent[] = [];
    const currentTick = state.tick;

    // Accumulate pollution from active resource processors (1 per processor per second)
    if (currentTick % BALANCE.TICK_RATE === 0) {
      for (const building of state.buildings.values()) {
        if (building.type !== BuildingType.RESOURCE_PROCESSOR) continue;
        if (building.isConstructing) continue;
        const player = players.get(building.ownerId);
        if (player && !player.isEliminated) {
          // Apply faction pollution multiplier (lower = less pollution)
          const pollMul = player.factionBonus?.pollutionMultiplier ?? 1;
          player.pollution += 1 * pollMul;
        }
      }
    }

    // Spawn mutants for players at high/critical pollution
    for (const player of players.values()) {
      if (player.isEliminated) continue;

      const level = this.getPollutionLevel(player.pollution);
      if (level !== "high" && level !== "critical") {
        this.mutantTimers.delete(player.id);
        continue;
      }

      // Initialize timer if needed
      if (!this.mutantTimers.has(player.id)) {
        this.mutantTimers.set(
          player.id,
          currentTick + BALANCE.MUTANT_SPAWN_INTERVAL * BALANCE.TICK_RATE,
        );
      }

      const nextSpawn = this.mutantTimers.get(player.id)!;
      if (currentTick >= nextSpawn) {
        // Spawn mutant near player's HQ
        const hq = this.findPlayerHQ(state, player.id);
        if (hq) {
          const mutant = this.spawnMutant(state, player, hq.x, hq.y, level);
          events.push({ type: "mutant_spawned", unit: mutant });
        }

        // Reset timer
        this.mutantTimers.set(
          player.id,
          currentTick + BALANCE.MUTANT_SPAWN_INTERVAL * BALANCE.TICK_RATE,
        );
      }
    }

    return events;
  }

  /** Find a player's HQ building */
  private findPlayerHQ(
    state: GameState,
    playerId: number,
  ): { x: number; y: number } | null {
    for (const building of state.buildings.values()) {
      if (building.type === BuildingType.HQ && building.ownerId === playerId) {
        return { x: building.x, y: building.y };
      }
    }
    return null;
  }

  /** Spawn a mutant unit near a player's base */
  private spawnMutant(
    state: GameState,
    player: Player,
    hqX: number,
    hqY: number,
    level: PollutionLevel,
  ): ServerUnit {
    // Spawn at random offset from HQ
    const angle = Math.random() * Math.PI * 2;
    const dist = 3 + Math.random() * 4;
    const x = Math.round(hqX + Math.cos(angle) * dist);
    const y = Math.round(hqY + Math.sin(angle) * dist);

    const stats = BALANCE.UNITS.MUTANT;
    const mutant: ServerUnit = {
      id: nextEntityId(),
      type: UnitType.MUTANT,
      // At critical level, mutants are hostile to the player (ownerId = 0 = neutral)
      // At high level, mutants are neutral (just wander)
      ownerId: level === "critical" ? 0 : 0,
      x,
      y,
      hp: stats.hp,
      maxHp: stats.hp,
    };

    state.units.set(mutant.id, mutant);

    // At critical level, assign attack target to player's HQ
    if (level === "critical") {
      const hq = this.findPlayerHQBuilding(state, player.id);
      if (hq) {
        mutant.attackTargetId = hq.id;
        mutant.targetX = hqX;
        mutant.targetY = hqY;
      }
    }

    return mutant;
  }

  /** Find HQ building entity for attack targeting */
  private findPlayerHQBuilding(state: GameState, playerId: number) {
    for (const building of state.buildings.values()) {
      if (building.type === BuildingType.HQ && building.ownerId === playerId) {
        return building;
      }
    }
    return null;
  }
}
