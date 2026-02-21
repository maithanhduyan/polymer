// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Fixed-Point Math Utility (Phase 6: Determinism)
// ═══════════════════════════════════════════════════════════════
//
// All game logic MUST use fixed-point arithmetic for deterministic
// simulation. This enables: replay system, anti-cheat verification,
// and competitive integrity.
//
// Scale factor: 1000 (3 decimal places of precision)
// Example: 3.5 → 3500, 1.234 → 1234
// ═══════════════════════════════════════════════════════════════

/** Fixed-point number (integer representing value × SCALE) */
export type Fixed = number & { readonly __brand: "Fixed" };

/** Scale factor: 1 real unit = 1000 fixed-point units */
export const SCALE = 1000 as const;

/** Half scale for rounding in division */
const HALF_SCALE = 500;

// ── Conversion ──

/** Convert a floating-point number to fixed-point */
export function fromFloat(value: number): Fixed {
  return Math.round(value * SCALE) as Fixed;
}

/** Convert fixed-point back to floating-point (for display only!) */
export function toFloat(fixed: Fixed): number {
  return fixed / SCALE;
}

/** Convert an integer to fixed-point */
export function fromInt(value: number): Fixed {
  return (value * SCALE) as Fixed;
}

/** Convert fixed-point to integer (truncates) */
export function toInt(fixed: Fixed): number {
  return (fixed / SCALE) | 0;
}

// ── Arithmetic ──

/** Add two fixed-point numbers */
export function add(a: Fixed, b: Fixed): Fixed {
  return (a + b) as Fixed;
}

/** Subtract b from a */
export function sub(a: Fixed, b: Fixed): Fixed {
  return (a - b) as Fixed;
}

/** Multiply two fixed-point numbers */
export function mul(a: Fixed, b: Fixed): Fixed {
  // (a * b) / SCALE — use integer division with rounding
  return (((a * b) + HALF_SCALE) / SCALE | 0) as Fixed;
}

/** Divide a by b */
export function div(a: Fixed, b: Fixed): Fixed {
  if (b === 0) throw new Error("FixedMath: division by zero");
  // (a * SCALE) / b — scale up first for precision
  return (((a * SCALE) + (b >> 1)) / b | 0) as Fixed;
}

/** Multiply fixed-point by an integer (no rescaling needed) */
export function mulInt(a: Fixed, integer: number): Fixed {
  return (a * integer) as Fixed;
}

/** Divide fixed-point by an integer */
export function divInt(a: Fixed, integer: number): Fixed {
  if (integer === 0) throw new Error("FixedMath: division by zero");
  return ((a + (integer >> 1)) / integer | 0) as Fixed;
}

// ── Comparison ──

export function gt(a: Fixed, b: Fixed): boolean { return a > b; }
export function gte(a: Fixed, b: Fixed): boolean { return a >= b; }
export function lt(a: Fixed, b: Fixed): boolean { return a < b; }
export function lte(a: Fixed, b: Fixed): boolean { return a <= b; }
export function eq(a: Fixed, b: Fixed): boolean { return a === b; }

/** Minimum of two fixed-point numbers */
export function min(a: Fixed, b: Fixed): Fixed {
  return (a < b ? a : b) as Fixed;
}

/** Maximum of two fixed-point numbers */
export function max(a: Fixed, b: Fixed): Fixed {
  return (a > b ? a : b) as Fixed;
}

/** Clamp fixed-point value between min and max */
export function clamp(value: Fixed, lo: Fixed, hi: Fixed): Fixed {
  if (value < lo) return lo;
  if (value > hi) return hi;
  return value;
}

/** Absolute value */
export function abs(a: Fixed): Fixed {
  return (a < 0 ? -a : a) as Fixed;
}

// ── Advanced Math ──

/**
 * Integer square root using Newton's method (no floating-point)
 * Returns fixed-point sqrt of a fixed-point input
 */
export function sqrt(a: Fixed): Fixed {
  if (a <= (0 as Fixed)) return 0 as Fixed;

  // We need sqrt(a / SCALE) * SCALE = sqrt(a * SCALE)
  let n = a * SCALE; // Scale up for precision
  let x = n;
  let y = ((x + 1) / 2) | 0;

  while (y < x) {
    x = y;
    y = ((x + (n / x | 0)) / 2) | 0;
  }

  return x as Fixed;
}

/**
 * Fixed-point distance between two points
 * distance = sqrt((x2-x1)² + (y2-y1)²)
 */
export function distance(
  x1: Fixed, y1: Fixed,
  x2: Fixed, y2: Fixed,
): Fixed {
  const dx = sub(x2, x1);
  const dy = sub(y2, y1);
  // dx*dx + dy*dy — but we need to be careful with scale
  const dx2 = mul(dx, dx);
  const dy2 = mul(dy, dy);
  return sqrt(add(dx2, dy2));
}

/**
 * Linear interpolation: a + (b - a) * t
 * t should be a fixed-point value between 0 and SCALE (0.0 to 1.0)
 */
export function lerp(a: Fixed, b: Fixed, t: Fixed): Fixed {
  const diff = sub(b, a);
  return add(a, mul(diff, t));
}

// ═══════════════════════════════════════════════════════════════
// Seeded PRNG — Deterministic Random Number Generator
// ═══════════════════════════════════════════════════════════════
// Xorshift128+ — fast, deterministic, good distribution
// Same seed + same call sequence = same results ALWAYS

export class SeededRNG {
  private s0: number;
  private s1: number;

  constructor(seed: number) {
    // Initialize state from seed using splitmix64
    this.s0 = this.splitmix(seed);
    this.s1 = this.splitmix(this.s0);
    if (this.s0 === 0 && this.s1 === 0) {
      this.s0 = 1; // Avoid zero state
    }
  }

  private splitmix(state: number): number {
    state = (state + 0x9e3779b97f4a7c15) | 0;
    state = Math.imul(state ^ (state >>> 30), 0xbf58476d1ce4e5b9);
    state = Math.imul(state ^ (state >>> 27), 0x94d049bb133111eb);
    return state ^ (state >>> 31);
  }

  /** Get next raw integer (32-bit) */
  nextInt32(): number {
    let s1 = this.s0;
    const s0 = this.s1;
    this.s0 = s0;
    s1 ^= s1 << 23;
    s1 ^= s1 >>> 17;
    s1 ^= s0;
    s1 ^= s0 >>> 26;
    this.s1 = s1;
    return (this.s0 + this.s1) | 0;
  }

  /** Get next fixed-point value in range [0, SCALE) — i.e., [0.0, 1.0) */
  nextFixed(): Fixed {
    const raw = this.nextInt32();
    return (((raw >>> 0) % SCALE) as Fixed);
  }

  /** Get next integer in range [min, max] inclusive */
  nextRange(min: number, max: number): number {
    const raw = this.nextInt32() >>> 0; // unsigned
    return min + (raw % (max - min + 1));
  }

  /** Get next fixed-point in range [minFixed, maxFixed] */
  nextFixedRange(lo: Fixed, hi: Fixed): Fixed {
    const range = hi - lo;
    if (range <= 0) return lo;
    const raw = this.nextInt32() >>> 0;
    return ((lo + (raw % (range + 1))) as Fixed);
  }

  /** Get current state for serialization (replay/save) */
  getState(): [number, number] {
    return [this.s0, this.s1];
  }

  /** Restore state from serialization */
  setState(s0: number, s1: number): void {
    this.s0 = s0;
    this.s1 = s1;
  }
}

// ── Common Constants as Fixed-Point ──

export const FIXED_ZERO = 0 as Fixed;
export const FIXED_ONE = SCALE as Fixed;
export const FIXED_HALF = HALF_SCALE as Fixed;
export const FIXED_TWO = (SCALE * 2) as Fixed;
export const FIXED_TEN = (SCALE * 10) as Fixed;

// ── Namespace Export for Convenience ──

export const FixedMath = {
  SCALE,
  fromFloat,
  toFloat,
  fromInt,
  toInt,
  add,
  sub,
  mul,
  div,
  mulInt,
  divInt,
  gt,
  gte,
  lt,
  lte,
  eq,
  min,
  max,
  clamp,
  abs,
  sqrt,
  distance,
  lerp,
  ZERO: FIXED_ZERO,
  ONE: FIXED_ONE,
  HALF: FIXED_HALF,
} as const;
