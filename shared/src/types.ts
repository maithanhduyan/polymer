// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Shared TypeScript Types
// ═══════════════════════════════════════════════════════════════

// ── Enums ──

export enum BuildingType {
  HQ = "hq",
  RESOURCE_PROCESSOR = "resource_processor",
  BARRACKS = "barracks",
  VEHICLE_FACTORY = "vehicle_factory",
  TOWER_TURRET = "tower_turret",
  BUNKER_TURRET = "bunker_turret",
}

export enum UnitType {
  SCAVENGER = "scavenger",
  GRUNT = "grunt",
  SHARPSHOOTER = "sharpshooter",
  SUICIDE_BOMBER = "suicide_bomber",
  PLASTIC_BULLDOZER = "plastic_bulldozer",
  HOT_PLASTIC_SPRAYER = "hot_plastic_sprayer",
  RECYCLER_DRONE = "recycler_drone",
  MUTANT = "mutant",
}

export enum GameMode {
  FFA = "ffa",
  TEAM_4V4 = "4v4",
  TEAM_2V2V2V2 = "2v2v2v2",
  KING_OF_THE_HILL = "koth",
}

export enum TerrainType {
  WASTELAND = "wasteland",
  TOXIC_POOL = "toxic_pool",
  RUBBLE = "rubble",
  ROAD = "road",
  GARBAGE_DUMP = "garbage_dump",
}

export enum GameEventType {
  ACID_RAIN = "acid_rain",
  EARTHQUAKE = "earthquake",
  GARBAGE_SHIP = "garbage_ship",
  TOXIC_STORM = "toxic_storm",
}

export enum SuperWeaponType {
  MOLTEN_PLASTIC_BOMB = "molten_plastic_bomb",
  POLYMER_EMP = "polymer_emp",
  RESOURCE_FREEZE = "resource_freeze",
}

// ── Data Types ──

export interface Position {
  x: number;
  y: number;
}

export interface PlayerResources {
  softPlastic: number;
  hardPlastic: number;
}

export interface UnitData {
  id: number;
  type: UnitType;
  ownerId: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  targetX?: number;
  targetY?: number;
}

export interface BuildingData {
  id: number;
  type: BuildingType;
  ownerId: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  tier?: number; // for HQ
  isConstructing?: boolean;
  tunnelTo?: number; // bunker turret tunnel target id
  disabledUntilTick?: number; // EMP disables buildings
}

export interface PlayerData {
  id: number;
  name: string;
  color: number;
  teamId?: number;
  resources: PlayerResources;
  isEliminated: boolean;
  pollution: number;
  allyId?: number; // current alliance partner
  allyExpiresAt?: number; // tick when alliance ends
  isSpectator?: boolean;
  isDisconnected?: boolean;
  disconnectedAtTick?: number;
}

export interface GameEvent {
  type: GameEventType;
  x?: number;
  y?: number;
  duration?: number;
  radius?: number;
}

export interface AllianceData {
  player1Id: number;
  player2Id: number;
  expiresAtTick: number;
}

// ── Room / Lobby ──

export interface RoomInfo {
  id: string;
  name: string;
  hostId: number;
  players: { id: number; name: string; ready: boolean; teamId?: number }[];
  maxPlayers: number;
  gameMode: GameMode;
  isStarted: boolean;
}

// ── Game State Snapshot (for initial sync) ──

export interface GameStateSnapshot {
  tick: number;
  players: PlayerData[];
  units: UnitData[];
  buildings: BuildingData[];
  mapSeed: number;
  gameMode: GameMode;
  teams?: TeamAssignment[];
  kothState?: KothState;
}

// ── Team & Game Mode ──

export interface TeamAssignment {
  teamId: number;
  playerIds: number[];
  teamName: string;
  teamColor: number;
}

export interface KothState {
  controlPointX: number;
  controlPointY: number;
  controlPointRadius: number;
  /** cumulative seconds each team/player has held the point */
  holdTimes: Record<number, number>;
  /** which player/team currently controls it (null=contested) */
  controllerId: number | null;
  targetSeconds: number;
}
