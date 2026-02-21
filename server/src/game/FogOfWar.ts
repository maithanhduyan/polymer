// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Fog of War (per-player)
// ═══════════════════════════════════════════════════════════════

import type { GameState } from "./GameState.js";
import type { Player } from "../room/Player.js";

const UNIT_VISION_RADIUS = 5; // tiles
const BUILDING_VISION_RADIUS = 8;

export class FogOfWar {
  /** Per-player visibility grids */
  private visibility = new Map<number, boolean[][]>();
  private mapSize: number;

  constructor(mapSize: number) {
    this.mapSize = mapSize;
  }

  addPlayer(playerId: number): void {
    this.visibility.set(
      playerId,
      Array.from({ length: this.mapSize }, () => Array(this.mapSize).fill(false)),
    );
  }

  /** Recompute visibility for all players based on current units/buildings */
  update(state: GameState, players?: Map<number, Player>): void {
    // Reset all to false
    for (const grid of this.visibility.values()) {
      for (let y = 0; y < this.mapSize; y++) {
        for (let x = 0; x < this.mapSize; x++) {
          grid[y][x] = false;
        }
      }
    }

    // Reveal around units (apply faction vision multiplier)
    for (const unit of state.units.values()) {
      const owner = players?.get(unit.ownerId);
      const visMul = owner?.factionBonus?.visionMultiplier ?? 1;
      this.revealCircle(unit.ownerId, unit.x, unit.y, Math.round(UNIT_VISION_RADIUS * visMul));
    }

    // Reveal around buildings (apply faction vision multiplier)
    for (const building of state.buildings.values()) {
      const owner = players?.get(building.ownerId);
      const visMul = owner?.factionBonus?.visionMultiplier ?? 1;
      this.revealCircle(building.ownerId, building.x, building.y, Math.round(BUILDING_VISION_RADIUS * visMul));
    }
  }

  /** Reveal a position to a specific player (public for earthquake bunker reveal) */
  revealPosition(playerId: number, x: number, y: number, radius: number): void {
    this.revealCircle(playerId, x, y, radius);
  }

  private revealCircle(playerId: number, cx: number, cy: number, radius: number): void {
    const grid = this.visibility.get(playerId);
    if (!grid) return;

    const icx = Math.floor(cx);
    const icy = Math.floor(cy);
    const minX = Math.max(0, icx - radius);
    const maxX = Math.min(this.mapSize - 1, icx + radius);
    const minY = Math.max(0, icy - radius);
    const maxY = Math.min(this.mapSize - 1, icy + radius);
    const r2 = radius * radius;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) {
          grid[y][x] = true;
        }
      }
    }
  }

  /** Check if a tile is visible to a player */
  isVisible(playerId: number, x: number, y: number): boolean {
    const grid = this.visibility.get(playerId);
    if (!grid) return false;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.mapSize || iy < 0 || iy >= this.mapSize) return false;
    return grid[iy][ix];
  }
}
