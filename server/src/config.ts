// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Server Configuration
// ═══════════════════════════════════════════════════════════════

export const SERVER_CONFIG = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || "0.0.0.0",
  MAX_ROOMS: 10,
  MAX_PLAYERS_PER_ROOM: 8,
  TICK_RATE: 20,
  TICK_INTERVAL_MS: 50,
} as const;
