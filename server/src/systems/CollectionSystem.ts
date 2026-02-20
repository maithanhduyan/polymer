// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Collection System (Worker Resource Gathering)
// ═══════════════════════════════════════════════════════════════
//
// Scavengers auto-gather soft plastic from GARBAGE_DUMP tiles.
// When their carry capacity is full they auto-deliver to the
// nearest owned RESOURCE_PROCESSOR building.
// ═══════════════════════════════════════════════════════════════

import { BuildingType, TerrainType, UnitType } from "@polymer/shared";
import type { GameState, ServerUnit } from "../game/GameState.js";
import type { GameMap } from "../game/Map.js";
import type { Player } from "../room/Player.js";

/** Max soft plastic a scavenger can carry per trip */
const CARRY_CAPACITY = 20;
/** Soft plastic gathered per tick while on a garbage tile */
const GATHER_RATE = 0.5; // ~10/s at 20 tick/s
/** How close (tiles) to a building to deliver */
const DELIVER_RANGE = 2;

export function tickCollectionSystem(
  state: GameState,
  gameMap: GameMap,
  players: Map<number, Player>,
): void {
  for (const unit of state.units.values()) {
    if (unit.type !== UnitType.SCAVENGER) continue;
    // Skip units that have an explicit attack target
    if (unit.attackTargetId !== undefined) continue;

    const tileX = Math.round(unit.x);
    const tileY = Math.round(unit.y);
    const carry = unit.carryAmount ?? 0;

    // Is the scavenger currently idle (no path)?
    const isIdle = !unit.path || unit.pathIndex === undefined || unit.pathIndex >= unit.path.length;

    if (carry >= CARRY_CAPACITY) {
      // Full — auto-return to nearest processor
      if (isIdle) {
        const processor = findNearestProcessor(state, unit);
        if (processor) {
          const dist = Math.sqrt(
            (unit.x - processor.x) ** 2 + (unit.y - processor.y) ** 2,
          );
          if (dist <= DELIVER_RANGE) {
            // Deliver resources
            const player = players.get(unit.ownerId);
            if (player && !player.isEliminated) {
              player.resources.softPlastic += carry;
              unit.carryAmount = 0;
            }
          } else {
            // Walk to processor
            const path = gameMap.pathfinder.findPath(
              { x: tileX, y: tileY },
              { x: Math.round(processor.x), y: Math.round(processor.y) },
            );
            if (path && path.length > 1) {
              unit.path = path;
              unit.pathIndex = 1;
              unit.targetX = processor.x;
              unit.targetY = processor.y;
            }
          }
        }
      } else {
        // Walking to deliver — check if arrived
        const processor = findNearestProcessor(state, unit);
        if (processor) {
          const dist = Math.sqrt(
            (unit.x - processor.x) ** 2 + (unit.y - processor.y) ** 2,
          );
          if (dist <= DELIVER_RANGE) {
            const player = players.get(unit.ownerId);
            if (player && !player.isEliminated) {
              player.resources.softPlastic += carry;
              unit.carryAmount = 0;
            }
            // Clear path to stop
            unit.path = undefined;
            unit.pathIndex = undefined;
            unit.targetX = undefined;
            unit.targetY = undefined;
          }
        }
      }
    } else {
      // Not full — gather if on garbage tile
      if (isIdle) {
        if (
          tileX >= 0 && tileX < gameMap.width &&
          tileY >= 0 && tileY < gameMap.height &&
          gameMap.terrain[tileY][tileX] === TerrainType.GARBAGE_DUMP
        ) {
          unit.carryAmount = Math.min(carry + GATHER_RATE, CARRY_CAPACITY);
        }
        // If not on garbage tile and carrying nothing, do nothing (player must command)
        // If not on garbage tile but carrying some, auto-deliver
        else if (carry > 0) {
          const processor = findNearestProcessor(state, unit);
          if (processor) {
            const dist = Math.sqrt(
              (unit.x - processor.x) ** 2 + (unit.y - processor.y) ** 2,
            );
            if (dist <= DELIVER_RANGE) {
              const player = players.get(unit.ownerId);
              if (player && !player.isEliminated) {
                player.resources.softPlastic += carry;
                unit.carryAmount = 0;
              }
            } else {
              const path = gameMap.pathfinder.findPath(
                { x: tileX, y: tileY },
                { x: Math.round(processor.x), y: Math.round(processor.y) },
              );
              if (path && path.length > 1) {
                unit.path = path;
                unit.pathIndex = 1;
                unit.targetX = processor.x;
                unit.targetY = processor.y;
              }
            }
          }
        }
      }
    }
  }
}

function findNearestProcessor(
  state: GameState,
  unit: ServerUnit,
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;

  for (const building of state.buildings.values()) {
    if (building.ownerId !== unit.ownerId) continue;
    if (building.type !== BuildingType.RESOURCE_PROCESSOR) continue;
    if (building.isConstructing) continue;

    const dx = building.x - unit.x;
    const dy = building.y - unit.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = { x: building.x, y: building.y };
    }
  }

  // Fallback: deliver to HQ if no processor
  if (!best) {
    for (const building of state.buildings.values()) {
      if (building.ownerId !== unit.ownerId) continue;
      if (building.type !== BuildingType.HQ) continue;

      const dx = building.x - unit.x;
      const dy = building.y - unit.y;
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: building.x, y: building.y };
      }
    }
  }

  return best;
}
