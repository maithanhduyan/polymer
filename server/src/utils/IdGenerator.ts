// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Unique ID Generator
// ═══════════════════════════════════════════════════════════════

let nextId = 1;

/** Generate a unique incremental integer ID */
export function nextEntityId(): number {
  return nextId++;
}

/** Reset the ID counter (for testing) */
export function resetIdGenerator(): void {
  nextId = 1;
}
