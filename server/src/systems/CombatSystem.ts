// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Combat System
// ═══════════════════════════════════════════════════════════════

import { BALANCE, UnitType } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";
import { distance } from "@polymer/shared";

/** Get DPS for a unit type from balance constants */
function getUnitDps(type: UnitType): number {
  const key = type.toUpperCase().replace(/ /g, "_") as keyof typeof BALANCE.UNITS;
  return BALANCE.UNITS[key]?.dps ?? 0;
}

function getUnitRange(type: UnitType): number {
  const key = type.toUpperCase().replace(/ /g, "_") as keyof typeof BALANCE.UNITS;
  return BALANCE.UNITS[key]?.range ?? 0;
}

export interface CombatEvent {
  type: "unit_died" | "building_destroyed";
  id: number;
}

export function tickCombatSystem(state: GameState): CombatEvent[] {
  const events: CombatEvent[] = [];
  const damagePerTick = 1 / BALANCE.TICK_RATE; // DPS → damage per tick

  for (const unit of state.units.values()) {
    if (!unit.attackTargetId) continue;

    const dps = getUnitDps(unit.type);
    if (dps === 0) continue;

    const range = getUnitRange(unit.type);

    // Check if target is a unit
    const targetUnit = state.units.get(unit.attackTargetId);
    if (targetUnit) {
      const dist = distance(unit, targetUnit);
      if (dist <= range + 0.5) {
        targetUnit.hp -= dps * damagePerTick;
        if (targetUnit.hp <= 0) {
          events.push({ type: "unit_died", id: targetUnit.id });
          state.removeUnit(targetUnit.id);
        }
      }
      continue;
    }

    // Check if target is a building
    const targetBuilding = state.buildings.get(unit.attackTargetId);
    if (targetBuilding) {
      const dist = distance(unit, targetBuilding);
      if (dist <= range + 0.5) {
        targetBuilding.hp -= dps * damagePerTick;
        if (targetBuilding.hp <= 0) {
          events.push({ type: "building_destroyed", id: targetBuilding.id });
          state.removeBuilding(targetBuilding.id);
        }
      }
    }
  }

  return events;
}
