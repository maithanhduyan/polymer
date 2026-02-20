// ═══════════════════════════════════════════════════════════════
// Polymer Wars — State Receiver (apply server state to client)
// ═══════════════════════════════════════════════════════════════

import {
  ServerMessageType,
  type AllianceData,
  type GameEvent,
  type GameStateSnapshot,
  type ServerMessage,
  type StateChange,
  type SuperWeaponType,
  type UnitData,
  type BuildingData,
  type PlayerData,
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

  // Callbacks
  onGameStart?: (state: GameStateSnapshot) => void;
  onUnitSpawned?: (unit: UnitData) => void;
  onUnitDied?: (unitId: number) => void;
  onBuildingPlaced?: (building: BuildingData) => void;
  onBuildingDestroyed?: (buildingId: number) => void;
  onStateDelta?: (changes: StateChange[]) => void;
  onGameOver?: (winnerId: number) => void;
  onRoomUpdate?: (players: { id: number; name: string; ready: boolean }[]) => void;
  onError?: (message: string) => void;
  onAllianceFormed?: (alliance: AllianceData) => void;
  onAllianceBroken?: (player1Id: number, player2Id: number, reason: string) => void;
  onDistressSignal?: (playerId: number, x: number, y: number) => void;
  onEventTriggered?: (event: GameEvent) => void;
  onSuperWeaponFired?: (weaponType: SuperWeaponType, playerId: number, x: number, y: number) => void;
  onPollutionUpdate?: (pollution: number) => void;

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

      case ServerMessageType.ERROR:
        console.error("[Server Error]", msg.message);
        this.onError?.(msg.message);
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

    const me = state.players.find((p) => p.id === this.playerId);
    if (me) {
      this.softPlastic = me.resources.softPlastic;
      this.hardPlastic = me.resources.hardPlastic;
    }
  }
}
