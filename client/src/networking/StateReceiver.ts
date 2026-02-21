// ═══════════════════════════════════════════════════════════════
// Polymer Wars — State Receiver (apply server state to client)
// ═══════════════════════════════════════════════════════════════

import {
  ServerMessageType,
  type AllianceData,
  type DayPhase,
  type FactionId,
  type GameEvent,
  type GameStateSnapshot,
  type KillFeedEntry,
  type KothState,
  type LeaderboardEntry,
  type MapScar,
  type MatchRecord,
  type PlayerAccount,
  type PlayerProfile,
  type ServerMessage,
  type StateChange,
  type SuperWeaponType,
  type TacticalPing,
  type TeamAssignment,
  type UnitData,
  type BuildingData,
  type PlayerData,
  VeterancyRank,
} from "@polymer/shared";
import type { Socket } from "./Socket.js";

export class StateReceiver {
  playerId = 0;
  roomId = "";
  units = new Map<number, UnitData>();
  buildings = new Map<number, BuildingData>();
  players: PlayerData[] = [];
  softPlastic = 0;
  hardPlastic = 0;
  mapSeed = 0;
  isGameStarted = false;
  isGameOver = false;
  winnerId = 0;
  pollution = 0;
  alliance: AllianceData | null = null;
  reconnectToken = "";
  teams: TeamAssignment[] = [];
  kothState: KothState | null = null;

  // Callbacks
  onGameStart?: (state: GameStateSnapshot) => void;
  onUnitSpawned?: (unit: UnitData) => void;
  onUnitDied?: (unitId: number) => void;
  onBuildingPlaced?: (building: BuildingData) => void;
  onBuildingDestroyed?: (buildingId: number) => void;
  onStateDelta?: (changes: StateChange[]) => void;
  onGameOver?: (winnerId: number) => void;
  onRoomUpdate?: (players: { id: number; name: string; ready: boolean; teamId?: number; factionId?: FactionId }[]) => void;
  onError?: (message: string) => void;
  onAllianceFormed?: (alliance: AllianceData) => void;
  onAllianceBroken?: (player1Id: number, player2Id: number, reason: string) => void;
  onDistressSignal?: (playerId: number, x: number, y: number) => void;
  onEventTriggered?: (event: GameEvent) => void;
  onSuperWeaponFired?: (weaponType: SuperWeaponType, playerId: number, x: number, y: number) => void;
  onPollutionUpdate?: (pollution: number) => void;
  onKothUpdate?: (holdTimes: Record<number, number>, controllerId: number | null) => void;
  onTeamAssignment?: (teams: TeamAssignment[]) => void;
  onPlayerReconnected?: (playerId: number) => void;
  onChat?: (playerId: number, playerName: string, message: string) => void;

  // Creative feature callbacks
  onTacticalPing?: (ping: TacticalPing) => void;
  onVeterancyUpdate?: (unitId: number, rank: VeterancyRank, kills: number) => void;
  onDayNightUpdate?: (phase: DayPhase, progress: number) => void;
  onMapScarCreated?: (scar: MapScar) => void;
  onKillFeed?: (entry: KillFeedEntry) => void;
  onCombatNumber?: (targetId: number, x: number, y: number, damage: number, isCrit: boolean) => void;

  // Creative feature state
  dayPhase: DayPhase | null = null;
  dayNightProgress = 0;
  scars: MapScar[] = [];
  activePings: TacticalPing[] = [];
  killFeed: KillFeedEntry[] = [];

  // Faction callbacks
  onFactionConfirmed?: (playerId: number, factionId: FactionId) => void;
  onFactionRejected?: (reason: string) => void;
  onFactionList?: (factions: { id: FactionId; name: string; taken: boolean }[]) => void;

  // Faction state
  myFactionId: FactionId | null = null;
  factionList: { id: FactionId; name: string; taken: boolean }[] = [];

  // Auth callbacks
  onAuthSuccess?: (token: string, account: PlayerAccount) => void;
  onAuthError?: (message: string) => void;
  onLoggedOut?: () => void;
  onProfile?: (profile: PlayerProfile) => void;
  onLeaderboard?: (entries: LeaderboardEntry[], total: number, page: number) => void;
  onMatchHistory?: (matches: MatchRecord[], total: number, page: number) => void;

  // Auth state
  authToken: string | null = null;
  currentAccount: PlayerAccount | null = null;
  isAuthenticated = false;

  constructor(socket: Socket) {
    socket.onMessage((msg) => this.handleMessage(msg));
  }

  private handleMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case ServerMessageType.ROOM_JOINED:
        this.playerId = msg.playerId;
        this.roomId = msg.roomId;
        break;

      case ServerMessageType.ROOM_UPDATE:
        this.onRoomUpdate?.(msg.players);
        break;

      case ServerMessageType.GAME_STARTING:
        this.isGameStarted = true;
        this.applySnapshot(msg.state);
        this.onGameStart?.(msg.state);
        break;

      case ServerMessageType.STATE_DELTA:
        for (const change of msg.changes) {
          if (change.entity === "unit") {
            const unit = this.units.get(change.id);
            if (unit) Object.assign(unit, change.changes);
          } else if (change.entity === "building") {
            const building = this.buildings.get(change.id);
            if (building) Object.assign(building, change.changes);
          }
        }
        this.onStateDelta?.(msg.changes);
        break;

      case ServerMessageType.UNIT_SPAWNED:
        this.units.set(msg.unit.id, msg.unit);
        this.onUnitSpawned?.(msg.unit);
        break;

      case ServerMessageType.UNIT_DIED:
        this.units.delete(msg.unitId);
        this.onUnitDied?.(msg.unitId);
        break;

      case ServerMessageType.BUILDING_PLACED:
        this.buildings.set(msg.building.id, msg.building);
        this.onBuildingPlaced?.(msg.building);
        break;

      case ServerMessageType.BUILDING_DESTROYED:
        this.buildings.delete(msg.buildingId);
        this.onBuildingDestroyed?.(msg.buildingId);
        break;

      case ServerMessageType.RESOURCE_UPDATE:
        if (msg.playerId === this.playerId) {
          this.softPlastic = msg.soft;
          this.hardPlastic = msg.hard;
        }
        break;

      case ServerMessageType.PLAYER_ELIMINATED:
        break;

      case ServerMessageType.ALLIANCE_FORMED:
        this.alliance = msg.alliance;
        this.onAllianceFormed?.(msg.alliance);
        break;

      case ServerMessageType.ALLIANCE_BROKEN:
        this.alliance = null;
        this.onAllianceBroken?.(msg.player1Id, msg.player2Id, msg.reason);
        break;

      case ServerMessageType.DISTRESS_SIGNAL:
        this.onDistressSignal?.(msg.playerId, msg.x, msg.y);
        break;

      case ServerMessageType.EVENT_TRIGGERED:
        this.onEventTriggered?.(msg.event);
        break;

      case ServerMessageType.SUPER_WEAPON_FIRED:
        this.onSuperWeaponFired?.(msg.weaponType, msg.playerId, msg.x, msg.y);
        break;

      case ServerMessageType.POLLUTION_UPDATE:
        if (msg.playerId === this.playerId) {
          this.pollution = msg.pollution;
          this.onPollutionUpdate?.(msg.pollution);
        }
        break;

      case ServerMessageType.GAME_OVER:
        this.isGameOver = true;
        this.winnerId = msg.winnerId;
        this.onGameOver?.(msg.winnerId);
        break;

      case ServerMessageType.KOTH_UPDATE:
        if (this.kothState) {
          this.kothState.holdTimes = msg.holdTimes;
          this.kothState.controllerId = msg.controllerId;
        }
        this.onKothUpdate?.(msg.holdTimes, msg.controllerId);
        break;

      case ServerMessageType.TEAM_ASSIGNMENT:
        this.teams = msg.teams;
        this.onTeamAssignment?.(msg.teams);
        break;

      case ServerMessageType.PLAYER_RECONNECTED:
        this.onPlayerReconnected?.(msg.playerId);
        break;

      case ServerMessageType.RECONNECT_TOKEN:
        this.reconnectToken = msg.token;
        break;

      case ServerMessageType.CHAT:
        this.onChat?.(msg.playerId, msg.playerName, msg.message);
        break;

      // ── Creative Features ──
      case ServerMessageType.TACTICAL_PING:
        this.activePings.push(msg.ping);
        this.onTacticalPing?.(msg.ping);
        break;

      case ServerMessageType.VETERANCY_UPDATE: {
        const unit = this.units.get(msg.unitId);
        if (unit) {
          unit.veterancy = msg.rank;
          unit.kills = msg.kills;
        }
        this.onVeterancyUpdate?.(msg.unitId, msg.rank, msg.kills);
        break;
      }

      case ServerMessageType.DAY_NIGHT_UPDATE:
        this.dayPhase = msg.phase as DayPhase;
        this.dayNightProgress = msg.progress;
        this.onDayNightUpdate?.(msg.phase as DayPhase, msg.progress);
        break;

      case ServerMessageType.MAP_SCAR_CREATED:
        this.scars.push(msg.scar);
        this.onMapScarCreated?.(msg.scar);
        break;

      case ServerMessageType.KILL_FEED:
        this.killFeed.push(msg.entry);
        // Keep feed trimmed to max display size
        if (this.killFeed.length > 10) this.killFeed.shift();
        this.onKillFeed?.(msg.entry);
        break;

      case ServerMessageType.COMBAT_NUMBER:
        this.onCombatNumber?.(msg.targetId, msg.x, msg.y, msg.damage, msg.isCrit);
        break;

      // ── Faction ──
      case ServerMessageType.FACTION_CONFIRMED:
        if (msg.playerId === this.playerId) {
          this.myFactionId = msg.factionId;
        }
        this.onFactionConfirmed?.(msg.playerId, msg.factionId);
        break;

      case ServerMessageType.FACTION_REJECTED:
        this.onFactionRejected?.(msg.reason);
        break;

      case ServerMessageType.FACTION_LIST:
        this.factionList = msg.factions;
        this.onFactionList?.(msg.factions);
        break;

      case ServerMessageType.ERROR:
        console.error("[Server Error]", msg.message);
        this.onError?.(msg.message);
        break;

      // ── Auth ──
      case ServerMessageType.AUTH_SUCCESS:
        this.authToken = msg.token;
        this.currentAccount = msg.account;
        this.isAuthenticated = true;
        // Persist token
        try { localStorage.setItem("polymer_auth_token", msg.token); } catch { /* noop */ }
        this.onAuthSuccess?.(msg.token, msg.account);
        break;

      case ServerMessageType.AUTH_ERROR:
        this.onAuthError?.(msg.message);
        break;

      case ServerMessageType.LOGGED_OUT:
        this.authToken = null;
        this.currentAccount = null;
        this.isAuthenticated = false;
        try { localStorage.removeItem("polymer_auth_token"); } catch { /* noop */ }
        this.onLoggedOut?.();
        break;

      case ServerMessageType.PROFILE:
        this.onProfile?.(msg.profile);
        break;

      case ServerMessageType.LEADERBOARD:
        this.onLeaderboard?.(msg.entries, msg.total, msg.page);
        break;

      case ServerMessageType.MATCH_HISTORY:
        this.onMatchHistory?.(msg.matches, msg.total, msg.page);
        break;
    }
  }

  private applySnapshot(state: GameStateSnapshot): void {
    this.players = state.players;
    this.mapSeed = state.mapSeed;
    this.units.clear();
    for (const u of state.units) this.units.set(u.id, u);
    this.buildings.clear();
    for (const b of state.buildings) this.buildings.set(b.id, b);

    if (state.teams) this.teams = state.teams;
    if (state.kothState) this.kothState = state.kothState;

    const me = state.players.find((p) => p.id === this.playerId);
    if (me) {
      this.softPlastic = me.resources.softPlastic;
      this.hardPlastic = me.resources.hardPlastic;
    }
  }
}
