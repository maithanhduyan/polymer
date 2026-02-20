// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Map Data
// ═══════════════════════════════════════════════════════════════

import { TerrainType, BALANCE, type Position } from "@polymer/shared";
import { Pathfinder } from "../utils/Pathfinder.js";

export class GameMap {
  readonly width: number;
  readonly height: number;
  readonly terrain: TerrainType[][];
  readonly pathfinder: Pathfinder;

  constructor(width: number, height: number, seed: number) {
    this.width = width;
    this.height = height;
    this.terrain = Array.from({ length: height }, () =>
      Array(width).fill(TerrainType.WASTELAND),
    );
    this.pathfinder = new Pathfinder(width, height);
    this.generate(seed);
  }

  /** Simple seeded map generation */
  private generate(seed: number): void {
    // Simple seeded random
    let s = seed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };

    const cx = Math.floor(this.width / 2);
    const cy = Math.floor(this.height / 2);

    // Place garbage dump in center area
    for (let y = cy - 8; y <= cy + 8; y++) {
      for (let x = cx - 8; x <= cx + 8; x++) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
          this.terrain[y][x] = TerrainType.GARBAGE_DUMP;
        }
      }
    }

    // Scatter some toxic pools and rubble
    for (let i = 0; i < Math.floor(this.width * this.height * 0.02); i++) {
      const x = Math.floor(rand() * this.width);
      const y = Math.floor(rand() * this.height);
      // Don't place on center or near spawn positions
      const distToCenter = Math.abs(x - cx) + Math.abs(y - cy);
      if (distToCenter < 12) continue;

      if (rand() < 0.3) {
        this.terrain[y][x] = TerrainType.TOXIC_POOL;
        this.pathfinder.setBlocked(x, y, true);
      } else if (rand() < 0.5) {
        this.terrain[y][x] = TerrainType.RUBBLE;
      }
    }

    // Place some roads connecting spawn points
    for (let x = 0; x < this.width; x++) {
      if (this.terrain[cy][x] === TerrainType.WASTELAND) {
        this.terrain[cy][x] = TerrainType.ROAD;
      }
    }
    for (let y = 0; y < this.height; y++) {
      if (this.terrain[y][cx] === TerrainType.WASTELAND) {
        this.terrain[y][cx] = TerrainType.ROAD;
      }
    }
  }

  /** Get 8 equidistant spawn positions around the map perimeter */
  getSpawnPositions(): Position[] {
    const cx = this.width / 2;
    const cy = this.height / 2;
    const radius = Math.min(this.width, this.height) * 0.4;
    const positions: Position[] = [];

    for (let i = 0; i < BALANCE.MAX_PLAYERS; i++) {
      const angle = (i / BALANCE.MAX_PLAYERS) * Math.PI * 2;
      positions.push({
        x: Math.floor(cx + Math.cos(angle) * radius),
        y: Math.floor(cy + Math.sin(angle) * radius),
      });
    }

    return positions;
  }
}
