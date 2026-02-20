// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Super Weapon System (§8.3)
// Tier 3 HQ required, three weapon types
// ═══════════════════════════════════════════════════════════════

import { BALANCE, BuildingType, SuperWeaponType } from "@polymer/shared";
import type { GameState, ServerBuilding } from "../game/GameState.js";
import type { Player } from "../room/Player.js";
import { distance } from "@polymer/shared";

export interface SuperWeaponEvent {
  type: "unit_died" | "building_destroyed" | "building_disabled" | "player_frozen";
  id?: number;
  playerId?: number;
}

export class SuperWeaponSystem {
  /** Per-player cooldowns: weaponType → tick when available */
  private cooldowns = new Map<string, number>();

  private cooldownKey(playerId: number, weaponType: SuperWeaponType): string {
    return `${playerId}-${weaponType}`;
  }

  /** Check if player can fire a super weapon */
  canFire(
    player: Player,
    weaponType: SuperWeaponType,
    state: GameState,
    currentTick: number,
  ): { ok: boolean; reason?: string } {
    // Must have Tier 3 HQ
    const hq = this.findPlayerHQ(state, player.id);
    if (!hq || (hq.tier ?? 1) < 3) {
      return { ok: false, reason: "Requires Tier 3 HQ" };
    }

    // Check cooldown
    const key = this.cooldownKey(player.id, weaponType);
    const cdEnd = this.cooldowns.get(key);
    if (cdEnd && currentTick < cdEnd) {
      return { ok: false, reason: "Weapon on cooldown" };
    }

    // Check cost
    const cost = this.getWeaponCost(weaponType);
    if (!player.canAfford(0, cost)) {
      return { ok: false, reason: "Not enough Hard Plastic" };
    }

    return { ok: true };
  }

  /** Fire a super weapon */
  fire(
    player: Player,
    weaponType: SuperWeaponType,
    x: number,
    y: number,
    state: GameState,
    currentTick: number,
    players: Map<number, Player>,
  ): SuperWeaponEvent[] {
    const events: SuperWeaponEvent[] = [];

    // Deduct cost
    const cost = this.getWeaponCost(weaponType);
    if (!player.spend(0, cost)) return events;

    // Set cooldown
    const cooldownTicks = this.getWeaponCooldown(weaponType) * BALANCE.TICK_RATE;
    this.cooldowns.set(
      this.cooldownKey(player.id, weaponType),
      currentTick + cooldownTicks,
    );

    switch (weaponType) {
      case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
        return this.fireMoltenBomb(x, y, player.id, state);
      case SuperWeaponType.POLYMER_EMP:
        return this.firePolymerEMP(x, y, player.id, state, currentTick);
      case SuperWeaponType.RESOURCE_FREEZE:
        return this.fireResourceFreeze(player.id, state, currentTick, players);
    }
  }

  /** Molten Plastic Bomb: Massive AOE damage in target area */
  private fireMoltenBomb(
    x: number,
    y: number,
    firerId: number,
    state: GameState,
  ): SuperWeaponEvent[] {
    const events: SuperWeaponEvent[] = [];
    const radius = BALANCE.MOLTEN_BOMB_RADIUS;
    const damage = BALANCE.MOLTEN_BOMB_DAMAGE;
    const target = { x, y };

    // Damage all enemy units in radius
    for (const unit of state.units.values()) {
      if (unit.ownerId === firerId) continue;
      const dist = distance(unit, target);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius) * 0.5;
        unit.hp -= damage * falloff;
        if (unit.hp <= 0) {
          events.push({ type: "unit_died", id: unit.id });
          state.removeUnit(unit.id);
        }
      }
    }

    // Damage all enemy buildings in radius
    for (const building of state.buildings.values()) {
      if (building.ownerId === firerId) continue;
      const dist = distance(building, target);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius) * 0.5;
        building.hp -= damage * falloff;
        if (building.hp <= 0) {
          events.push({ type: "building_destroyed", id: building.id });
          state.removeBuilding(building.id);
        }
      }
    }

    return events;
  }

  /** Polymer EMP: Disable enemy buildings in radius for 15s */
  private firePolymerEMP(
    x: number,
    y: number,
    firerId: number,
    state: GameState,
    currentTick: number,
  ): SuperWeaponEvent[] {
    const events: SuperWeaponEvent[] = [];
    const radius = BALANCE.EMP_RADIUS;
    const disableTicks = BALANCE.EMP_DISABLE_DURATION * BALANCE.TICK_RATE;
    const target = { x, y };

    for (const building of state.buildings.values()) {
      if (building.ownerId === firerId) continue;
      const dist = distance(building, target);
      if (dist <= radius) {
        building.disabledUntilTick = currentTick + disableTicks;
        events.push({ type: "building_disabled", id: building.id });
      }
    }

    return events;
  }

  /** Resource Freeze: Stop enemy resource production for 20s */
  private fireResourceFreeze(
    firerId: number,
    state: GameState,
    currentTick: number,
    players: Map<number, Player>,
  ): SuperWeaponEvent[] {
    const events: SuperWeaponEvent[] = [];
    const freezeTicks = BALANCE.RESOURCE_FREEZE_DURATION * BALANCE.TICK_RATE;

    // Disable all enemy processors
    for (const building of state.buildings.values()) {
      if (building.type !== BuildingType.RESOURCE_PROCESSOR) continue;
      if (building.ownerId === firerId) continue;
      building.disabledUntilTick = currentTick + freezeTicks;
      events.push({ type: "building_disabled", id: building.id });
    }

    // Mark affected players
    for (const player of players.values()) {
      if (player.id === firerId || player.isEliminated) continue;
      events.push({ type: "player_frozen", playerId: player.id });
    }

    return events;
  }

  private getWeaponCost(weaponType: SuperWeaponType): number {
    switch (weaponType) {
      case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
        return BALANCE.MOLTEN_BOMB_COST;
      case SuperWeaponType.POLYMER_EMP:
        return BALANCE.EMP_COST;
      case SuperWeaponType.RESOURCE_FREEZE:
        return BALANCE.RESOURCE_FREEZE_COST;
    }
  }

  private getWeaponCooldown(weaponType: SuperWeaponType): number {
    switch (weaponType) {
      case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
        return BALANCE.MOLTEN_BOMB_COOLDOWN;
      case SuperWeaponType.POLYMER_EMP:
        return BALANCE.EMP_COOLDOWN;
      case SuperWeaponType.RESOURCE_FREEZE:
        return BALANCE.RESOURCE_FREEZE_COOLDOWN;
    }
  }

  private findPlayerHQ(state: GameState, playerId: number): ServerBuilding | null {
    for (const building of state.buildings.values()) {
      if (building.type === BuildingType.HQ && building.ownerId === playerId) {
        return building;
      }
    }
    return null;
  }
}
