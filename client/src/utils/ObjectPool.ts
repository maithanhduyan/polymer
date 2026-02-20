// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Generic Object Pool
// Reduces GC pressure by recycling frequently created/destroyed objects
// ═══════════════════════════════════════════════════════════════

export class ObjectPool<T> {
  private pool: T[] = [];
  private factory: () => T;
  private reset: (obj: T) => void;
  private maxSize: number;

  constructor(factory: () => T, reset: (obj: T) => void, maxSize = 200) {
    this.factory = factory;
    this.reset = reset;
    this.maxSize = maxSize;
  }

  /** Preallocate N objects */
  warm(count: number): void {
    for (let i = 0; i < count && this.pool.length < this.maxSize; i++) {
      this.pool.push(this.factory());
    }
  }

  /** Get an object from the pool (or create a new one) */
  acquire(): T {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.factory();
  }

  /** Return an object to the pool */
  release(obj: T): void {
    if (this.pool.length < this.maxSize) {
      this.reset(obj);
      this.pool.push(obj);
    }
  }

  /** Current pool size (available objects) */
  get available(): number {
    return this.pool.length;
  }

  /** Clear the pool */
  clear(): void {
    this.pool.length = 0;
  }
}
