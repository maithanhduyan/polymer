// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Client-side Interpolation
// ═══════════════════════════════════════════════════════════════
//
// Server sends position updates every 3 ticks (~150ms at 20 tick/s).
// This module smoothly interpolates between received positions
// so units don't "teleport" each update.
// ═══════════════════════════════════════════════════════════════

interface EntitySnapshot {
  prevX: number;
  prevY: number;
  targetX: number;
  targetY: number;
  /** Timestamp (ms) when the latest target was received */
  timestamp: number;
}

/** Expected interval between server position updates (ms) */
const UPDATE_INTERVAL = 150; // 3 ticks × 50ms

export class Interpolator {
  private entities = new Map<number, EntitySnapshot>();

  /**
   * Called when a new server position arrives for an entity.
   * Stores the previous interpolated position as `prev` and
   * sets the new `target`.
   */
  updateTarget(id: number, newX: number, newY: number): void {
    const existing = this.entities.get(id);
    const now = performance.now();

    if (existing) {
      // Use current interpolated position as new "previous"
      const t = Math.min((now - existing.timestamp) / UPDATE_INTERVAL, 1);
      existing.prevX = existing.prevX + (existing.targetX - existing.prevX) * t;
      existing.prevY = existing.prevY + (existing.targetY - existing.prevY) * t;
      existing.targetX = newX;
      existing.targetY = newY;
      existing.timestamp = now;
    } else {
      this.entities.set(id, {
        prevX: newX,
        prevY: newY,
        targetX: newX,
        targetY: newY,
        timestamp: now,
      });
    }
  }

  /**
   * Get the smoothly interpolated position for an entity.
   * Returns null if entity is not tracked.
   */
  getPosition(id: number): { x: number; y: number } | null {
    const snap = this.entities.get(id);
    if (!snap) return null;

    const t = Math.min((performance.now() - snap.timestamp) / UPDATE_INTERVAL, 1);
    return {
      x: snap.prevX + (snap.targetX - snap.prevX) * t,
      y: snap.prevY + (snap.targetY - snap.prevY) * t,
    };
  }

  /**
   * Set an entity immediately to a position (for newly spawned entities).
   */
  setImmediate(id: number, x: number, y: number): void {
    this.entities.set(id, {
      prevX: x,
      prevY: y,
      targetX: x,
      targetY: y,
      timestamp: performance.now(),
    });
  }

  /** Remove a tracked entity */
  remove(id: number): void {
    this.entities.delete(id);
  }

  /** Clear all tracked entities */
  clear(): void {
    this.entities.clear();
  }
}
