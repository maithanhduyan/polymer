// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Network Protocol Message Definitions
// ═══════════════════════════════════════════════════════════════

import type {
  BuildingData,
  BuildingType,
  DayPhase,
  GameEvent,
  GameMode,
  GameStateSnapshot,
  KillFeedEntry,
  MapScar,
  PingType,
  SuperWeaponType,
  TacticalPing,
  UnitData,
  AllianceData,
  VeterancyRank,
} from "./types.js";
import type { FactionId } from "./factions.js";

// ── Client → Server Messages ──

export enum ClientMessageType {
  // Lobby
  CREATE_ROOM = "create_room",
  JOIN_ROOM = "join_room",
  LEAVE_ROOM = "leave_room",
  SET_READY = "set_ready",
  START_GAME = "start_game",

  // Gameplay
  MOVE = "move",
  ATTACK = "attack",
  BUILD = "build",
  TRAIN = "train",
  UPGRADE = "upgrade",
  ALLY = "ally",
  BETRAY = "betray",
  SUPER_WEAPON = "super_weapon",
  DISTRESS_SIGNAL = "distress_signal",
  TUNNEL_MOVE = "tunnel_move",
  REFINE = "refine",
  SET_GAME_MODE = "set_game_mode",
  SPECTATE = "spectate",
  RECONNECT = "reconnect",
  CHAT = "chat",
  PING = "ping",

  // Faction
  FACTION_SELECT = "faction_select",

  // Auth
  LOGIN = "login",
  REGISTER = "register",
  LOGOUT = "logout",
  AUTH_TOKEN = "auth_token",

  // Profile / Leaderboard
  GET_PROFILE = "get_profile",
  GET_LEADERBOARD = "get_leaderboard",
  GET_MATCH_HISTORY = "get_match_history",

  // Matchmaking
  QUEUE_JOIN = "queue_join",
  QUEUE_LEAVE = "queue_leave",

  // Social / Friends
  FRIEND_ADD = "friend_add",
  FRIEND_REMOVE = "friend_remove",
  FRIEND_ACCEPT = "friend_accept",
  FRIEND_BLOCK = "friend_block",
  FRIEND_LIST = "friend_list",
  SEND_DM = "send_dm",
  GET_DMS = "get_dms",
  INVITE_TO_MATCH = "invite_to_match",

  // Season / Battle Pass
  GET_SEASON = "get_season",
  GET_SEASON_PROGRESS = "get_season_progress",
  CLAIM_REWARD = "claim_reward",
  BUY_BATTLE_PASS = "buy_battle_pass",

  // Achievements
  GET_ACHIEVEMENTS = "get_achievements",
  GET_MY_ACHIEVEMENTS = "get_my_achievements",

  // Notifications
  GET_NOTIFICATIONS = "get_notifications",
  MARK_NOTIFICATION_READ = "mark_notification_read",

  // Server Status
  GET_CLUSTER_STATUS = "get_cluster_status",
}

export type ClientMessage =
  // Lobby
  | { type: ClientMessageType.CREATE_ROOM; playerName: string; gameMode: GameMode }
  | { type: ClientMessageType.JOIN_ROOM; roomId: string; playerName: string }
  | { type: ClientMessageType.LEAVE_ROOM }
  | { type: ClientMessageType.SET_READY; ready: boolean }
  | { type: ClientMessageType.START_GAME }
  // Gameplay
  | { type: ClientMessageType.MOVE; unitIds: number[]; targetX: number; targetY: number }
  | { type: ClientMessageType.ATTACK; unitIds: number[]; targetId: number }
  | { type: ClientMessageType.BUILD; buildingType: BuildingType; x: number; y: number }
  | { type: ClientMessageType.TRAIN; buildingId: number; unitType: string }
  | { type: ClientMessageType.UPGRADE; buildingId: number; upgradeType: string }
  | { type: ClientMessageType.ALLY; targetPlayerId: number }
  | { type: ClientMessageType.BETRAY; targetPlayerId: number }
  | {
      type: ClientMessageType.SUPER_WEAPON;
      weaponType: SuperWeaponType;
      x: number;
      y: number;
    }
  | { type: ClientMessageType.DISTRESS_SIGNAL }
  | { type: ClientMessageType.TUNNEL_MOVE; unitIds: number[]; fromBunkerId: number; toBunkerId: number }
  | { type: ClientMessageType.REFINE; amount: number }
  | { type: ClientMessageType.SET_GAME_MODE; gameMode: GameMode }
  | { type: ClientMessageType.SPECTATE; roomId: string; playerName: string }
  | { type: ClientMessageType.RECONNECT; roomId: string; token: string }
  | { type: ClientMessageType.CHAT; message: string }
  | { type: ClientMessageType.PING; pingType: PingType; x: number; y: number }
  // Faction
  | { type: ClientMessageType.FACTION_SELECT; factionId: FactionId }
  // Auth
  | { type: ClientMessageType.LOGIN; username: string; password: string }
  | { type: ClientMessageType.REGISTER; username: string; password: string; displayName: string }
  | { type: ClientMessageType.LOGOUT }
  | { type: ClientMessageType.AUTH_TOKEN; token: string }
  // Profile / Leaderboard
  | { type: ClientMessageType.GET_PROFILE; accountId?: string }
  | { type: ClientMessageType.GET_LEADERBOARD; page: number; pageSize: number }
  | { type: ClientMessageType.GET_MATCH_HISTORY; accountId?: string; page: number; pageSize: number }
  // Matchmaking
  | { type: ClientMessageType.QUEUE_JOIN; gameMode: GameMode; region: import("./types.js").MatchmakingRegion }
  | { type: ClientMessageType.QUEUE_LEAVE }
  // Social
  | { type: ClientMessageType.FRIEND_ADD; targetUsername: string }
  | { type: ClientMessageType.FRIEND_REMOVE; targetAccountId: string }
  | { type: ClientMessageType.FRIEND_ACCEPT; fromAccountId: string }
  | { type: ClientMessageType.FRIEND_BLOCK; targetAccountId: string }
  | { type: ClientMessageType.FRIEND_LIST }
  | { type: ClientMessageType.SEND_DM; toAccountId: string; message: string }
  | { type: ClientMessageType.GET_DMS; withAccountId: string; page: number }
  | { type: ClientMessageType.INVITE_TO_MATCH; targetAccountId: string; roomId: string }
  // Season
  | { type: ClientMessageType.GET_SEASON }
  | { type: ClientMessageType.GET_SEASON_PROGRESS }
  | { type: ClientMessageType.CLAIM_REWARD; tier: number }
  | { type: ClientMessageType.BUY_BATTLE_PASS }
  // Achievements
  | { type: ClientMessageType.GET_ACHIEVEMENTS }
  | { type: ClientMessageType.GET_MY_ACHIEVEMENTS }
  // Notifications
  | { type: ClientMessageType.GET_NOTIFICATIONS; page: number }
  | { type: ClientMessageType.MARK_NOTIFICATION_READ; notificationId: string }
  // Cluster
  | { type: ClientMessageType.GET_CLUSTER_STATUS };

// ── Server → Client Messages ──

export enum ServerMessageType {
  // Lobby
  ROOM_CREATED = "room_created",
  ROOM_JOINED = "room_joined",
  ROOM_LEFT = "room_left",
  ROOM_UPDATE = "room_update",
  GAME_STARTING = "game_starting",
  ERROR = "error",

  // Gameplay
  GAME_STATE = "game_state",
  STATE_DELTA = "state_delta",
  UNIT_SPAWNED = "unit_spawned",
  UNIT_DIED = "unit_died",
  BUILDING_PLACED = "building_placed",
  BUILDING_DESTROYED = "building_destroyed",
  RESOURCE_UPDATE = "resource_update",
  EVENT_TRIGGERED = "event_triggered",
  PLAYER_ELIMINATED = "player_eliminated",
  GAME_OVER = "game_over",
  ALLIANCE_FORMED = "alliance_formed",
  ALLIANCE_BROKEN = "alliance_broken",
  DISTRESS_SIGNAL = "distress_signal",
  SUPER_WEAPON_FIRED = "super_weapon_fired",
  POLLUTION_UPDATE = "pollution_update",
  KOTH_UPDATE = "koth_update",
  TEAM_ASSIGNMENT = "team_assignment",
  PLAYER_RECONNECTED = "player_reconnected",
  RECONNECT_TOKEN = "reconnect_token",
  CHAT = "chat",

  // New creative features
  TACTICAL_PING = "tactical_ping",
  VETERANCY_UPDATE = "veterancy_update",
  DAY_NIGHT_UPDATE = "day_night_update",
  MAP_SCAR_CREATED = "map_scar_created",
  KILL_FEED = "kill_feed",
  COMBAT_NUMBER = "combat_number",

  // Faction
  FACTION_CONFIRMED = "faction_confirmed",
  FACTION_REJECTED = "faction_rejected",
  FACTION_LIST = "faction_list",

  // Auth
  AUTH_SUCCESS = "auth_success",
  AUTH_ERROR = "auth_error",
  LOGGED_OUT = "logged_out",

  // Profile / Leaderboard
  PROFILE = "profile",
  LEADERBOARD = "leaderboard",
  MATCH_HISTORY = "match_history",

  // Matchmaking
  QUEUE_UPDATE = "queue_update",
  QUEUE_MATCHED = "queue_matched",
  QUEUE_ERROR = "queue_error",

  // Social / Friends
  FRIEND_LIST_RESULT = "friend_list_result",
  FRIEND_REQUEST_RECEIVED = "friend_request_received",
  FRIEND_STATUS_CHANGED = "friend_status_changed",
  DM_RECEIVED = "dm_received",
  DM_HISTORY = "dm_history",
  MATCH_INVITE_RECEIVED = "match_invite_received",

  // Season / Battle Pass
  SEASON_INFO = "season_info",
  SEASON_PROGRESS = "season_progress",
  SEASON_REWARD_CLAIMED = "season_reward_claimed",
  SEASON_XP_GAINED = "season_xp_gained",

  // Achievements
  ACHIEVEMENTS_LIST = "achievements_list",
  PLAYER_ACHIEVEMENTS = "player_achievements",
  ACHIEVEMENT_UNLOCKED = "achievement_unlocked",

  // Notifications
  NOTIFICATIONS = "notifications",
  NOTIFICATION_NEW = "notification_new",

  // Cluster
  CLUSTER_STATUS = "cluster_status",
}

export type StateChange =
  | { entity: "unit"; id: number; changes: Partial<UnitData> }
  | { entity: "building"; id: number; changes: Partial<BuildingData> };

export type ServerMessage =
  // Lobby
  | { type: ServerMessageType.ROOM_CREATED; roomId: string }
  | { type: ServerMessageType.ROOM_JOINED; roomId: string; playerId: number }
  | { type: ServerMessageType.ROOM_LEFT }
  | {
      type: ServerMessageType.ROOM_UPDATE;
      players: { id: number; name: string; ready: boolean; teamId?: number; factionId?: import("./factions.js").FactionId }[];
    }
  | { type: ServerMessageType.GAME_STARTING; state: GameStateSnapshot }
  | { type: ServerMessageType.ERROR; message: string }
  // Gameplay
  | { type: ServerMessageType.GAME_STATE; state: GameStateSnapshot }
  | { type: ServerMessageType.STATE_DELTA; tick: number; changes: StateChange[] }
  | { type: ServerMessageType.UNIT_SPAWNED; unit: UnitData }
  | { type: ServerMessageType.UNIT_DIED; unitId: number }
  | { type: ServerMessageType.BUILDING_PLACED; building: BuildingData }
  | { type: ServerMessageType.BUILDING_DESTROYED; buildingId: number }
  | {
      type: ServerMessageType.RESOURCE_UPDATE;
      playerId: number;
      plastic: number;
      electric: number;
    }
  | { type: ServerMessageType.EVENT_TRIGGERED; event: GameEvent }
  | { type: ServerMessageType.PLAYER_ELIMINATED; playerId: number }
  | { type: ServerMessageType.GAME_OVER; winnerId: number }
  | { type: ServerMessageType.ALLIANCE_FORMED; alliance: AllianceData }
  | { type: ServerMessageType.ALLIANCE_BROKEN; player1Id: number; player2Id: number; reason: string }
  | { type: ServerMessageType.DISTRESS_SIGNAL; playerId: number; x: number; y: number }
  | { type: ServerMessageType.SUPER_WEAPON_FIRED; weaponType: SuperWeaponType; playerId: number; x: number; y: number }
  | { type: ServerMessageType.POLLUTION_UPDATE; playerId: number; pollution: number }
  | { type: ServerMessageType.KOTH_UPDATE; holdTimes: Record<number, number>; controllerId: number | null }
  | { type: ServerMessageType.TEAM_ASSIGNMENT; teams: import("./types.js").TeamAssignment[] }
  | { type: ServerMessageType.PLAYER_RECONNECTED; playerId: number; playerName: string }
  | { type: ServerMessageType.RECONNECT_TOKEN; token: string }
  | { type: ServerMessageType.CHAT; playerId: number; playerName: string; message: string }
  // Creative features
  | { type: ServerMessageType.TACTICAL_PING; ping: TacticalPing }
  | { type: ServerMessageType.VETERANCY_UPDATE; unitId: number; rank: VeterancyRank; kills: number }
  | { type: ServerMessageType.DAY_NIGHT_UPDATE; phase: DayPhase; progress: number; tick: number }
  | { type: ServerMessageType.MAP_SCAR_CREATED; scar: MapScar }
  | { type: ServerMessageType.KILL_FEED; entry: KillFeedEntry }
  | { type: ServerMessageType.COMBAT_NUMBER; targetId: number; x: number; y: number; damage: number; isCrit: boolean }
  // Faction
  | { type: ServerMessageType.FACTION_CONFIRMED; playerId: number; factionId: FactionId }
  | { type: ServerMessageType.FACTION_REJECTED; reason: string }
  | { type: ServerMessageType.FACTION_LIST; factions: { id: FactionId; name: string; taken: boolean }[] }
  // Auth
  | { type: ServerMessageType.AUTH_SUCCESS; token: string; account: import("./types.js").PlayerAccount }
  | { type: ServerMessageType.AUTH_ERROR; message: string }
  | { type: ServerMessageType.LOGGED_OUT }
  // Profile / Leaderboard
  | { type: ServerMessageType.PROFILE; profile: import("./types.js").PlayerProfile }
  | { type: ServerMessageType.LEADERBOARD; entries: import("./types.js").LeaderboardEntry[]; total: number; page: number }
  | { type: ServerMessageType.MATCH_HISTORY; matches: import("./types.js").MatchRecord[]; total: number; page: number }
  // Matchmaking
  | { type: ServerMessageType.QUEUE_UPDATE; update: import("./types.js").QueueUpdate }
  | { type: ServerMessageType.QUEUE_MATCHED; roomId: string; region: import("./types.js").MatchmakingRegion; serverHost: string }
  | { type: ServerMessageType.QUEUE_ERROR; message: string }
  // Social
  | { type: ServerMessageType.FRIEND_LIST_RESULT; friends: import("./types.js").FriendEntry[]; pendingRequests: import("./types.js").FriendRequest[] }
  | { type: ServerMessageType.FRIEND_REQUEST_RECEIVED; from: import("./types.js").FriendRequest }
  | { type: ServerMessageType.FRIEND_STATUS_CHANGED; accountId: string; onlineStatus: import("./types.js").PlayerOnlineStatus }
  | { type: ServerMessageType.DM_RECEIVED; message: import("./types.js").DirectMessage }
  | { type: ServerMessageType.DM_HISTORY; messages: import("./types.js").DirectMessage[]; total: number }
  | { type: ServerMessageType.MATCH_INVITE_RECEIVED; fromUsername: string; roomId: string }
  // Season
  | { type: ServerMessageType.SEASON_INFO; season: import("./types.js").Season }
  | { type: ServerMessageType.SEASON_PROGRESS; progress: import("./types.js").PlayerSeasonProgress }
  | { type: ServerMessageType.SEASON_REWARD_CLAIMED; tier: number; reward: import("./types.js").RewardItem }
  | { type: ServerMessageType.SEASON_XP_GAINED; amount: number; totalXp: number; newLevel: number; source: string }
  // Achievements
  | { type: ServerMessageType.ACHIEVEMENTS_LIST; achievements: import("./types.js").Achievement[] }
  | { type: ServerMessageType.PLAYER_ACHIEVEMENTS; achievements: import("./types.js").PlayerAchievement[] }
  | { type: ServerMessageType.ACHIEVEMENT_UNLOCKED; achievement: import("./types.js").Achievement; unlockedAt: string }
  // Notifications
  | { type: ServerMessageType.NOTIFICATIONS; notifications: import("./types.js").GameNotification[]; total: number; unreadCount: number }
  | { type: ServerMessageType.NOTIFICATION_NEW; notification: import("./types.js").GameNotification }
  // Cluster
  | { type: ServerMessageType.CLUSTER_STATUS; status: import("./types.js").ClusterStatus };
