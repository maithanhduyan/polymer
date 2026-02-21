// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Combat System (FixedMath deterministic + factions)
// ═══════════════════════════════════════════════════════════════

import { BALANCE, BuildingType, UnitType, VeterancyRank } from "@polymer/shared";
import type { GameState, ServerUnit } from "../game/GameState.js";
import { distance } from "@polymer/shared";
import type { SpatialHash } from "../utils/SpatialHash.js";
import { getDamageMultiplier, registerKill } from "./VeterancySystem.js";
import type { VeterancyEvent } from "./VeterancySystem.js";
import { FixedMath } from "../utils/FixedMath.js";
import type { Player } from "../room/Player.js";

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
  type: "unit_died" | "building_destroyed" | "damage_dealt";
  id: number;
  attackerId?: number; // who dealt the killing blow / damage
  damage?: number; // for damage_dealt events
  x?: number;
  y?: number;
}

export interface CombatResult {
  events: CombatEvent[];
  veterancyPromotions: VeterancyEvent[];
}

/** Suicide Bomber blast radius in tiles */
const BOMBER_BLAST_RADIUS = 3;

export function tickCombatSystem(
  state: GameState,
  alliedPairs?: Set<string>,
  unitSpatialHash?: SpatialHash<ServerUnit>,
  players?: Map<number, Player>,
): CombatResult {
  const events: CombatEvent[] = [];
  const veterancyPromotions: VeterancyEvent[] = [];
  const damagePerTickF = FixedMath.div(FixedMath.ONE, FixedMath.fromInt(BALANCE.TICK_RATE)); // 1/TICK_RATE

  // Helper: check if two owners are allied
  const areAllied = (a: number, b: number): boolean => {
    if (!alliedPairs) return false;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    return alliedPairs.has(key);
  };

  /** Apply veterancy damage bonus to raw DPS. */
  /** Apply veterancy + faction damage bonus to raw DPS. */
  const applyVeterancy = (baseDps: number, unit: ServerUnit): number => {
    const rank = unit.veterancy ?? VeterancyRank.ROOKIE;
    let effective = baseDps * getDamageMultiplier(rank);
    // Apply faction damage bonus
    const owner = players?.get(unit.ownerId);
    if (owner?.factionBonus) {
      effective *= owner.factionBonus.damageMultiplier;
    }
    return effective;
  };

  /** Register a kill on the attacker and collect any promotion event. */
  const onKill = (attacker: ServerUnit | undefined): void => {
    if (!attacker) return;
    const event = registerKill(attacker);
    if (event) veterancyPromotions.push(event);
  };

  // Track bombers that detonate this tick (process after main loop)
  const detonatingBombers: ServerUnit[] = [];

  // ── 1. Unit combat ──
  for (const unit of state.units.values()) {
    if (!unit.attackTargetId) continue;

    const dps = getUnitDps(unit.type);
    if (dps === 0) continue;

    const range = getUnitRange(unit.type);

    // Check if target is a unit
    const targetUnit = state.units.get(unit.attackTargetId);
    if (targetUnit) {
      // Skip allied targets
      if (areAllied(unit.ownerId, targetUnit.ownerId)) {
        unit.attackTargetId = undefined;
        continue;
      }
      const dist = distance(unit, targetUnit);
      if (dist <= range + 0.5) {
        // Suicide Bomber: detonate instead of continuous DPS
        if (unit.type === UnitType.SUICIDE_BOMBER) {
          detonatingBombers.push(unit);
          continue;
        }
        const effectiveDps = applyVeterancy(dps, unit);
        const dpsF = FixedMath.fromFloat(effectiveDps);
        const dmgF = FixedMath.mul(dpsF, damagePerTickF);
        const dmg = FixedMath.toFloat(dmgF);
        targetUnit.hp -= dmg;
        events.push({ type: "damage_dealt", id: targetUnit.id, attackerId: unit.id, damage: dmg, x: targetUnit.x, y: targetUnit.y });
        if (targetUnit.hp <= 0) {
          events.push({ type: "unit_died", id: targetUnit.id, attackerId: unit.id });
          onKill(unit);
          state.removeUnit(targetUnit.id);
        }
      }
      continue;
    }

    // Check if target is a building
    const targetBuilding = state.buildings.get(unit.attackTargetId);
    if (targetBuilding) {
      // Skip allied targets
      if (areAllied(unit.ownerId, targetBuilding.ownerId)) {
        unit.attackTargetId = undefined;
        continue;
      }
      const dist = distance(unit, targetBuilding);
      if (dist <= range + 0.5) {
        if (unit.type === UnitType.SUICIDE_BOMBER) {
          detonatingBombers.push(unit);
          continue;
        }
        const effectiveDps = applyVeterancy(dps, unit);
        const dpsF = FixedMath.fromFloat(effectiveDps);
        const dmgF = FixedMath.mul(dpsF, damagePerTickF);
        const dmg = FixedMath.toFloat(dmgF);
        targetBuilding.hp -= dmg;
        events.push({ type: "damage_dealt", id: targetBuilding.id, attackerId: unit.id, damage: dmg, x: targetBuilding.x, y: targetBuilding.y });
        if (targetBuilding.hp <= 0) {
          events.push({ type: "building_destroyed", id: targetBuilding.id, attackerId: unit.id });
          state.removeBuilding(targetBuilding.id);
        }
      }
    }
  }

  // ── 2. Suicide Bomber detonations (AOE burst) ──
  for (const bomber of detonatingBombers) {
    const burstDamage = getUnitDps(UnitType.SUICIDE_BOMBER); // 80 burst damage

    // Damage all enemy units in blast radius
    for (const target of state.units.values()) {
      if (target.id === bomber.id) continue;
      if (target.ownerId === bomber.ownerId) continue;
      if (areAllied(bomber.ownerId, target.ownerId)) continue;
      const dist = distance(bomber, target);
      if (dist <= BOMBER_BLAST_RADIUS) {
        // Damage falls off with distance: full at center, half at edge
        const falloff = 1 - (dist / BOMBER_BLAST_RADIUS) * 0.5;
        target.hp -= burstDamage * falloff;
        if (target.hp <= 0) {
          events.push({ type: "unit_died", id: target.id, attackerId: bomber.id });
          onKill(bomber);
          state.removeUnit(target.id);
        }
      }
    }

    // Damage all enemy buildings in blast radius
    for (const target of state.buildings.values()) {
      if (target.ownerId === bomber.ownerId) continue;
      if (areAllied(bomber.ownerId, target.ownerId)) continue;
      const dist = distance(bomber, target);
      if (dist <= BOMBER_BLAST_RADIUS) {
        const falloff = 1 - (dist / BOMBER_BLAST_RADIUS) * 0.5;
        target.hp -= burstDamage * falloff;
        if (target.hp <= 0) {
          events.push({ type: "building_destroyed", id: target.id, attackerId: bomber.id });
          state.removeBuilding(target.id);
        }
      }
    }

    // Bomber dies after detonation
    events.push({ type: "unit_died", id: bomber.id });
    state.removeUnit(bomber.id);
  }

  // ── 3. Turret auto-attack (buildings shoot nearest enemy) ──
  const killedThisTick = new Set<number>();
  for (const building of state.buildings.values()) {
    if (building.isConstructing) continue;
    // Disabled by EMP / Resource Freeze
    if (building.disabledUntilTick && state.tick < building.disabledUntilTick) continue;

    let turretDps: number;
    let turretRange: number;

    if (building.type === BuildingType.TOWER_TURRET) {
      turretDps = BALANCE.TOWER_TURRET_DPS;
      turretRange = BALANCE.TOWER_TURRET_RANGE;
    } else if (building.type === BuildingType.BUNKER_TURRET) {
      turretDps = BALANCE.BUNKER_TURRET_DPS;
      turretRange = BALANCE.BUNKER_TURRET_RANGE;
    } else {
      continue;
    }

    // Find nearest enemy unit in range (use spatial hash if available)
    let nearest: ServerUnit | null = null;
    let nearestDist = turretRange + 0.5;

    const candidates = unitSpatialHash
      ? unitSpatialHash.queryRadius(building, turretRange + 0.5)
      : Array.from(state.units.values());

    for (const unit of candidates) {
      if (unit.ownerId === building.ownerId) continue;
      if (killedThisTick.has(unit.id)) continue; // already killed by another turret
      // Skip allied units
      if (areAllied(building.ownerId, unit.ownerId)) continue;
      const dist = distance(building, unit);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = unit;
      }
    }

    if (nearest && !killedThisTick.has(nearest.id)) {
      const turretDmgF = FixedMath.mul(FixedMath.fromFloat(turretDps), damagePerTickF);
      nearest.hp -= FixedMath.toFloat(turretDmgF);
      if (nearest.hp <= 0) {
        killedThisTick.add(nearest.id);
        events.push({ type: "unit_died", id: nearest.id });
        state.removeUnit(nearest.id);
      }
    }
  }

  return { events, veterancyPromotions };
}
