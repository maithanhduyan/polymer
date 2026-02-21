// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Event System (§8.2)
// Random events every 90-180 seconds
// ═══════════════════════════════════════════════════════════════

import { BALANCE, BuildingType, GameEventType, TerrainType } from "@polymer/shared";
import type { GameEvent } from "@polymer/shared";
import type { GameState } from "../game/GameState.js";
import type { GameMap } from "../game/Map.js";

export interface EventAction {
  type: "damage_towers" | "reveal_bunkers" | "spawn_resources" | "block_area";
  event: GameEvent;
  destroyedIds?: number[];
}

export class EventSystem {
  /** Tick when next event fires */
  private nextEventTick: number;
  /** Active toxic storm (area impassable for duration) */
  private activeStorms: { x: number; y: number; expiresAtTick: number }[] = [];
  /** Revealed bunkers (visible for duration) */
  private revealedBunkerExpiry = 0;

  constructor(startTick: number) {
    this.nextEventTick = startTick + this.randomInterval();
  }

  private randomInterval(): number {
    const minTicks = BALANCE.EVENT_MIN_INTERVAL * BALANCE.TICK_RATE;
    const maxTicks = BALANCE.EVENT_MAX_INTERVAL * BALANCE.TICK_RATE;
    return minTicks + Math.floor(Math.random() * (maxTicks - minTicks));
  }

  /** Are bunkers currently revealed by earthquake? */
  areBunkersRevealed(currentTick: number): boolean {
    return currentTick < this.revealedBunkerExpiry;
  }

  /** Check if a tile is blocked by toxic storm */
  isBlockedByStorm(x: number, y: number, currentTick: number): boolean {
    for (const storm of this.activeStorms) {
      if (currentTick >= storm.expiresAtTick) continue;
      const dx = x - storm.x;
      const dy = y - storm.y;
      if (dx * dx + dy * dy <= 25) return true; // radius 5
    }
    return false;
  }

  /** Tick: check if event should fire */
  tick(
    currentTick: number,
    state: GameState,
    gameMap: GameMap,
  ): { event: GameEvent; actions: EventAction[] } | null {
    // Clean expired storms
    this.activeStorms = this.activeStorms.filter(
      (s) => currentTick < s.expiresAtTick,
    );

    if (currentTick < this.nextEventTick) return null;

    // Schedule next event
    this.nextEventTick = currentTick + this.randomInterval();

    // Pick random event type
    const types = [
      GameEventType.ACID_RAIN,
      GameEventType.EARTHQUAKE,
      GameEventType.GARBAGE_SHIP,
      GameEventType.TOXIC_STORM,
    ];
    const eventType = types[Math.floor(Math.random() * types.length)];

    switch (eventType) {
      case GameEventType.ACID_RAIN:
        return this.handleAcidRain(state);
      case GameEventType.EARTHQUAKE:
        return this.handleEarthquake(currentTick);
      case GameEventType.GARBAGE_SHIP:
        return this.handleGarbageShip(state, gameMap);
      case GameEventType.TOXIC_STORM:
        return this.handleToxicStorm(currentTick, gameMap);
    }
  }

  /** Acid Rain: Damages all Tower Turrets on the map */
  private handleAcidRain(
    state: GameState,
  ): { event: GameEvent; actions: EventAction[] } {
    const event: GameEvent = { type: GameEventType.ACID_RAIN, duration: 5 };

    // Deal 50 damage to all tower turrets
    const towersToDestroy: number[] = [];
    for (const building of state.buildings.values()) {
      if (building.type === BuildingType.TOWER_TURRET) {
        building.hp -= 50;
        if (building.hp <= 0) {
          towersToDestroy.push(building.id);
        }
      }
    }

    // Remove destroyed towers
    for (const id of towersToDestroy) {
      state.removeBuilding(id);
    }

    return {
      event,
      actions: [{ type: "damage_towers", event, destroyedIds: towersToDestroy }],
    };
  }

  /** Earthquake: Reveals all Bunker Turrets for 10 seconds */
  private handleEarthquake(
    currentTick: number,
  ): { event: GameEvent; actions: EventAction[] } {
    const duration = 10;
    const event: GameEvent = { type: GameEventType.EARTHQUAKE, duration };
    this.revealedBunkerExpiry =
      currentTick + duration * BALANCE.TICK_RATE;

    return {
      event,
      actions: [{ type: "reveal_bunkers", event }],
    };
  }

  /** Garbage Ship: Drops massive resource pile at center */
  private handleGarbageShip(
    _state: GameState,
    gameMap: GameMap,
  ): { event: GameEvent; actions: EventAction[] } {
    const centerX = Math.floor(gameMap.width / 2);
    const centerY = Math.floor(gameMap.height / 2);

    const event: GameEvent = {
      type: GameEventType.GARBAGE_SHIP,
      x: centerX,
      y: centerY,
    };

    // Mark center tiles as GARBAGE_DUMP if they aren't already
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const tx = centerX + dx;
        const ty = centerY + dy;
        if (tx >= 0 && tx < gameMap.width && ty >= 0 && ty < gameMap.height) {
          gameMap.terrain[ty][tx] = TerrainType.GARBAGE_DUMP;
        }
      }
    }

    return {
      event,
      actions: [{ type: "spawn_resources", event }],
    };
  }

  /** Toxic Storm: Random area becomes impassable for 30s */
  private handleToxicStorm(
    currentTick: number,
    gameMap: GameMap,
  ): { event: GameEvent; actions: EventAction[] } {
    const x = 10 + Math.floor(Math.random() * (gameMap.width - 20));
    const y = 10 + Math.floor(Math.random() * (gameMap.height - 20));
    const duration = 30;

    const event: GameEvent = {
      type: GameEventType.TOXIC_STORM,
      x,
      y,
      duration,
      radius: 5,
    };

    this.activeStorms.push({
      x,
      y,
      expiresAtTick: currentTick + duration * BALANCE.TICK_RATE,
    });

    return {
      event,
      actions: [{ type: "block_area", event }],
    };
  }

  /** Get destroyed tower IDs from acid rain (for broadcasting) */
  getDestroyedTowers(state: GameState): number[] {
    const destroyed: number[] = [];
    for (const building of state.buildings.values()) {
      if (building.type === BuildingType.TOWER_TURRET && building.hp <= 0) {
        destroyed.push(building.id);
      }
    }
    return destroyed;
  }
}
