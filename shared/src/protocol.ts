// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Network Protocol Message Definitions
// ═══════════════════════════════════════════════════════════════

import type {
  BuildingData,
  BuildingType,
  GameEvent,
  GameMode,
  GameStateSnapshot,
  SuperWeaponType,
  UnitData,
  AllianceData,
} from "./types.js";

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
  SET_GAME_MODE = "set_game_mode",
  SPECTATE = "spectate",
  RECONNECT = "reconnect",
  CHAT = "chat",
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
  | { type: ClientMessageType.SET_GAME_MODE; gameMode: GameMode }
  | { type: ClientMessageType.SPECTATE; roomId: string; playerName: string }
  | { type: ClientMessageType.RECONNECT; roomId: string; token: string }
  | { type: ClientMessageType.CHAT; message: string };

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
      players: { id: number; name: string; ready: boolean; teamId?: number }[];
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
      soft: number;
      hard: number;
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
  | { type: ServerMessageType.CHAT; playerId: number; playerName: string; message: string };
