// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Day/Night Cycle System
// ═══════════════════════════════════════════════════════════════
// Manages the 4-phase day/night cycle: Dawn → Day → Dusk → Night
// Affects unit vision range and movement speed during night.

import { BALANCE, DayPhase } from "@polymer/shared";

export interface DayNightState {
  currentPhase: DayPhase;
  cycleTick: number; // 0 to CYCLE_TICKS-1
  progress: number; // 0-1 within current phase
}

const CYCLE = BALANCE.DAY_NIGHT_CYCLE_TICKS;
const DAWN_END = Math.floor(CYCLE * BALANCE.DAWN_FRACTION);
const DAY_END = DAWN_END + Math.floor(CYCLE * BALANCE.DAY_FRACTION);
const DUSK_END = DAY_END + Math.floor(CYCLE * BALANCE.DUSK_FRACTION);
// NIGHT_END = CYCLE (wraps to 0)

export function createDayNightState(): DayNightState {
  return {
    currentPhase: DayPhase.DAWN,
    cycleTick: 0,
    progress: 0,
  };
}

function getPhaseAt(cycleTick: number): { phase: DayPhase; progress: number } {
  if (cycleTick < DAWN_END) {
    return { phase: DayPhase.DAWN, progress: cycleTick / DAWN_END };
  }
  if (cycleTick < DAY_END) {
    return {
      phase: DayPhase.DAY,
      progress: (cycleTick - DAWN_END) / (DAY_END - DAWN_END),
    };
  }
  if (cycleTick < DUSK_END) {
    return {
      phase: DayPhase.DUSK,
      progress: (cycleTick - DAY_END) / (DUSK_END - DAY_END),
    };
  }
  return {
    phase: DayPhase.NIGHT,
    progress: (cycleTick - DUSK_END) / (CYCLE - DUSK_END),
  };
}

/** Returns true if the phase changed this tick (so we should broadcast). */
export function tickDayNightSystem(state: DayNightState): boolean {
  const prevPhase = state.currentPhase;
  state.cycleTick = (state.cycleTick + 1) % CYCLE;
  const { phase, progress } = getPhaseAt(state.cycleTick);
  state.currentPhase = phase;
  state.progress = progress;
  return phase !== prevPhase;
}

/** Get vision range multiplier for current phase. */
export function getVisionMultiplier(state: DayNightState): number {
  switch (state.currentPhase) {
    case DayPhase.NIGHT:
      return BALANCE.NIGHT_VISION_PENALTY;
    case DayPhase.DUSK:
      return 0.85; // slightly reduced during dusk transition
    default:
      return 1.0;
  }
}

/** Get movement speed multiplier for current phase. */
export function getSpeedMultiplier(state: DayNightState): number {
  switch (state.currentPhase) {
    case DayPhase.NIGHT:
      return BALANCE.NIGHT_SPEED_PENALTY;
    default:
      return 1.0;
  }
}

/**
 * Get the ambient light level for the current state (0 = pitch dark, 1 = full light).
 * Dawn ramps up from 0.3→1.0, Day stays 1.0, Dusk ramps down 1.0→0.3, Night stays 0.3.
 */
export function getAmbientLight(state: DayNightState): number {
  const MIN = 0.3;
  switch (state.currentPhase) {
    case DayPhase.DAWN:
      return MIN + state.progress * (1.0 - MIN);
    case DayPhase.DAY:
      return 1.0;
    case DayPhase.DUSK:
      return 1.0 - state.progress * (1.0 - MIN);
    case DayPhase.NIGHT:
      return MIN;
    default:
      return 1.0;
  }
}
