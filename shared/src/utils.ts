// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Shared Utility Functions
// ═══════════════════════════════════════════════════════════════

import type { Position } from "./types.js";

/** Euclidean distance between two points */
export function distance(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Manhattan distance (grid-friendly) */
export function manhattanDistance(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Clamp a value between min and max */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Linear interpolation */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/** Check if a position is within map bounds */
export function isInBounds(pos: Position, mapSize: number): boolean {
  return pos.x >= 0 && pos.x < mapSize && pos.y >= 0 && pos.y < mapSize;
}

/** Convert tile position to pixel position */
export function tileToPixel(tileX: number, tileY: number, tileSize: number): Position {
  return { x: tileX * tileSize, y: tileY * tileSize };
}

/** Convert pixel position to tile position */
export function pixelToTile(pixelX: number, pixelY: number, tileSize: number): Position {
  return { x: Math.floor(pixelX / tileSize), y: Math.floor(pixelY / tileSize) };
}

/** Generate a unique room ID */
export function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}
