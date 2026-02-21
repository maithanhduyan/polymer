// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Training System (unit production queues)
// ═══════════════════════════════════════════════════════════════

import { BALANCE, BuildingType, UnitType } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";
import type { Player } from "../room/Player.js";
import { nextEntityId } from "../utils/IdGenerator.js";

const TRAIN_TICKS: Record<string, number> = {
  [UnitType.SCAVENGER]: BALANCE.TICK_RATE * 5, // 5 seconds
  [UnitType.GRUNT]: BALANCE.TICK_RATE * 8,
  [UnitType.SHARPSHOOTER]: BALANCE.TICK_RATE * 10,
  [UnitType.SUICIDE_BOMBER]: BALANCE.TICK_RATE * 6,
  [UnitType.PLASTIC_BULLDOZER]: BALANCE.TICK_RATE * 15,
  [UnitType.HOT_PLASTIC_SPRAYER]: BALANCE.TICK_RATE * 12,
  [UnitType.RECYCLER_DRONE]: BALANCE.TICK_RATE * 10,
};

export interface SpawnEvent {
  unitId: number;
  unitType: UnitType;
  ownerId: number;
  x: number;
  y: number;
}

export function tickTrainingSystem(
  state: GameState,
  _players: Map<number, Player>,
): SpawnEvent[] {
  const spawns: SpawnEvent[] = [];

  for (const building of state.buildings.values()) {
    if (!building.trainingQueue || building.trainingQueue.length === 0) continue;
    if (building.isConstructing) continue;

    const front = building.trainingQueue[0];
    front.ticksLeft--;

    if (front.ticksLeft <= 0) {
      building.trainingQueue.shift();

      // Count current units for this player
      let unitCount = 0;
      for (const u of state.units.values()) {
        if (u.ownerId === building.ownerId) unitCount++;
      }
      if (unitCount >= BALANCE.MAX_UNITS_PER_PLAYER) continue;

      const key = front.unitType
        .toUpperCase()
        .replace(/ /g, "_") as keyof typeof BALANCE.UNITS;
      const stats = BALANCE.UNITS[key];
      if (!stats) continue;

      // Apply faction HP multiplier to new units
      const owner = _players.get(building.ownerId);
      const hpMul = owner?.factionBonus?.hpMultiplier ?? 1;
      const finalHp = Math.round(stats.hp * hpMul);

      const unit = {
        id: nextEntityId(),
        type: front.unitType,
        ownerId: building.ownerId,
        factionId: owner?.factionId ?? undefined,
        x: building.x + 1,
        y: building.y + 1,
        hp: finalHp,
        maxHp: finalHp,
      };

      state.units.set(unit.id, unit);
      spawns.push({
        unitId: unit.id,
        unitType: front.unitType,
        ownerId: building.ownerId,
        x: unit.x,
        y: unit.y,
      });
    }
  }

  return spawns;
}

/** Queue a unit for training (returns false if cannot afford or invalid) */
export function queueTraining(
  state: GameState,
  player: Player,
  buildingId: number,
  unitType: UnitType,
): boolean {
  const building = state.buildings.get(buildingId);
  if (!building || building.ownerId !== player.id) return false;
  if (building.isConstructing) return false;

  // Validate building can produce this unit type
  const isBarracks = building.type === BuildingType.BARRACKS;
  const isFactory = building.type === BuildingType.VEHICLE_FACTORY;
  const isHQ = building.type === BuildingType.HQ;

  const infantryTypes = [UnitType.GRUNT, UnitType.SHARPSHOOTER, UnitType.SUICIDE_BOMBER];
  const vehicleTypes = [UnitType.PLASTIC_BULLDOZER, UnitType.HOT_PLASTIC_SPRAYER, UnitType.RECYCLER_DRONE];

  if (unitType === UnitType.SCAVENGER && !isHQ) return false;
  if (infantryTypes.includes(unitType) && !isBarracks) return false;
  if (vehicleTypes.includes(unitType) && !isFactory) return false;

  // Check cost (apply faction unit cost multiplier)
  const key = unitType.toUpperCase().replace(/ /g, "_") as keyof typeof BALANCE.UNITS;
  const stats = BALANCE.UNITS[key];
  if (!stats) return false;
  const costMul = player.factionBonus?.unitCostMultiplier ?? 1;
  const softCost = Math.round(stats.costSoft * costMul);
  const hardCost = Math.round(stats.costHard * costMul);
  if (!player.spend(softCost, hardCost)) return false;

  // Add to queue
  if (!building.trainingQueue) building.trainingQueue = [];
  building.trainingQueue.push({
    unitType,
    ticksLeft: TRAIN_TICKS[unitType] ?? BALANCE.TICK_RATE * 10,
  });

  return true;
}
