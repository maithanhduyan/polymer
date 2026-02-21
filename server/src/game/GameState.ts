// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Game State
// ═══════════════════════════════════════════════════════════════

import {
  type BuildingData,
  BuildingType,
  GameMode,
  type GameStateSnapshot,
  type UnitData,
  UnitType,
  BALANCE,
} from "@polymer/shared";
import type { Player } from "../room/Player.js";
import { nextEntityId } from "../utils/IdGenerator.js";

export interface ServerUnit extends UnitData {
  path?: { x: number; y: number }[];
  pathIndex?: number;
  attackTargetId?: number;
  carryAmount?: number; // for scavengers
  /** Remembered garbage tile position — scavenger auto-returns here after delivery */
  gatherFrom?: { x: number; y: number };
}

export interface ServerBuilding extends BuildingData {
  trainingQueue?: { unitType: UnitType; ticksLeft: number }[];
  productionTick?: number; // tick counter for resource production
  disabledUntilTick?: number; // EMP / Resource Freeze
  tunnelTo?: number; // connected bunker turret ID
}

export class GameState {
  tick = 0;
  mapSeed: number;
  gameMode: GameMode = GameMode.FFA;
  units = new Map<number, ServerUnit>();
  buildings = new Map<number, ServerBuilding>();

  constructor(mapSeed: number) {
    this.mapSeed = mapSeed;
  }

  /** Place starting HQ for a player */
  placeStartingHQ(player: Player, x: number, y: number): ServerBuilding {
    let baseHp: number = BALANCE.HQ_HP[0];
    // Apply faction building HP bonus
    if (player.factionBonus) {
      baseHp = Math.round(baseHp * player.factionBonus.hpMultiplier);
    }
    const building: ServerBuilding = {
      id: nextEntityId(),
      type: BuildingType.HQ,
      ownerId: player.id,
      x,
      y,
      hp: baseHp,
      maxHp: baseHp,
      tier: 1,
      isConstructing: false,
      trainingQueue: [],
    };
    this.buildings.set(building.id, building);
    return building;
  }

  /** Spawn a starting scavenger for a player */
  spawnStartingUnit(player: Player, x: number, y: number): ServerUnit {
    const stats = BALANCE.UNITS.SCAVENGER;
    let baseHp: number = stats.hp;
    // Apply faction unit HP bonus
    if (player.factionBonus) {
      baseHp = Math.round(baseHp * player.factionBonus.hpMultiplier);
    }
    const unit: ServerUnit = {
      id: nextEntityId(),
      type: UnitType.SCAVENGER,
      ownerId: player.id,
      x,
      y,
      hp: baseHp,
      maxHp: baseHp,
      factionId: player.factionId ?? undefined,
    };
    this.units.set(unit.id, unit);
    return unit;
  }

  removeUnit(unitId: number): void {
    this.units.delete(unitId);
  }

  removeBuilding(buildingId: number): void {
    this.buildings.delete(buildingId);
  }

  toSnapshot(): GameStateSnapshot {
    return {
      tick: this.tick,
      players: [], // filled by Room
      units: Array.from(this.units.values()).map((u) => ({
        id: u.id,
        type: u.type,
        ownerId: u.ownerId,
        x: u.x,
        y: u.y,
        hp: u.hp,
        maxHp: u.maxHp,
        targetX: u.targetX,
        targetY: u.targetY,
      })),
      buildings: Array.from(this.buildings.values()).map((b) => ({
        id: b.id,
        type: b.type,
        ownerId: b.ownerId,
        x: b.x,
        y: b.y,
        hp: b.hp,
        maxHp: b.maxHp,
        tier: b.tier,
        isConstructing: b.isConstructing,
      })),
      mapSeed: this.mapSeed,
      gameMode: this.gameMode,
    };
  }
}
