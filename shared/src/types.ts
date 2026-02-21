// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Shared TypeScript Types
// ═══════════════════════════════════════════════════════════════

import type { FactionId } from "./factions.js";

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

// ── Day/Night Cycle ──

export enum DayPhase {
  DAWN = "dawn",
  DAY = "day",
  DUSK = "dusk",
  NIGHT = "night",
}

// ── Unit Veterancy ──

export enum VeterancyRank {
  ROOKIE = 0,
  VETERAN = 1, // 1 star
  ELITE = 2, // 2 stars
  LEGENDARY = 3, // 3 stars + glow
}

// ── Map Scars ──

export enum ScarType {
  RUBBLE_PILE = "rubble_pile",
  BLAST_CRATER = "blast_crater",
  WRECKAGE_FIELD = "wreckage_field",
  CORROSION_STAIN = "corrosion_stain",
}

export interface MapScar {
  id: number;
  type: ScarType;
  x: number;
  y: number;
  radius: number;
  createdAtTick: number;
  opacity: number; // 0.75–1.0, fades over time
}

// ── Tactical Pings ──

export enum PingType {
  ALERT = "alert",
  ATTACK = "attack",
  DEFEND = "defend",
  HELP = "help",
  ON_MY_WAY = "on_my_way",
}

export interface TacticalPing {
  id: number;
  type: PingType;
  playerId: number;
  x: number;
  y: number;
  expiresAtTick: number;
}

// ── Kill Feed ──

export interface KillFeedEntry {
  killerId: number;
  killerName: string;
  victimId: number;
  victimName: string;
  victimUnitType: string;
  weaponIcon?: string; // super weapon icon if applicable
  tick: number;
}

// ── Data Types ──

export interface Position {
  x: number;
  y: number;
}

export interface PlayerResources {
  plastic: number;
  electric: number;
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
  kills?: number; // kill count for veterancy
  veterancy?: VeterancyRank; // current veterancy rank
  factionId?: FactionId; // owner's faction for rendering glow color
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
  factionId?: FactionId; // selected faction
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
  players: { id: number; name: string; ready: boolean; teamId?: number; factionId?: FactionId }[];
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
  dayPhase?: DayPhase;
  dayNightProgress?: number; // 0-1 within current phase
  scars?: MapScar[];
  pings?: TacticalPing[];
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

// ── Auth & Accounts ──

export interface PlayerAccount {
  id: string;
  username: string;
  displayName: string;
  createdAt: string; // ISO 8601
  lastLoginAt: string;
}

export interface PlayerProfile {
  account: PlayerAccount;
  stats: PlayerStats;
  rank: PlayerRank;
  recentMatches: MatchRecord[];
}

export interface PlayerStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number; // 0-100
  totalKills: number;
  totalDeaths: number;
  totalBuildingsBuilt: number;
  totalBuildingsDestroyed: number;
  totalResourcesCollected: number;
  favoriteUnit: string; // most-used unit type
  playTimeMinutes: number;
}

export interface PlayerRank {
  elo: number;
  rank: number; // position on leaderboard
  tier: RankTier;
  gamesPlayed: number;
}

export enum RankTier {
  SCRAP = "scrap", // 0-799
  POLYMER = "polymer", // 800-1199
  RESIN = "resin", // 1200-1599
  COMPOSITE = "composite", // 1600-1999
  CATALYST = "catalyst", // 2000+
}

export interface MatchRecord {
  matchId: string;
  gameMode: GameMode;
  startedAt: string; // ISO 8601
  endedAt: string;
  durationSeconds: number;
  players: MatchPlayerRecord[];
  winnerId: string | null;
  winnerTeamId: number | null;
}

export interface MatchPlayerRecord {
  accountId: string;
  username: string;
  teamId: number | null;
  placement: number; // 1 = winner
  kills: number;
  deaths: number;
  buildingsBuilt: number;
  buildingsDestroyed: number;
  resourcesCollected: number;
  eloChange: number; // +/- elo change from this match
  eloBefore: number;
  eloAfter: number;
}

export interface LeaderboardEntry {
  rank: number;
  accountId: string;
  username: string;
  displayName: string;
  elo: number;
  tier: RankTier;
  wins: number;
  losses: number;
  winRate: number;
}

// ══════════════════════════════════════════════════════════════
// Scale Features (>1M Players)
// ══════════════════════════════════════════════════════════════

// ── Matchmaking Queue ──

export enum MatchmakingRegion {
  AUTO = "auto",
  NA = "na",
  EU = "eu",
  ASIA = "asia",
  SA = "sa",
  OCE = "oce",
}

export enum QueueStatus {
  IDLE = "idle",
  QUEUED = "queued",
  MATCHED = "matched",
  CANCELLED = "cancelled",
}

export interface QueueEntry {
  accountId: string;
  username: string;
  elo: number;
  gameMode: GameMode;
  region: MatchmakingRegion;
  queuedAt: number; // timestamp ms
  eloRange: number; // expands over time
}

export interface QueueUpdate {
  status: QueueStatus;
  position: number; // estimated position in queue
  estimatedWaitSeconds: number;
  playersInQueue: number;
  matchedRoomId?: string; // set when matched
}

// ── Season / Battle Pass ──

export interface Season {
  id: number;
  name: string;
  startDate: string; // ISO 8601
  endDate: string;
  isActive: boolean;
  rewardTiers: SeasonReward[];
  totalXpRequired: number;
}

export interface SeasonReward {
  tier: number;
  xpRequired: number;
  reward: RewardItem;
  isPremium: boolean; // battle pass only
}

export interface RewardItem {
  type: RewardType;
  id: string;
  name: string;
  description: string;
  rarity: ItemRarity;
  iconUrl?: string;
}

export enum RewardType {
  TITLE = "title",
  AVATAR = "avatar",
  BANNER = "banner",
  UNIT_SKIN = "unit_skin",
  BUILDING_SKIN = "building_skin",
  EMOTE = "emote",
  XP_BOOST = "xp_boost",
  LOOT_BOX = "loot_box",
}

export enum ItemRarity {
  COMMON = "common",
  UNCOMMON = "uncommon",
  RARE = "rare",
  EPIC = "epic",
  LEGENDARY = "legendary",
}

export interface PlayerSeasonProgress {
  seasonId: number;
  xp: number;
  level: number;
  hasBattlePass: boolean;
  claimedRewards: number[]; // tier indices already claimed
  dailyChallenges: Challenge[];
  weeklyChallenges: Challenge[];
}

export interface Challenge {
  id: string;
  description: string;
  type: ChallengeType;
  target: number; // e.g. "Kill 10 units" → target=10
  progress: number;
  xpReward: number;
  isCompleted: boolean;
  expiresAt: string; // ISO 8601
}

export enum ChallengeType {
  KILL_UNITS = "kill_units",
  WIN_GAMES = "win_games",
  BUILD_STRUCTURES = "build_structures",
  COLLECT_RESOURCES = "collect_resources",
  DESTROY_BUILDINGS = "destroy_buildings",
  PLAY_GAME_MODE = "play_game_mode",
  USE_SUPER_WEAPON = "use_super_weapon",
  FORM_ALLIANCE = "form_alliance",
  REACH_TIER = "reach_tier",
  TRAIN_UNITS = "train_units",
  REFINE_ELECTRIC = "refine_electric",
  SURVIVE_MINUTES = "survive_minutes",
}

// ── Achievements ──

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  rarity: ItemRarity;
  xpReward: number;
  isSecret: boolean; // hidden until unlocked
}

export interface PlayerAchievement {
  achievementId: string;
  unlockedAt: string; // ISO 8601
  progress: number; // for progressive achievements
  target: number;
  isCompleted: boolean;
}

export enum AchievementCategory {
  COMBAT = "combat",
  BUILDING = "building",
  ECONOMY = "economy",
  DIPLOMACY = "diplomacy",
  SURVIVAL = "survival",
  LEGENDARY = "legendary",
  SOCIAL = "social",
  SEASONAL = "seasonal",
}

// ── Social / Friends ──

export enum FriendStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
  BLOCKED = "blocked",
}

export enum PlayerOnlineStatus {
  OFFLINE = "offline",
  ONLINE = "online",
  IN_GAME = "in_game",
  IN_QUEUE = "in_queue",
}

export interface FriendEntry {
  accountId: string;
  username: string;
  displayName: string;
  status: FriendStatus;
  onlineStatus: PlayerOnlineStatus;
  elo: number;
  tier: RankTier;
  currentRoomId?: string; // if in_game, spectate-able
  addedAt: string; // ISO 8601
}

export interface FriendRequest {
  fromAccountId: string;
  fromUsername: string;
  toAccountId: string;
  sentAt: string;
}

export interface DirectMessage {
  id: string;
  fromAccountId: string;
  fromUsername: string;
  toAccountId: string;
  message: string;
  sentAt: string;
  isRead: boolean;
}

// ── Server Cluster / Scaling ──

export interface ServerNode {
  id: string;
  region: MatchmakingRegion;
  host: string;
  port: number;
  activeRooms: number;
  activePlayers: number;
  cpuLoad: number; // 0-100
  memoryMB: number;
  maxRooms: number;
  isHealthy: boolean;
  lastHeartbeatAt: string;
}

export interface ClusterStatus {
  totalNodes: number;
  totalRooms: number;
  totalPlayers: number;
  totalPlayersInQueue: number;
  regions: Record<string, { nodes: number; players: number; rooms: number }>;
}

// ── Notifications ──

export interface GameNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  iconUrl?: string;
  createdAt: string;
  isRead: boolean;
  actionUrl?: string; // deep link
}

export enum NotificationType {
  FRIEND_REQUEST = "friend_request",
  FRIEND_ACCEPTED = "friend_accepted",
  ACHIEVEMENT = "achievement",
  SEASON_REWARD = "season_reward",
  CHALLENGE_COMPLETED = "challenge_completed",
  RANK_UP = "rank_up",
  RANK_DOWN = "rank_down",
  SYSTEM = "system",
  MATCH_INVITE = "match_invite",
  MATCH_FOUND = "match_found",
  ELO_CHANGE = "elo_change",
  GAME_EVENT = "game_event",
}
