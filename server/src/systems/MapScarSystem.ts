// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Map Scar System
// ═══════════════════════════════════════════════════════════════
// When buildings are destroyed or super weapons impact, permanent
// scars (craters, rubble, corrosion) appear on the map and slowly
// fade over time. Provides visual storytelling of past battles.

import { BALANCE, ScarType } from "@polymer/shared";
import type { MapScar } from "@polymer/shared";

let nextScarId = 1;

export interface ScarSystemState {
  scars: MapScar[];
}

export function createScarSystemState(): ScarSystemState {
  return { scars: [] };
}

/** Create a scar at the given location. Returns the new MapScar for broadcasting. */
export function createScar(
  state: ScarSystemState,
  type: ScarType,
  x: number,
  y: number,
  radius: number,
  currentTick: number,
): MapScar {
  const scar: MapScar = {
    id: nextScarId++,
    type,
    x,
    y,
    radius,
    createdAtTick: currentTick,
    opacity: 1.0,
  };

  state.scars.push(scar);

  // Garbage-collect oldest if over limit
  while (state.scars.length > BALANCE.SCAR_MAX_COUNT) {
    state.scars.shift();
  }

  return scar;
}

/** Create building rubble scar when a building is destroyed. */
export function createBuildingRubble(
  state: ScarSystemState,
  x: number,
  y: number,
  currentTick: number,
): MapScar {
  return createScar(
    state,
    ScarType.RUBBLE_PILE,
    x,
    y,
    BALANCE.SCAR_BUILDING_RADIUS,
    currentTick,
  );
}

/** Create super weapon blast crater. */
export function createSuperWeaponCrater(
  state: ScarSystemState,
  x: number,
  y: number,
  currentTick: number,
): MapScar {
  return createScar(
    state,
    ScarType.BLAST_CRATER,
    x,
    y,
    BALANCE.SCAR_SUPER_WEAPON_RADIUS,
    currentTick,
  );
}

/** Create corrosion stain from acid rain or pollution. */
export function createCorrosionStain(
  state: ScarSystemState,
  x: number,
  y: number,
  radius: number,
  currentTick: number,
): MapScar {
  return createScar(state, ScarType.CORROSION_STAIN, x, y, radius, currentTick);
}

/** Create wreckage field from unit battle. */
export function createWreckage(
  state: ScarSystemState,
  x: number,
  y: number,
  currentTick: number,
): MapScar {
  return createScar(state, ScarType.WRECKAGE_FIELD, x, y, 1.0, currentTick);
}

/** Fade scars over time and remove fully faded ones. Call every tick. */
export function tickScarSystem(
  state: ScarSystemState,
  currentTick: number,
): void {
  state.scars = state.scars.filter((scar) => {
    const age = currentTick - scar.createdAtTick;
    if (age >= BALANCE.SCAR_FADE_TICKS) {
      return false; // fully faded, remove
    }
    scar.opacity = 1.0 - age / BALANCE.SCAR_FADE_TICKS;
    return true;
  });
}
