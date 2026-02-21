// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Unit Veterancy System
// ═══════════════════════════════════════════════════════════════
// Tracks unit kills and promotes them through veterancy ranks:
// Rookie → Veteran (1★) → Elite (2★) → Legendary (3★ + glow)
// Higher ranks grant damage, speed, and HP regen bonuses.

import { BALANCE, VeterancyRank } from "@polymer/shared";
import type { UnitData } from "@polymer/shared";

export interface VeterancyEvent {
  unitId: number;
  newRank: VeterancyRank;
  kills: number;
}

/** Called when a unit scores a kill. Returns a VeterancyEvent if the unit ranked up, else null. */
export function registerKill(unit: UnitData): VeterancyEvent | null {
  const kills = (unit.kills ?? 0) + 1;
  unit.kills = kills;

  const prevRank = unit.veterancy ?? VeterancyRank.ROOKIE;
  let newRank = VeterancyRank.ROOKIE;

  if (kills >= BALANCE.LEGENDARY_KILL_THRESHOLD) {
    newRank = VeterancyRank.LEGENDARY;
  } else if (kills >= BALANCE.ELITE_KILL_THRESHOLD) {
    newRank = VeterancyRank.ELITE;
  } else if (kills >= BALANCE.VETERAN_KILL_THRESHOLD) {
    newRank = VeterancyRank.VETERAN;
  }

  unit.veterancy = newRank;

  if (newRank !== prevRank) {
    return { unitId: unit.id, newRank, kills };
  }
  return null;
}

/** Get damage multiplier for a unit based on its veterancy rank. */
export function getDamageMultiplier(rank: VeterancyRank): number {
  switch (rank) {
    case VeterancyRank.LEGENDARY:
      return BALANCE.LEGENDARY_DAMAGE_BONUS;
    case VeterancyRank.ELITE:
      return BALANCE.ELITE_DAMAGE_BONUS;
    case VeterancyRank.VETERAN:
      return BALANCE.VETERAN_DAMAGE_BONUS;
    default:
      return 1.0;
  }
}

/** Get speed multiplier for a unit based on its veterancy rank. */
export function getSpeedMultiplier(rank: VeterancyRank): number {
  switch (rank) {
    case VeterancyRank.LEGENDARY:
      return BALANCE.LEGENDARY_SPEED_BONUS;
    case VeterancyRank.ELITE:
      return BALANCE.ELITE_SPEED_BONUS;
    case VeterancyRank.VETERAN:
      return BALANCE.VETERAN_SPEED_BONUS;
    default:
      return 1.0;
  }
}

/** Get HP regen per tick for a unit. Only Legendary units regen. */
export function getHpRegenPerTick(rank: VeterancyRank): number {
  if (rank === VeterancyRank.LEGENDARY) {
    return BALANCE.LEGENDARY_HP_REGEN / BALANCE.TICK_RATE;
  }
  return 0;
}

/** Apply passive HP regen for Legendary units. Call every tick. */
export function tickVeterancyRegen(units: Iterable<UnitData>): void {
  for (const unit of units) {
    const rank = unit.veterancy ?? VeterancyRank.ROOKIE;
    const regen = getHpRegenPerTick(rank);
    if (regen > 0 && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + regen);
    }
  }
}
