// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Resource System (Phase 6: Faction bonuses)
// ═══════════════════════════════════════════════════════════════

import { BuildingType, BALANCE } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";
import type { Player } from "../room/Player.js";

const PRODUCTION_TICKS = BALANCE.TICK_RATE * 5; // Every 5 seconds

export function tickResourceSystem(state: GameState, players: Map<number, Player>): void {
  for (const building of state.buildings.values()) {
    if (building.type !== BuildingType.RESOURCE_PROCESSOR) continue;
    if (building.isConstructing) continue;
    // Disabled by EMP or Resource Freeze
    if (building.disabledUntilTick && state.tick < building.disabledUntilTick) continue;

    // Increment production counter
    building.productionTick = (building.productionTick ?? 0) + 1;

    if (building.productionTick >= PRODUCTION_TICKS) {
      building.productionTick = 0;
      const player = players.get(building.ownerId);
      if (player && !player.isEliminated) {
        let production: number = BALANCE.PROCESSOR_BASE_RATE;
        // Apply faction resource production bonus
        if (player.factionBonus) {
          production = Math.round(production * player.factionBonus.productionMultiplier);
        }
        player.resources.softPlastic += production;
      }
    }
  }
}
