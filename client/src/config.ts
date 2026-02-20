// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Game Configuration
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";

export const GAME_CONFIG = {
  TILE_SIZE: BALANCE.TILE_SIZE,
  MAP_SIZE: BALANCE.MAP_SIZE,
  CAMERA_SPEED: 10,
  CAMERA_ZOOM_MIN: 0.25,
  CAMERA_ZOOM_MAX: 2,
  CAMERA_ZOOM_STEP: 0.1,
  SELECTION_COLOR: 0x00ff00,
  SELECTION_ALPHA: 0.3,
  SERVER_URL: `ws://${window.location.hostname}:3000/ws`,
} as const;
