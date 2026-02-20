// ═══════════════════════════════════════════════════════════════
// Polymer Wars — A* Pathfinder
// ═══════════════════════════════════════════════════════════════

import type { Position } from "@polymer/shared";

interface PathNode {
  x: number;
  y: number;
  g: number; // cost from start
  h: number; // heuristic to end
  f: number; // g + h
  parent: PathNode | null;
}

export class Pathfinder {
  private width: number;
  private height: number;
  private blocked: boolean[][];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.blocked = Array.from({ length: height }, () => Array(width).fill(false));
  }

  setBlocked(x: number, y: number, blocked: boolean): void {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.blocked[y][x] = blocked;
    }
  }

  isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
    return this.blocked[y][x];
  }

  /** Find path from start to end using A* */
  findPath(start: Position, end: Position, maxIterations = 1000): Position[] | null {
    if (this.isBlocked(end.x, end.y)) return null;

    const openSet = new Map<string, PathNode>();
    const closedSet = new Set<string>();

    const startNode: PathNode = {
      x: start.x,
      y: start.y,
      g: 0,
      h: this.heuristic(start, end),
      f: this.heuristic(start, end),
      parent: null,
    };

    const key = (x: number, y: number) => `${x},${y}`;
    openSet.set(key(start.x, start.y), startNode);

    let iterations = 0;

    while (openSet.size > 0 && iterations < maxIterations) {
      iterations++;

      // Find node with lowest f
      let current: PathNode | null = null;
      for (const node of openSet.values()) {
        if (!current || node.f < current.f) current = node;
      }
      if (!current) break;

      // Reached destination
      if (current.x === end.x && current.y === end.y) {
        return this.reconstructPath(current);
      }

      const currentKey = key(current.x, current.y);
      openSet.delete(currentKey);
      closedSet.add(currentKey);

      // Check neighbors (4-directional)
      const neighbors = [
        { x: current.x + 1, y: current.y },
        { x: current.x - 1, y: current.y },
        { x: current.x, y: current.y + 1 },
        { x: current.x, y: current.y - 1 },
      ];

      for (const n of neighbors) {
        const nKey = key(n.x, n.y);
        if (closedSet.has(nKey) || this.isBlocked(n.x, n.y)) continue;

        const g = current.g + 1;
        const existing = openSet.get(nKey);

        if (!existing || g < existing.g) {
          const h = this.heuristic(n, end);
          const node: PathNode = { x: n.x, y: n.y, g, h, f: g + h, parent: current };
          openSet.set(nKey, node);
        }
      }
    }

    return null; // No path found
  }

  private heuristic(a: Position, b: Position): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  private reconstructPath(node: PathNode): Position[] {
    const path: Position[] = [];
    let current: PathNode | null = node;
    while (current) {
      path.unshift({ x: current.x, y: current.y });
      current = current.parent;
    }
    return path;
  }
}
