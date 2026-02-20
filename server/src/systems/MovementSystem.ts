// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Movement System
// ═══════════════════════════════════════════════════════════════

import { BALANCE, UnitType } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";

/** Get speed for a unit type */
function getUnitSpeed(type: UnitType): number {
  const key = type.toUpperCase().replace(/ /g, "_") as keyof typeof BALANCE.UNITS;
  return BALANCE.UNITS[key]?.speed ?? 2;
}

export function tickMovementSystem(
  state: GameState,
  speedMultipliers?: Map<number, number>,
  isBlocked?: (x: number, y: number) => boolean,
): void {
  for (const unit of state.units.values()) {
    if (!unit.path || !unit.pathIndex || unit.pathIndex >= unit.path.length) continue;

    // Check if next waypoint is blocked (e.g., toxic storm)
    const nextWaypoint = unit.path[unit.pathIndex];
    if (isBlocked && isBlocked(Math.round(nextWaypoint.x), Math.round(nextWaypoint.y))) {
      unit.path = undefined;
      unit.pathIndex = undefined;
      unit.targetX = undefined;
      unit.targetY = undefined;
      continue;
    }

    let speed = getUnitSpeed(unit.type);
    // Apply pollution speed debuff
    const multiplier = speedMultipliers?.get(unit.ownerId);
    if (multiplier !== undefined) {
      speed *= multiplier;
    }
    const movePerTick = speed / BALANCE.TICK_RATE; // tiles per tick
    const target = unit.path[unit.pathIndex];

    const dx = target.x - unit.x;
    const dy = target.y - unit.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= movePerTick) {
      unit.x = target.x;
      unit.y = target.y;
      unit.pathIndex++;

      // Path complete
      if (unit.pathIndex >= unit.path.length) {
        unit.path = undefined;
        unit.pathIndex = undefined;
        unit.targetX = undefined;
        unit.targetY = undefined;
      }
    } else {
      unit.x += (dx / dist) * movePerTick;
      unit.y += (dy / dist) * movePerTick;
    }
  }
}
