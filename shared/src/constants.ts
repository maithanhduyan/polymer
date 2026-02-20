// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Game Balance Constants (Single Source of Truth)
// ═══════════════════════════════════════════════════════════════

export const BALANCE = {
  // ── Core ──
  TICK_RATE: 20, // ticks per second
  TICK_INTERVAL_MS: 50, // milliseconds per tick
  MAP_SIZE: 200, // tiles
  TILE_SIZE: 32, // pixels per tile
  MAX_PLAYERS: 8,
  MAX_UNITS_PER_PLAYER: 50,

  // ── Resources ──
  STARTING_SOFT_PLASTIC: 300,
  STARTING_HARD_PLASTIC: 100,
  PROCESSOR_BASE_RATE: 1, // soft plastic per 5 seconds
  PROCESSOR_UPGRADE_MULTIPLIER: 1.5,
  HARD_PLASTIC_REFINE_RATIO: 0.5, // 2 soft → 1 hard

  // ── Building HP ──
  HQ_HP: [1000, 1500, 2000] as const, // per tier
  HQ_UPGRADE_COST_SOFT: [0, 500, 1000] as const,
  HQ_UPGRADE_COST_HARD: [0, 0, 200] as const,
  PROCESSOR_HP: 300,
  BARRACKS_HP: 400,
  VEHICLE_FACTORY_HP: 500,
  TOWER_TURRET_HP: 250,
  TOWER_TURRET_DPS: 12,
  TOWER_TURRET_RANGE: 10,
  BUNKER_TURRET_HP: 200,
  BUNKER_TURRET_DPS: 18,
  BUNKER_TURRET_RANGE: 6,

  // ── Building Costs (Soft / Hard) ──
  PROCESSOR_COST_SOFT: 150,
  PROCESSOR_COST_HARD: 0,
  BARRACKS_COST_SOFT: 200,
  BARRACKS_COST_HARD: 50,
  VEHICLE_FACTORY_COST_SOFT: 300,
  VEHICLE_FACTORY_COST_HARD: 100,
  TOWER_TURRET_COST_SOFT: 100,
  TOWER_TURRET_COST_HARD: 30,
  BUNKER_TURRET_COST_SOFT: 120,
  BUNKER_TURRET_COST_HARD: 40,

  // ── Unit Stats ──
  UNITS: {
    SCAVENGER: { costSoft: 30, costHard: 0, hp: 50, dps: 0, speed: 3, range: 0 },
    GRUNT: { costSoft: 50, costHard: 0, hp: 100, dps: 10, speed: 3, range: 1 },
    SHARPSHOOTER: { costSoft: 80, costHard: 20, hp: 60, dps: 15, speed: 2, range: 8 },
    SUICIDE_BOMBER: { costSoft: 30, costHard: 30, hp: 40, dps: 80, speed: 4, range: 1 },
    PLASTIC_BULLDOZER: { costSoft: 200, costHard: 100, hp: 400, dps: 25, speed: 1.5, range: 1 },
    HOT_PLASTIC_SPRAYER: { costSoft: 150, costHard: 150, hp: 200, dps: 15, speed: 2, range: 4 },
    RECYCLER_DRONE: { costSoft: 100, costHard: 50, hp: 80, dps: 0, speed: 5, range: 0 },
    MUTANT: { costSoft: 0, costHard: 0, hp: 120, dps: 12, speed: 2, range: 1 },
  } as const,

  // ── Pollution ──
  POLLUTION_MEDIUM_THRESHOLD: 500,
  POLLUTION_HIGH_THRESHOLD: 1000,
  POLLUTION_CRITICAL_THRESHOLD: 1500,
  MUTANT_SPAWN_INTERVAL: 30, // seconds

  // ── Random Events ──
  EVENT_MIN_INTERVAL: 90, // seconds
  EVENT_MAX_INTERVAL: 180,

  // ── Diplomacy ──
  ALLIANCE_MAX_DURATION: 60, // seconds
  BETRAY_COOLDOWN: 30,

  // ── Super Weapons ──
  MOLTEN_BOMB_COST: 500,
  MOLTEN_BOMB_COOLDOWN: 120,
  MOLTEN_BOMB_RADIUS: 5,
  MOLTEN_BOMB_DAMAGE: 300,
  EMP_COST: 400,
  EMP_COOLDOWN: 90,
  EMP_RADIUS: 8,
  EMP_DISABLE_DURATION: 15, // seconds
  RESOURCE_FREEZE_COST: 300,
  RESOURCE_FREEZE_COOLDOWN: 60,
  RESOURCE_FREEZE_DURATION: 20, // seconds

  // ── Tunnel ──
  TUNNEL_MOVE_TICKS: 40, // 2 seconds to teleport

  // ── Win Conditions ──
  KING_OF_HILL_TARGET: 300, // seconds
  DISCONNECT_TIMEOUT: 60, // seconds before elimination
  RECONNECT_WINDOW: 30, // seconds

  // ── ELO / Ranking ──
  ELO_DEFAULT_RATING: 1000,
  ELO_K_FACTOR: 32, // standard K-factor
  ELO_K_FACTOR_NEW_PLAYER: 40, // higher volatility for new players (<30 games)
  ELO_NEW_PLAYER_THRESHOLD: 30, // games before regular K-factor
  ELO_MIN_RATING: 100, // floor

  // ── Anti-Cheat ──
  ANTICHEAT_MAX_COMMANDS_PER_TICK: 10,
  ANTICHEAT_RATE_LIMIT_WINDOW_MS: 1000,
  ANTICHEAT_MAX_MESSAGES_PER_WINDOW: 30,
  ANTICHEAT_MAX_MOVE_SPEED_TOLERANCE: 1.2, // 20% tolerance over max speed

  // ── Auth ──
  AUTH_SESSION_TTL_SECONDS: 86400, // 24 hours
  AUTH_TOKEN_LENGTH: 32,
  AUTH_PASSWORD_MIN_LENGTH: 6,
  AUTH_USERNAME_MIN_LENGTH: 3,
  AUTH_USERNAME_MAX_LENGTH: 20,
} as const;

export type Balance = typeof BALANCE;
