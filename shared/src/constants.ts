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
  STARTING_PLASTIC: 300,
  STARTING_ELECTRIC: 100,
  PROCESSOR_BASE_RATE: 1, // plastic per 5 seconds
  PROCESSOR_UPGRADE_MULTIPLIER: 1.5,
  ELECTRIC_REFINE_RATIO: 0.5, // 2 plastic → 1 electric

  // ── Building HP ──
  HQ_HP: [1000, 1500, 2000] as const, // per tier
  HQ_UPGRADE_COST_PLASTIC: [0, 500, 1000] as const,
  HQ_UPGRADE_COST_ELECTRIC: [0, 0, 200] as const,
  PROCESSOR_HP: 300,
  BARRACKS_HP: 400,
  VEHICLE_FACTORY_HP: 500,
  TOWER_TURRET_HP: 250,
  TOWER_TURRET_DPS: 12,
  TOWER_TURRET_RANGE: 10,
  BUNKER_TURRET_HP: 200,
  BUNKER_TURRET_DPS: 18,
  BUNKER_TURRET_RANGE: 6,

  // ── Building Costs (Plastic / Electric) ──
  PROCESSOR_COST_PLASTIC: 150,
  PROCESSOR_COST_ELECTRIC: 0,
  BARRACKS_COST_PLASTIC: 200,
  BARRACKS_COST_ELECTRIC: 50,
  VEHICLE_FACTORY_COST_PLASTIC: 300,
  VEHICLE_FACTORY_COST_ELECTRIC: 100,
  TOWER_TURRET_COST_PLASTIC: 100,
  TOWER_TURRET_COST_ELECTRIC: 30,
  BUNKER_TURRET_COST_PLASTIC: 120,
  BUNKER_TURRET_COST_ELECTRIC: 40,

  // ── Unit Stats ──
  UNITS: {
    SCAVENGER: { costPlastic: 30, costElectric: 0, hp: 50, dps: 0, speed: 3, range: 0 },
    GRUNT: { costPlastic: 50, costElectric: 0, hp: 100, dps: 10, speed: 3, range: 1 },
    SHARPSHOOTER: { costPlastic: 80, costElectric: 20, hp: 60, dps: 15, speed: 2, range: 8 },
    SUICIDE_BOMBER: { costPlastic: 30, costElectric: 30, hp: 40, dps: 80, speed: 4, range: 1 },
    PLASTIC_BULLDOZER: { costPlastic: 200, costElectric: 100, hp: 400, dps: 25, speed: 1.5, range: 1 },
    HOT_PLASTIC_SPRAYER: { costPlastic: 150, costElectric: 150, hp: 200, dps: 15, speed: 2, range: 4 },
    RECYCLER_DRONE: { costPlastic: 100, costElectric: 50, hp: 80, dps: 0, speed: 5, range: 0 },
    MUTANT: { costPlastic: 0, costElectric: 0, hp: 120, dps: 12, speed: 2, range: 1 },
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

  // ── Day/Night Cycle ──
  DAY_NIGHT_CYCLE_TICKS: 4800, // 240s = 4 min full cycle
  DAWN_FRACTION: 0.1, // 10% of cycle
  DAY_FRACTION: 0.4, // 40%
  DUSK_FRACTION: 0.1, // 10%
  NIGHT_FRACTION: 0.4, // 40%
  NIGHT_VISION_PENALTY: 0.7, // vision range multiplied by 0.7 at night
  NIGHT_SPEED_PENALTY: 0.85, // unit speed multiplied by 0.85 at night

  // ── Veterancy ──
  VETERAN_KILL_THRESHOLD: 3, // kills to reach Veteran (1 star)
  ELITE_KILL_THRESHOLD: 7, // kills to reach Elite (2 stars)
  LEGENDARY_KILL_THRESHOLD: 12, // kills to reach Legendary (3 stars)
  VETERAN_DAMAGE_BONUS: 1.1, // +10% damage
  VETERAN_SPEED_BONUS: 1.05, // +5% speed
  ELITE_DAMAGE_BONUS: 1.2, // +20% damage
  ELITE_SPEED_BONUS: 1.1, // +10% speed
  LEGENDARY_DAMAGE_BONUS: 1.35, // +35% damage
  LEGENDARY_SPEED_BONUS: 1.15, // +15% speed
  LEGENDARY_HP_REGEN: 0.5, // HP regen per second (Legendary only)

  // ── Map Scars ──
  SCAR_FADE_TICKS: 12000, // 600s = 10 min until fully faded
  SCAR_MAX_COUNT: 100, // garbage-collect oldest when exceeded
  SCAR_BUILDING_RADIUS: 1.5, // tile radius for building rubble
  SCAR_SUPER_WEAPON_RADIUS: 5, // tile radius for super weapon craters

  // ── Tactical Pings ──
  PING_COOLDOWN_TICKS: 60, // 3s between pings per player
  PING_DURATION_TICKS: 100, // 5s visible
  PING_MAX_ACTIVE: 3, // max simultaneous pings per player

  // ── Kill Feed ──
  KILL_FEED_MAX_ENTRIES: 6,
  KILL_FEED_DISPLAY_SECONDS: 8,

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
