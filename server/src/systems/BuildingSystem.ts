// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Building System
// ═══════════════════════════════════════════════════════════════

import { BuildingType, BALANCE } from "@polymer/shared";
import type { GameState, ServerBuilding } from "../game/GameState.js";
import type { Player } from "../room/Player.js";
import { nextEntityId } from "../utils/IdGenerator.js";

interface BuildingCost {
  soft: number;
  hard: number;
  hp: number;
}

const BUILDING_COSTS: Record<string, BuildingCost> = {
  [BuildingType.RESOURCE_PROCESSOR]: {
    soft: BALANCE.PROCESSOR_COST_SOFT,
    hard: BALANCE.PROCESSOR_COST_HARD,
    hp: BALANCE.PROCESSOR_HP,
  },
  [BuildingType.BARRACKS]: {
    soft: BALANCE.BARRACKS_COST_SOFT,
    hard: BALANCE.BARRACKS_COST_HARD,
    hp: BALANCE.BARRACKS_HP,
  },
  [BuildingType.VEHICLE_FACTORY]: {
    soft: BALANCE.VEHICLE_FACTORY_COST_SOFT,
    hard: BALANCE.VEHICLE_FACTORY_COST_HARD,
    hp: BALANCE.VEHICLE_FACTORY_HP,
  },
  [BuildingType.TOWER_TURRET]: {
    soft: BALANCE.TOWER_TURRET_COST_SOFT,
    hard: BALANCE.TOWER_TURRET_COST_HARD,
    hp: BALANCE.TOWER_TURRET_HP,
  },
  [BuildingType.BUNKER_TURRET]: {
    soft: BALANCE.BUNKER_TURRET_COST_SOFT,
    hard: BALANCE.BUNKER_TURRET_COST_HARD,
    hp: BALANCE.BUNKER_TURRET_HP,
  },
};

const BUILD_TICKS = BALANCE.TICK_RATE * 10; // 10 seconds to build

/** Place a new building (deducts resources, returns building or null) */
export function placeBuilding(
  state: GameState,
  player: Player,
  buildingType: BuildingType,
  x: number,
  y: number,
): ServerBuilding | null {
  if (buildingType === BuildingType.HQ) return null; // Can't build extra HQs

  const cost = BUILDING_COSTS[buildingType];
  if (!cost) return null;
  if (!player.spend(cost.soft, cost.hard)) return null;

  // Check no overlapping buildings
  for (const existing of state.buildings.values()) {
    if (Math.abs(existing.x - x) < 2 && Math.abs(existing.y - y) < 2) {
      // Refund
      player.resources.softPlastic += cost.soft;
      player.resources.hardPlastic += cost.hard;
      return null;
    }
  }

  const building: ServerBuilding = {
    id: nextEntityId(),
    type: buildingType,
    ownerId: player.id,
    x,
    y,
    hp: cost.hp,
    maxHp: cost.hp,
    isConstructing: true,
    trainingQueue: [],
    productionTick: 0,
  };

  state.buildings.set(building.id, building);
  return building;
}

/** Tick construction progress for buildings */
export function tickBuildingSystem(state: GameState): number[] {
  const completedIds: number[] = [];

  for (const building of state.buildings.values()) {
    if (!building.isConstructing) continue;

    // Use productionTick as construction counter
    building.productionTick = (building.productionTick ?? 0) + 1;
    if (building.productionTick >= BUILD_TICKS) {
      building.isConstructing = false;
      building.productionTick = 0;
      completedIds.push(building.id);
    }
  }

  return completedIds;
}
