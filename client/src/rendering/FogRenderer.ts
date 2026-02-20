// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Client-side Fog of War
// ═══════════════════════════════════════════════════════════════
//
// Computes visibility based on own units/buildings and renders
// fog overlay tiles. Uses three states:
//   - UNEXPLORED  → fully black
//   - EXPLORED    → semi-transparent (visited before)
//   - VISIBLE     → clear (currently in vision range)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BALANCE, type UnitData, type BuildingData } from "@polymer/shared";
import { GAME_CONFIG } from "../config.js";

const UNIT_VISION = 6;
const BUILDING_VISION = 9;

export enum FogState {
  UNEXPLORED = 0,
  EXPLORED = 1,
  VISIBLE = 2,
}

export class ClientFogOfWar {
  private mapSize: number;
  private tileSize: number;
  /** Current fog state per cell */
  private grid: FogState[][];
  /** Fog sprite pool — only create sprites for non-VISIBLE tiles */
  private fogSprites: (Phaser.GameObjects.Image | null)[][];
  private scene: Phaser.Scene;
  private fogLayer: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.mapSize = BALANCE.MAP_SIZE;
    this.tileSize = GAME_CONFIG.TILE_SIZE;

    this.grid = Array.from({ length: this.mapSize }, () =>
      Array(this.mapSize).fill(FogState.UNEXPLORED),
    );
    this.fogSprites = Array.from({ length: this.mapSize }, () =>
      Array(this.mapSize).fill(null),
    );

    // Container rendered above everything else
    this.fogLayer = scene.add.container(0, 0);
    this.fogLayer.setDepth(900);
  }

  /**
   * Recompute visibility for the local player based on their
   * current units and buildings, then update fog sprites.
   */
  update(
    playerId: number,
    units: Map<number, UnitData>,
    buildings: Map<number, BuildingData>,
  ): void {
    // Demote all VISIBLE → EXPLORED (keep explored state)
    for (let y = 0; y < this.mapSize; y++) {
      for (let x = 0; x < this.mapSize; x++) {
        if (this.grid[y][x] === FogState.VISIBLE) {
          this.grid[y][x] = FogState.EXPLORED;
        }
      }
    }

    // Reveal around own units
    for (const unit of units.values()) {
      if (unit.ownerId === playerId) {
        this.revealCircle(Math.round(unit.x), Math.round(unit.y), UNIT_VISION);
      }
    }

    // Reveal around own buildings
    for (const building of buildings.values()) {
      if (building.ownerId === playerId) {
        this.revealCircle(Math.round(building.x), Math.round(building.y), BUILDING_VISION);
      }
    }

    // Update sprites — only manage visible viewport + margin
    this.updateVisibleSprites();
  }

  /** Check if a tile is currently visible */
  isVisible(x: number, y: number): boolean {
    if (x < 0 || x >= this.mapSize || y < 0 || y >= this.mapSize) return false;
    return this.grid[y][x] === FogState.VISIBLE;
  }

  /** Check if tile has been explored */
  isExplored(x: number, y: number): boolean {
    if (x < 0 || x >= this.mapSize || y < 0 || y >= this.mapSize) return false;
    return this.grid[y][x] >= FogState.EXPLORED;
  }

  getState(x: number, y: number): FogState {
    if (x < 0 || x >= this.mapSize || y < 0 || y >= this.mapSize)
      return FogState.UNEXPLORED;
    return this.grid[y][x];
  }

  destroy(): void {
    this.fogLayer.destroy(true);
  }

  // ── Internal ──

  private revealCircle(cx: number, cy: number, radius: number): void {
    const r2 = radius * radius;
    const minX = Math.max(0, cx - radius);
    const maxX = Math.min(this.mapSize - 1, cx + radius);
    const minY = Math.max(0, cy - radius);
    const maxY = Math.min(this.mapSize - 1, cy + radius);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) {
          this.grid[y][x] = FogState.VISIBLE;
        }
      }
    }
  }

  /**
   * Only manage fog sprites within the camera viewport (+margin)
   * to avoid creating 200×200 = 40k sprites.
   */
  private updateVisibleSprites(): void {
    const cam = this.scene.cameras.main;
    const ts = this.tileSize;
    const margin = 3; // extra tiles beyond viewport

    const startX = Math.max(0, Math.floor((cam.scrollX - cam.width / 2) / ts) - margin);
    const endX = Math.min(this.mapSize - 1, Math.ceil((cam.scrollX + cam.width * 1.5) / ts) + margin);
    const startY = Math.max(0, Math.floor((cam.scrollY - cam.height / 2) / ts) - margin);
    const endY = Math.min(this.mapSize - 1, Math.ceil((cam.scrollY + cam.height * 1.5) / ts) + margin);

    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const state = this.grid[y][x];
        const existing = this.fogSprites[y][x];

        if (state === FogState.VISIBLE) {
          // Clear — remove fog sprite if present
          if (existing) {
            existing.setVisible(false);
          }
        } else if (state === FogState.EXPLORED) {
          if (existing) {
            existing.setTexture("fog_explored");
            existing.setVisible(true);
          } else {
            const sprite = this.scene.add
              .image(x * ts, y * ts, "fog_explored")
              .setOrigin(0)
              .setDepth(900);
            this.fogLayer.add(sprite);
            this.fogSprites[y][x] = sprite;
          }
        } else {
          // UNEXPLORED
          if (existing) {
            existing.setTexture("fog_full");
            existing.setVisible(true);
          } else {
            const sprite = this.scene.add
              .image(x * ts, y * ts, "fog_full")
              .setOrigin(0)
              .setDepth(900);
            this.fogLayer.add(sprite);
            this.fogSprites[y][x] = sprite;
          }
        }
      }
    }
  }
}
