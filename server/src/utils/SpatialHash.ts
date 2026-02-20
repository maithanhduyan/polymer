// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Spatial Hash Grid
// ═══════════════════════════════════════════════════════════════

import type { Position } from "@polymer/shared";

interface SpatialEntity {
  id: number;
  x: number;
  y: number;
}

export class SpatialHash<T extends SpatialEntity> {
  private cellSize: number;
  private cells = new Map<string, Set<T>>();

  constructor(cellSize: number) {
    this.cellSize = cellSize;
  }

  private key(x: number, y: number): string {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  insert(entity: T): void {
    const k = this.key(entity.x, entity.y);
    let cell = this.cells.get(k);
    if (!cell) {
      cell = new Set();
      this.cells.set(k, cell);
    }
    cell.add(entity);
  }

  remove(entity: T): void {
    const k = this.key(entity.x, entity.y);
    const cell = this.cells.get(k);
    if (cell) {
      cell.delete(entity);
      if (cell.size === 0) this.cells.delete(k);
    }
  }

  update(entity: T, oldX: number, oldY: number): void {
    const oldKey = this.key(oldX, oldY);
    const newKey = this.key(entity.x, entity.y);
    if (oldKey === newKey) return;

    const oldCell = this.cells.get(oldKey);
    if (oldCell) {
      oldCell.delete(entity);
      if (oldCell.size === 0) this.cells.delete(oldKey);
    }
    this.insert(entity);
  }

  /** Query all entities within radius of a position */
  queryRadius(pos: Position, radius: number): T[] {
    const results: T[] = [];
    const minCx = Math.floor((pos.x - radius) / this.cellSize);
    const maxCx = Math.floor((pos.x + radius) / this.cellSize);
    const minCy = Math.floor((pos.y - radius) / this.cellSize);
    const maxCy = Math.floor((pos.y + radius) / this.cellSize);
    const r2 = radius * radius;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const cell = this.cells.get(`${cx},${cy}`);
        if (!cell) continue;
        for (const entity of cell) {
          const dx = entity.x - pos.x;
          const dy = entity.y - pos.y;
          if (dx * dx + dy * dy <= r2) {
            results.push(entity);
          }
        }
      }
    }

    return results;
  }

  clear(): void {
    this.cells.clear();
  }
}
