// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Movement System (FixedMath deterministic)
// ═══════════════════════════════════════════════════════════════

import { BALANCE, UnitType } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";
import { FixedMath } from "../utils/FixedMath.js";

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
  const tickRate = FixedMath.fromInt(BALANCE.TICK_RATE);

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

    let speedFixed = FixedMath.fromFloat(getUnitSpeed(unit.type));
    // Apply pollution speed debuff
    const multiplier = speedMultipliers?.get(unit.ownerId);
    if (multiplier !== undefined) {
      speedFixed = FixedMath.mul(speedFixed, FixedMath.fromFloat(multiplier));
    }
    // Apply faction speed bonus
    const player = (state as any)._factionSpeedLookup?.get(unit.ownerId);
    if (player !== undefined && player !== 1) {
      speedFixed = FixedMath.mul(speedFixed, FixedMath.fromFloat(player));
    }

    const movePerTick = FixedMath.div(speedFixed, tickRate); // tiles per tick
    const target = unit.path[unit.pathIndex];

    const dxF = FixedMath.fromFloat(target.x - unit.x);
    const dyF = FixedMath.fromFloat(target.y - unit.y);
    const dist = FixedMath.distance(
      FixedMath.fromFloat(unit.x),
      FixedMath.fromFloat(unit.y),
      FixedMath.fromFloat(target.x),
      FixedMath.fromFloat(target.y),
    );

    if (FixedMath.lte(dist, movePerTick)) {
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
      // Normalize direction and multiply by movePerTick
      const invDist = FixedMath.div(movePerTick, dist);
      unit.x += FixedMath.toFloat(FixedMath.mul(dxF, invDist));
      unit.y += FixedMath.toFloat(FixedMath.mul(dyF, invDist));
    }
  }
}
