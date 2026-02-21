// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Room (single game instance)
// ═══════════════════════════════════════════════════════════════

import {
  BALANCE,
  BuildingType,
  ClientMessageType,
  GameMode,
  ServerMessageType,
  UnitType,
  type ClientMessage,
  type ServerMessage,
  type TeamAssignment,
  type KothState,
  type PingType,
  getAllFactionIds,
  getFaction,
  getFactionGlowColor,
} from "@polymer/shared";
import type { ServerWebSocket } from "bun";
import { GameLoop } from "../game/GameLoop.js";
import { GameMap } from "../game/Map.js";
import { GameState, type ServerUnit } from "../game/GameState.js";
import { FogOfWar } from "../game/FogOfWar.js";
import { Player } from "./Player.js";
import { tickMovementSystem } from "../systems/MovementSystem.js";
import { tickCombatSystem } from "../systems/CombatSystem.js";
import { tickResourceSystem } from "../systems/ResourceSystem.js";
import { tickBuildingSystem, placeBuilding } from "../systems/BuildingSystem.js";
import { tickTrainingSystem, queueTraining } from "../systems/TrainingSystem.js";
import { sendMessage, broadcastMessage } from "../networking/StateSyncer.js";
import { tickCollectionSystem } from "../systems/CollectionSystem.js";
import { DiplomacySystem } from "../systems/DiplomacySystem.js";
import { EventSystem } from "../systems/EventSystem.js";
import { PollutionSystem } from "../systems/PollutionSystem.js";
import { SuperWeaponSystem } from "../systems/SuperWeaponSystem.js";
import { createDayNightState, tickDayNightSystem, type DayNightState } from "../systems/DayNightSystem.js";
import { tickVeterancyRegen } from "../systems/VeterancySystem.js";
import { createPingSystemState, tryCreatePing, tickPingSystem, type PingSystemState } from "../systems/PingSystem.js";
import { createScarSystemState, createBuildingRubble, createWreckage, tickScarSystem, type ScarSystemState } from "../systems/MapScarSystem.js";
import { ReplayRecorder, type ReplayPlayerInfo } from "../game/ReplayRecorder.js";
import type { SocketData } from "../networking/MessageHandler.js";
import { distance } from "@polymer/shared";
import { SpatialHash } from "../utils/SpatialHash.js";
import { recordMatchResult, type MatchEndPlayerData } from "../auth/MatchHistory.js";

const PLAYER_COLORS = [0xff0000, 0x0000ff, 0x00ff00, 0xffff00, 0xff00ff, 0x00ffff, 0xff8800, 0x8800ff];

export class Room {
  readonly id: string;
  gameMode: GameMode;
  readonly maxPlayers: number;
  hostId: number;
  players = new Map<number, Player>();
  spectators = new Map<number, Player>();
  private nextPlayerId = 1;
  private gameState: GameState | null = null;
  private gameLoop: GameLoop | null = null;
  private gameMap: GameMap | null = null;
  private fogOfWar: FogOfWar | null = null;
  private diplomacy: DiplomacySystem | null = null;
  private eventSystem: EventSystem | null = null;
  private pollutionSystem: PollutionSystem | null = null;
  private superWeaponSystem: SuperWeaponSystem | null = null;
  private dayNightState: DayNightState | null = null;
  private pingState: PingSystemState | null = null;
  private scarState: ScarSystemState | null = null;
  private replayRecorder: ReplayRecorder | null = null;
  private _isStarted = false;
  private teams: TeamAssignment[] = [];
  private kothState: KothState | null = null;
  /** Map reconnect token → player to allow reconnect */
  private reconnectTokens = new Map<string, Player>();
  /** Track match start time for match history */
  private matchStartedAt: Date | null = null;
  /** Account IDs mapped from in-game player IDs */
  playerAccountMap = new Map<number, { accountId: string | null; username: string }>();

  constructor(id: string, gameMode: GameMode) {
    this.id = id;
    this.gameMode = gameMode;
    this.maxPlayers = BALANCE.MAX_PLAYERS;
    this.hostId = 0;
  }

  get playerCount(): number {
    return this.players.size;
  }

  get isStarted(): boolean {
    return this._isStarted;
  }

  get currentTick(): number {
    return this.gameState?.tick ?? 0;
  }

  addPlayer(name: string, ws: ServerWebSocket<SocketData>): Player | null {
    if (this.players.size >= this.maxPlayers || this.isStarted) return null;

    const id = this.nextPlayerId++;
    const color = PLAYER_COLORS[(id - 1) % PLAYER_COLORS.length];
    const player = new Player(id, name, color, ws);
    this.players.set(id, player);

    if (this.players.size === 1) this.hostId = id;

    // Update socket data
    ws.data.playerId = id;
    ws.data.roomId = this.id;

    // Generate reconnect token
    this.reconnectTokens.set(player.reconnectToken, player);

    // Notify others
    this.broadcastRoomUpdate();

    // Send faction list to the new player (and refresh for all)
    this.broadcastFactionList();

    return player;
  }

  /** Add a spectator (can join even after game starts) */
  addSpectator(name: string, ws: ServerWebSocket<SocketData>): Player | null {
    const id = this.nextPlayerId++;
    const color = 0x888888;
    const player = new Player(id, name, color, ws);
    player.isSpectator = true;
    this.spectators.set(id, player);

    ws.data.playerId = id;
    ws.data.roomId = this.id;

    // If game is started, send them the current state
    if (this.isStarted && this.gameState) {
      const snapshot = this.gameState.toSnapshot();
      snapshot.players = Array.from(this.players.values()).map((p) => p.toData());
      sendMessage(ws, { type: ServerMessageType.GAME_STARTING, state: snapshot });
    }

    return player;
  }

  /** Attempt reconnect with token */
  reconnectPlayer(token: string, ws: ServerWebSocket<SocketData>): Player | null {
    const player = this.reconnectTokens.get(token);
    if (!player || !player.isDisconnected) return null;

    player.ws = ws;
    player.isDisconnected = false;
    player.disconnectedAtTick = 0;
    ws.data.playerId = player.id;
    ws.data.roomId = this.id;

    // Send current game state
    if (this.isStarted && this.gameState) {
      const snapshot = this.gameState.toSnapshot();
      snapshot.players = Array.from(this.players.values()).map((p) => p.toData());
      if (this.teams.length > 0) snapshot.teams = this.teams;
      if (this.kothState) snapshot.kothState = this.kothState;
      sendMessage(ws, { type: ServerMessageType.GAME_STARTING, state: snapshot });
    }

    this.broadcastAll({
      type: ServerMessageType.PLAYER_RECONNECTED,
      playerId: player.id,
      playerName: player.name,
    });

    console.log(`[Room ${this.id}] Player ${player.name} reconnected`);
    return player;
  }

  removePlayer(playerId: number): void {
    // Check if it's a spectator
    if (this.spectators.has(playerId)) {
      this.spectators.delete(playerId);
      return;
    }

    const player = this.players.get(playerId);
    if (!player) return;

    if (this.isStarted) {
      // Mark as disconnected — give them a reconnect window
      player.isDisconnected = true;
      player.disconnectedAtTick = this.gameState?.tick ?? 0;
      player.ws = null;
      // Don't eliminate yet — checkReconnectTimeout will handle it
    } else {
      this.players.delete(playerId);
      this.reconnectTokens.delete(player.reconnectToken);

      // New host
      if (this.hostId === playerId && this.players.size > 0) {
        this.hostId = this.players.keys().next().value!;
      }
      this.broadcastRoomUpdate();
    }
  }

  startGame(): boolean {
    if (this.isStarted || this.players.size < 1) return false;

    // Check all ready (or just host starts)
    this._isStarted = true;
    this.matchStartedAt = new Date();
    const mapSeed = Date.now();

    this.gameMap = new GameMap(BALANCE.MAP_SIZE, BALANCE.MAP_SIZE, mapSeed);
    this.gameState = new GameState(mapSeed);
    this.gameState.gameMode = this.gameMode;
    this.fogOfWar = new FogOfWar(BALANCE.MAP_SIZE);
    this.diplomacy = new DiplomacySystem();
    this.eventSystem = new EventSystem(0);
    this.pollutionSystem = new PollutionSystem();
    this.superWeaponSystem = new SuperWeaponSystem();
    this.dayNightState = createDayNightState();
    this.pingState = createPingSystemState();
    this.scarState = createScarSystemState();

    // Assign teams based on game mode
    this.assignTeams();

    // Initialize KOTH state
    if (this.gameMode === GameMode.KING_OF_THE_HILL) {
      const cx = Math.floor(BALANCE.MAP_SIZE / 2);
      const cy = Math.floor(BALANCE.MAP_SIZE / 2);
      this.kothState = {
        controlPointX: cx,
        controlPointY: cy,
        controlPointRadius: 5,
        holdTimes: {},
        controllerId: null,
        targetSeconds: BALANCE.KING_OF_HILL_TARGET,
      };
    }

    // Place HQs and starting units
    const spawns = this.gameMap.getSpawnPositions();
    let i = 0;
    for (const player of this.players.values()) {
      const spawn = spawns[i % spawns.length];
      this.gameState.placeStartingHQ(player, spawn.x, spawn.y);
      // Spawn 3 starting scavengers
      for (let s = 0; s < 3; s++) {
        this.gameState.spawnStartingUnit(player, spawn.x + 1 + s, spawn.y + 2);
      }
      this.fogOfWar.addPlayer(player.id);
      i++;
    }

    // Send initial state
    const snapshot = this.gameState.toSnapshot();
    snapshot.players = Array.from(this.players.values()).map((p) => p.toData());
    if (this.teams.length > 0) snapshot.teams = this.teams;
    if (this.kothState) snapshot.kothState = this.kothState;

    this.broadcastAll({
      type: ServerMessageType.GAME_STARTING,
      state: snapshot,
    });

    // Send reconnect tokens to each player
    for (const player of this.players.values()) {
      if (player.ws) {
        sendMessage(player.ws, {
          type: ServerMessageType.RECONNECT_TOKEN,
          token: player.reconnectToken,
        });
      }
    }

    // Start game loop
    this.gameLoop = new GameLoop(this.gameState, this.players, (state, players) => {
      this.onTick(state, players);
    });
    this.gameLoop.start();

    // Start replay recorder
    const replayPlayers: ReplayPlayerInfo[] = Array.from(this.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      factionId: p.factionId,
      teamId: p.teamId,
      accountId: this.playerAccountMap.get(p.id)?.accountId ?? null,
    }));
    this.replayRecorder = new ReplayRecorder(
      this.id,
      this.gameMode,
      mapSeed,
      BALANCE.TICK_RATE,
      replayPlayers,
    );
    this.replayRecorder.start();

    console.log(`[Room ${this.id}] Game started with ${this.players.size} players (${this.gameMode})`);
    return true;
  }

  /** Assign teams based on game mode */
  private assignTeams(): void {
    const playerList = Array.from(this.players.values());
    const TEAM_COLORS = [0xff4444, 0x4444ff, 0x44ff44, 0xffff44];
    const TEAM_NAMES = ["Red Team", "Blue Team", "Green Team", "Yellow Team"];

    switch (this.gameMode) {
      case GameMode.TEAM_4V4: {
        // 2 teams of up to 4
        for (let i = 0; i < playerList.length; i++) {
          playerList[i].teamId = i < Math.ceil(playerList.length / 2) ? 1 : 2;
        }
        this.teams = [
          { teamId: 1, playerIds: playerList.filter(p => p.teamId === 1).map(p => p.id), teamName: TEAM_NAMES[0], teamColor: TEAM_COLORS[0] },
          { teamId: 2, playerIds: playerList.filter(p => p.teamId === 2).map(p => p.id), teamName: TEAM_NAMES[1], teamColor: TEAM_COLORS[1] },
        ];
        break;
      }
      case GameMode.TEAM_2V2V2V2: {
        // 4 teams of up to 2
        for (let i = 0; i < playerList.length; i++) {
          playerList[i].teamId = (i % 4) + 1;
        }
        this.teams = [];
        for (let t = 1; t <= 4; t++) {
          const members = playerList.filter(p => p.teamId === t);
          if (members.length > 0) {
            this.teams.push({
              teamId: t,
              playerIds: members.map(p => p.id),
              teamName: TEAM_NAMES[t - 1],
              teamColor: TEAM_COLORS[t - 1],
            });
          }
        }
        break;
      }
      default:
        // FFA and KOTH: no teams (or each player is their own "team")
        break;
    }
  }

  handleMessage(playerId: number, msg: ClientMessage): void {
    const player = this.players.get(playerId) ?? this.spectators.get(playerId);
    if (!player) return;

    // Spectators can only chat
    if (player.isSpectator) {
      if (msg.type === ClientMessageType.CHAT) {
        this.broadcastAll({
          type: ServerMessageType.CHAT,
          playerId: player.id,
          playerName: player.name,
          message: msg.message.slice(0, 200), // limit length
        });
      }
      return;
    }

    if (player.isEliminated) return;

    // Record command for replay
    if (this.replayRecorder?.recording && this.gameState) {
      this.replayRecorder.recordCommand(this.gameState.tick, playerId, msg);
    }

    // Validate coordinates to prevent NaN/Infinity/out-of-bounds
    const mapSize = BALANCE.MAP_SIZE;
    const validCoord = (v: unknown): v is number =>
      typeof v === "number" && Number.isFinite(v) && v >= 0 && v < mapSize;

    switch (msg.type) {
      case ClientMessageType.SET_READY:
        player.isReady = msg.ready;
        this.broadcastRoomUpdate();
        break;

      case ClientMessageType.START_GAME:
        if (playerId === this.hostId) {
          this.startGame();
        }
        break;

      case ClientMessageType.FACTION_SELECT:
        if (!this.isStarted) {
          const factionId = msg.factionId;
          // Validate faction exists
          const allFactions = getAllFactionIds();
          if (!allFactions.includes(factionId)) {
            if (player.ws) sendMessage(player.ws, {
              type: ServerMessageType.FACTION_REJECTED,
              reason: "Invalid faction",
            });
            break;
          }
          // Check if faction is already taken by another player in this room
          const isTaken = Array.from(this.players.values()).some(
            (p) => p.id !== playerId && p.factionId === factionId,
          );
          if (isTaken) {
            if (player.ws) sendMessage(player.ws, {
              type: ServerMessageType.FACTION_REJECTED,
              reason: "Faction already taken",
            });
            break;
          }
          player.selectFaction(factionId);
          // Use faction glow color as player color
          const glowColor = getFactionGlowColor(factionId);
          if (glowColor) {
            // Convert hex string "#00F5FF" to number 0x00F5FF
            (player as any).color = parseInt(glowColor.replace("#", ""), 16);
          }
          this.broadcastAll({
            type: ServerMessageType.FACTION_CONFIRMED,
            playerId: player.id,
            factionId,
          });
          // Send updated faction list to all players
          this.broadcastFactionList();
          this.broadcastRoomUpdate();
        }
        break;

      case ClientMessageType.SET_GAME_MODE:
        if (playerId === this.hostId && !this.isStarted) {
          this.gameMode = msg.gameMode;
          this.broadcastRoomUpdate();
        }
        break;

      case ClientMessageType.CHAT:
        this.broadcastAll({
          type: ServerMessageType.CHAT,
          playerId: player.id,
          playerName: player.name,
          message: msg.message.slice(0, 200),
        });
        break;

      case ClientMessageType.PING:
        if (this.gameState && this.pingState && validCoord(msg.x) && validCoord(msg.y)) {
          const ping = tryCreatePing(
            this.pingState,
            playerId,
            msg.pingType as PingType,
            msg.x,
            msg.y,
            this.gameState.tick,
          );
          if (ping) {
            this.broadcastAll({
              type: ServerMessageType.TACTICAL_PING,
              ping,
            });
          }
        }
        break;

      case ClientMessageType.MOVE:
        if (this.gameState && this.gameMap && validCoord(msg.targetX) && validCoord(msg.targetY)) {
          // Formation offsets: spread units around target so they don't stack
          const validUnits: ServerUnit[] = [];
          for (const unitId of msg.unitIds) {
            const unit = this.gameState.units.get(unitId);
            if (unit && unit.ownerId === playerId) validUnits.push(unit);
          }
          const offsets = this.computeFormationOffsets(validUnits.length);
          for (let i = 0; i < validUnits.length; i++) {
            const unit = validUnits[i];
            const ox = msg.targetX + offsets[i].x;
            const oy = msg.targetY + offsets[i].y;
            const clampedX = Math.max(0, Math.min(BALANCE.MAP_SIZE - 1, Math.round(ox)));
            const clampedY = Math.max(0, Math.min(BALANCE.MAP_SIZE - 1, Math.round(oy)));
            const path = this.gameMap!.pathfinder.findPath(
              { x: Math.round(unit.x), y: Math.round(unit.y) },
              { x: clampedX, y: clampedY },
            );
            if (path) {
              unit.path = path;
              unit.pathIndex = 1;
              unit.targetX = ox;
              unit.targetY = oy;
              unit.attackTargetId = undefined;
              unit.gatherFrom = undefined;
            }
          }
        }
        break;

      case ClientMessageType.ATTACK:
        if (this.gameState && this.gameMap) {
          // Find target position for pathfinding
          const attackTarget = this.gameState.units.get(msg.targetId)
            ?? this.gameState.buildings.get(msg.targetId);
          for (const unitId of msg.unitIds) {
            const unit = this.gameState.units.get(unitId);
            if (unit && unit.ownerId === playerId) {
              unit.attackTargetId = msg.targetId;
              // Path toward the target so the unit actually moves
              if (attackTarget) {
                const path = this.gameMap.pathfinder.findPath(
                  { x: Math.round(unit.x), y: Math.round(unit.y) },
                  { x: Math.round(attackTarget.x), y: Math.round(attackTarget.y) },
                );
                if (path) {
                  unit.path = path;
                  unit.pathIndex = 1;
                  unit.targetX = attackTarget.x;
                  unit.targetY = attackTarget.y;
                }
              }
            }
          }
        }
        break;

      case ClientMessageType.BUILD:
        if (this.gameState && validCoord(msg.x) && validCoord(msg.y)) {
          const building = placeBuilding(
            this.gameState,
            player,
            msg.buildingType,
            msg.x,
            msg.y,
          );
          if (building) {
            this.broadcastAll({
              type: ServerMessageType.BUILDING_PLACED,
              building: {
                id: building.id,
                type: building.type,
                ownerId: building.ownerId,
                x: building.x,
                y: building.y,
                hp: building.hp,
                maxHp: building.maxHp,
                isConstructing: building.isConstructing,
              },
            });
          }
        }
        break;

      case ClientMessageType.TRAIN:
        if (this.gameState) {
          const trainError = queueTraining(this.gameState, player, msg.buildingId, msg.unitType as UnitType);
          if (trainError && player.ws) {
            sendMessage(player.ws, { type: ServerMessageType.ERROR, message: trainError });
          }
        }
        break;

      case ClientMessageType.UPGRADE:
        if (this.gameState) {
          const building = this.gameState.buildings.get(msg.buildingId);
          if (building && building.ownerId === playerId && building.type === BuildingType.HQ) {
            const currentTier = building.tier ?? 1;
            const nextTier = currentTier + 1;
            if (nextTier <= 3) {
              const plasticCost = BALANCE.HQ_UPGRADE_COST_PLASTIC[nextTier - 1];
              const electricCost = BALANCE.HQ_UPGRADE_COST_ELECTRIC[nextTier - 1];
              if (player.spend(plasticCost, electricCost)) {
                building.tier = nextTier;
                const hpMult = player.factionBonus?.hpMultiplier ?? 1;
                const newMaxHp = Math.round(BALANCE.HQ_HP[nextTier - 1] * hpMult);
                const hpGain = newMaxHp - building.maxHp;
                building.maxHp = newMaxHp;
                building.hp = Math.min(building.hp + hpGain, building.maxHp);
                // Broadcast the building update
                this.broadcastAll({
                  type: ServerMessageType.STATE_DELTA,
                  tick: this.gameState.tick,
                  changes: [
                    {
                      entity: "building",
                      id: building.id,
                      changes: {
                        tier: building.tier,
                        hp: building.hp,
                        maxHp: building.maxHp,
                      },
                    },
                  ],
                });
              }
            }
          }
        }
        break;

      case ClientMessageType.REFINE:
        if (this.gameState) {
          // Player must have an HQ at Tier 2+ to refine
          let hqTier = 0;
          for (const b of this.gameState.buildings.values()) {
            if (b.ownerId === playerId && b.type === BuildingType.HQ) {
              hqTier = b.tier ?? 1;
              break;
            }
          }
          if (hqTier < 2) {
            if (player.ws) {
              sendMessage(player.ws, { type: ServerMessageType.ERROR, message: "HQ Tier 2 required to refine Electric" });
            }
            break;
          }
          const plasticToSpend = Math.max(0, Math.floor(msg.amount ?? 0));
          if (plasticToSpend <= 0) break;
          const availPlastic = player.resources.plastic;
          const actualSpend = Math.min(plasticToSpend, availPlastic);
          if (actualSpend <= 0) break;
          const electricGain = Math.floor(actualSpend * BALANCE.ELECTRIC_REFINE_RATIO);
          if (electricGain <= 0) break;
          player.resources.plastic -= actualSpend;
          player.resources.electric += electricGain;
          // Broadcast updated resources
          this.broadcastAll({
            type: ServerMessageType.RESOURCE_UPDATE,
            playerId,
            plastic: player.resources.plastic,
            electric: player.resources.electric,
          });
        }
        break;

      case ClientMessageType.ALLY:
        if (this.gameState && this.diplomacy) {
          const evt = this.diplomacy.requestAlliance(
            playerId,
            msg.targetPlayerId,
            this.gameState.tick,
          );
          if (evt) {
            this.broadcastAll({
              type: ServerMessageType.ALLIANCE_FORMED,
              alliance: {
                player1Id: evt.player1Id,
                player2Id: evt.player2Id!,
                expiresAtTick:
                  this.gameState.tick +
                  BALANCE.ALLIANCE_MAX_DURATION * BALANCE.TICK_RATE,
              },
            });
          }
        }
        break;

      case ClientMessageType.BETRAY:
        if (this.gameState && this.diplomacy) {
          const evt = this.diplomacy.betray(
            playerId,
            msg.targetPlayerId,
            this.gameState.tick,
          );
          if (evt) {
            this.broadcastAll({
              type: ServerMessageType.ALLIANCE_BROKEN,
              player1Id: evt.player1Id,
              player2Id: evt.player2Id!,
              reason: evt.reason ?? "betrayal",
            });
          }
        }
        break;

      case ClientMessageType.DISTRESS_SIGNAL:
        if (this.gameState) {
          // Find player HQ position
          for (const building of this.gameState.buildings.values()) {
            if (
              building.type === BuildingType.HQ &&
              building.ownerId === playerId
            ) {
              this.broadcastAll({
                type: ServerMessageType.DISTRESS_SIGNAL,
                playerId,
                x: building.x,
                y: building.y,
              });
              break;
            }
          }
        }
        break;

      case ClientMessageType.SUPER_WEAPON:
        if (this.gameState && this.superWeaponSystem && validCoord(msg.x) && validCoord(msg.y)) {
          const check = this.superWeaponSystem.canFire(
            player,
            msg.weaponType,
            this.gameState,
            this.gameState.tick,
          );
          if (!check.ok) {
            if (player.ws) sendMessage(player.ws, {
              type: ServerMessageType.ERROR,
              message: check.reason ?? "Cannot fire super weapon",
            });
            break;
          }

          const events = this.superWeaponSystem.fire(
            player,
            msg.weaponType,
            msg.x,
            msg.y,
            this.gameState,
            this.gameState.tick,
            this.players,
          );

          // Broadcast the super weapon visual
          this.broadcastAll({
            type: ServerMessageType.SUPER_WEAPON_FIRED,
            weaponType: msg.weaponType,
            playerId,
            x: msg.x,
            y: msg.y,
          });

          // Broadcast combat results
          for (const evt of events) {
            if (evt.type === "unit_died" && evt.id != null) {
              this.broadcastAll({
                type: ServerMessageType.UNIT_DIED,
                unitId: evt.id,
              });
            } else if (evt.type === "building_destroyed" && evt.id != null) {
              this.broadcastAll({
                type: ServerMessageType.BUILDING_DESTROYED,
                buildingId: evt.id,
              });
              this.checkWinCondition();
            }
          }
        }
        break;

      case ClientMessageType.TUNNEL_MOVE:
        if (this.gameState) {
          const fromBunker = this.gameState.buildings.get(msg.fromBunkerId);
          const toBunker = this.gameState.buildings.get(msg.toBunkerId);
          if (
            fromBunker &&
            toBunker &&
            fromBunker.ownerId === playerId &&
            toBunker.ownerId === playerId &&
            fromBunker.type === BuildingType.BUNKER_TURRET &&
            toBunker.type === BuildingType.BUNKER_TURRET
          ) {
            // Teleport units to destination bunker
            for (const unitId of msg.unitIds) {
              const unit = this.gameState.units.get(unitId);
              if (unit && unit.ownerId === playerId) {
                unit.x = toBunker.x;
                unit.y = toBunker.y;
                unit.path = undefined;
                unit.pathIndex = undefined;
              }
            }
          }
        }
        break;

      default:
        break;
    }
  }

  private onTick(state: GameState, players: Map<number, Player>): void {
    // 0. Compute combined speed multipliers (pollution + faction bonus)
    const speedMultipliers = new Map<number, number>();
    for (const player of players.values()) {
      if (player.isEliminated) continue;
      let mult = 1;
      // Pollution debuff
      if (this.pollutionSystem) {
        mult *= this.pollutionSystem.getSpeedMultiplier(player.pollution);
      }
      // Faction speed bonus
      const factionSpeed = player.factionBonus?.moveSpeedMultiplier ?? 1;
      mult *= factionSpeed;
      if (mult !== 1) speedMultipliers.set(player.id, mult);
    }

    // 1. Movement (with pollution speed debuffs + storm blocking)
    const stormCheck = this.eventSystem
      ? (x: number, y: number) => this.eventSystem!.isBlockedByStorm(x, y, state.tick)
      : undefined;
    tickMovementSystem(state, speedMultipliers, stormCheck);

    // 2. Combat (with alliance checks + spatial hash for turret perf)
    const alliedPairs = new Set<string>();
    if (this.diplomacy) {
      for (const alliance of this.diplomacy.getAllAlliances()) {
        const key =
          alliance.player1Id < alliance.player2Id
            ? `${alliance.player1Id}-${alliance.player2Id}`
            : `${alliance.player2Id}-${alliance.player1Id}`;
        alliedPairs.add(key);
      }
    }
    // Build spatial hash for unit proximity queries
    const unitHash = new SpatialHash<ServerUnit>(10);
    for (const unit of state.units.values()) {
      unitHash.insert(unit);
    }
    const combatResult = tickCombatSystem(state, alliedPairs, unitHash, players);
    for (const evt of combatResult.events) {
      if (evt.type === "unit_died") {
        this.broadcastAll({ type: ServerMessageType.UNIT_DIED, unitId: evt.id });
        // Create wreckage scar at death location
        if (this.scarState && evt.x !== undefined && evt.y !== undefined) {
          // Small battle wreckage — only for every 3rd death to avoid spam
          if (state.tick % 3 === 0) {
            const scar = createWreckage(this.scarState, evt.x, evt.y, state.tick);
            this.broadcastAll({ type: ServerMessageType.MAP_SCAR_CREATED, scar });
          }
        }
        // Kill feed entry
        if (evt.attackerId !== undefined) {
          const attacker = state.units.get(evt.attackerId);
          const attackerPlayer = attacker ? this.players.get(attacker.ownerId) : undefined;
          this.broadcastAll({
            type: ServerMessageType.KILL_FEED,
            entry: {
              killerId: evt.attackerId,
              killerName: attackerPlayer?.name ?? "Unknown",
              victimId: evt.id,
              victimName: "Unit",
              victimUnitType: "unit",
              tick: state.tick,
            },
          });
        }
      } else if (evt.type === "building_destroyed") {
        this.broadcastAll({ type: ServerMessageType.BUILDING_DESTROYED, buildingId: evt.id });
        // Create rubble scar
        if (this.scarState && evt.x !== undefined && evt.y !== undefined) {
          const scar = createBuildingRubble(this.scarState, evt.x, evt.y, state.tick);
          this.broadcastAll({ type: ServerMessageType.MAP_SCAR_CREATED, scar });
        }
        this.checkWinCondition();
      } else if (evt.type === "damage_dealt") {
        // Send floating combat number to nearby players
        if (evt.damage !== undefined && evt.x !== undefined && evt.y !== undefined) {
          this.broadcastAll({
            type: ServerMessageType.COMBAT_NUMBER,
            targetId: evt.id,
            x: evt.x,
            y: evt.y,
            damage: Math.round(evt.damage * 10) / 10,
            isCrit: false,
          });
        }
      }
    }

    // Veterancy promotions
    for (const promo of combatResult.veterancyPromotions) {
      this.broadcastAll({
        type: ServerMessageType.VETERANCY_UPDATE,
        unitId: promo.unitId,
        rank: promo.newRank,
        kills: promo.kills,
      });
    }

    // Veterancy HP regen
    tickVeterancyRegen(state.units.values());

    // 3. Building construction
    const completedIds = tickBuildingSystem(state);
    if (completedIds.length > 0) {
      const buildChanges = completedIds.map((id) => ({
        entity: "building" as const,
        id,
        changes: { isConstructing: false },
      }));
      this.broadcastAll({
        type: ServerMessageType.STATE_DELTA,
        tick: state.tick,
        changes: buildChanges,
      });
    }

    // 4. Training
    const spawns = tickTrainingSystem(state, players);
    for (const spawn of spawns) {
      const unit = state.units.get(spawn.unitId);
      if (unit) {
        this.broadcastAll({
          type: ServerMessageType.UNIT_SPAWNED,
          unit: {
            id: unit.id,
            type: unit.type,
            ownerId: unit.ownerId,
            x: unit.x,
            y: unit.y,
            hp: unit.hp,
            maxHp: unit.maxHp,
          },
        });
      }
    }

    // 5. Resources
    tickResourceSystem(state, players);

    // 5b. Worker collection (scavenger auto-gather)
    if (this.gameMap) {
      tickCollectionSystem(state, this.gameMap, players);
    }

    // 6. Pollution system (accumulate + mutant spawns)
    if (this.pollutionSystem) {
      const pollutionEvents = this.pollutionSystem.tick(state, players);
      for (const evt of pollutionEvents) {
        if (evt.type === "mutant_spawned") {
          // Compute path for critical-level mutants toward their target
          if (evt.unit.attackTargetId && this.gameMap) {
            const target = state.buildings.get(evt.unit.attackTargetId);
            if (target) {
              const path = this.gameMap.pathfinder.findPath(
                { x: Math.round(evt.unit.x), y: Math.round(evt.unit.y) },
                { x: Math.round(target.x), y: Math.round(target.y) },
              );
              if (path) {
                evt.unit.path = path;
                evt.unit.pathIndex = 1;
              }
            }
          }
          this.broadcastAll({
            type: ServerMessageType.UNIT_SPAWNED,
            unit: {
              id: evt.unit.id,
              type: evt.unit.type,
              ownerId: evt.unit.ownerId,
              x: evt.unit.x,
              y: evt.unit.y,
              hp: evt.unit.hp,
              maxHp: evt.unit.maxHp,
            },
          });
        }
      }

      // Broadcast pollution updates every 5 seconds
      if (state.tick % (BALANCE.TICK_RATE * 5) === 0) {
        for (const player of players.values()) {
          if (player.ws && !player.isEliminated) {
            sendMessage(player.ws, {
              type: ServerMessageType.POLLUTION_UPDATE,
              playerId: player.id,
              pollution: player.pollution,
            });
          }
        }
      }
    }

    // 7. Diplomacy system (expire alliances)
    if (this.diplomacy) {
      const diploEvents = this.diplomacy.tick(state.tick);
      for (const evt of diploEvents) {
        if (evt.type === "alliance_broken") {
          this.broadcastAll({
            type: ServerMessageType.ALLIANCE_BROKEN,
            player1Id: evt.player1Id,
            player2Id: evt.player2Id!,
            reason: evt.reason ?? "expired",
          });
        }
      }
    }

    // 8. Event system (random events)
    if (this.eventSystem && this.gameMap) {
      const eventResult = this.eventSystem.tick(state.tick, state, this.gameMap);
      if (eventResult) {
        this.broadcastAll({
          type: ServerMessageType.EVENT_TRIGGERED,
          event: eventResult.event,
        });

        // Handle acid rain tower destruction broadcasts
        for (const action of eventResult.actions) {
          if (action.type === "damage_towers" && action.destroyedIds) {
            for (const buildingId of action.destroyedIds) {
              this.broadcastAll({
                type: ServerMessageType.BUILDING_DESTROYED,
                buildingId,
              });
            }
          }
        }
      }
    }

    // 9. Resource Processor capture mechanic
    this.tickCaptureMechanic(state, players);

    // 10. Fog of War
    if (this.fogOfWar) {
      this.fogOfWar.update(state, players);
      // Earthquake: reveal all bunker turrets to all players
      if (this.eventSystem?.areBunkersRevealed(state.tick)) {
        for (const building of state.buildings.values()) {
          if (building.type === BuildingType.BUNKER_TURRET) {
            for (const player of players.values()) {
              if (!player.isEliminated) {
                this.fogOfWar.revealPosition(player.id, Math.round(building.x), Math.round(building.y), 2);
              }
            }
          }
        }
      }
    }

    // 11. Send state deltas (simplified: send resource updates every second)
    if (state.tick % BALANCE.TICK_RATE === 0) {
      for (const player of players.values()) {
        if (player.ws && !player.isEliminated) {
          sendMessage(player.ws, {
            type: ServerMessageType.RESOURCE_UPDATE,
            playerId: player.id,
            plastic: player.resources.plastic,
            electric: player.resources.electric,
          });
        }
      }
    }

    // 12. Broadcast positions (every 3 ticks = ~6.67 updates/s)
    if (state.tick % 3 === 0) {
      const changes = Array.from(state.units.values()).map((u) => ({
        entity: "unit" as const,
        id: u.id,
        changes: { x: u.x, y: u.y, hp: u.hp },
      }));
      if (changes.length > 0) {
        this.broadcastAll({
          type: ServerMessageType.STATE_DELTA,
          tick: state.tick,
          changes,
        });
      }
    }

    // 13. KOTH — King of the Hill control point tracking
    if (this.kothState && state.tick % BALANCE.TICK_RATE === 0) {
      this.tickKoth(state, players);
    }

    // 14. Reconnect timeout — eliminate disconnected players after RECONNECT_WINDOW
    this.tickReconnectTimeout(state, players);

    // 15. Day/Night cycle
    if (this.dayNightState) {
      const phaseChanged = tickDayNightSystem(this.dayNightState);
      // Broadcast every 20 ticks or on phase change
      if (phaseChanged || state.tick % 20 === 0) {
        this.broadcastAll({
          type: ServerMessageType.DAY_NIGHT_UPDATE,
          phase: this.dayNightState.currentPhase,
          progress: this.dayNightState.progress,
          tick: state.tick,
        });
      }
    }

    // 16. Tactical pings — expire old ones
    if (this.pingState) {
      tickPingSystem(this.pingState, state.tick);
    }

    // 17. Map scars — fade over time
    if (this.scarState) {
      tickScarSystem(this.scarState, state.tick);
    }
  }

  /** Resource Processor capture: enemy units near undefended processor can capture it (§4.2) */
  private tickCaptureMechanic(state: GameState, players: Map<number, Player>): void {
    // Check every 20 ticks (1 second)
    if (state.tick % BALANCE.TICK_RATE !== 0) return;

    for (const building of state.buildings.values()) {
      if (building.type !== BuildingType.RESOURCE_PROCESSOR) continue;
      if (building.isConstructing) continue;

      // Count owner units vs enemy units within 3 tiles
      let ownerUnits = 0;
      const enemyCounts = new Map<number, number>();

      for (const unit of state.units.values()) {
        const dist = distance(unit, building);
        if (dist > 3) continue;
        if (unit.ownerId === building.ownerId) {
          ownerUnits++;
        } else if (unit.ownerId !== 0) {
          enemyCounts.set(unit.ownerId, (enemyCounts.get(unit.ownerId) ?? 0) + 1);
        }
      }

      // Find enemy with highest unit count nearby
      let capturer = -1;
      let capturerCount = 0;
      for (const [playerId, count] of enemyCounts) {
        if (count > capturerCount) {
          capturer = playerId;
          capturerCount = count;
        }
      }

      // Capture if: no owner units, and at least 2 enemy units nearby
      if (ownerUnits === 0 && capturerCount >= 2 && capturer > 0) {
        const capturingPlayer = players.get(capturer);
        if (capturingPlayer && !capturingPlayer.isEliminated) {
          building.ownerId = capturer;
          // Broadcast capture as building update
          this.broadcastAll({
            type: ServerMessageType.STATE_DELTA,
            tick: state.tick,
            changes: [
              {
                entity: "building",
                id: building.id,
                changes: { ownerId: capturer } as Partial<import("@polymer/shared").BuildingData>,
              },
            ],
          });
        }
      }
    }
  }

  private checkWinCondition(): void {
    if (!this.gameState) return;

    // KOTH: win condition handled in tickKoth()
    if (this.gameMode === GameMode.KING_OF_THE_HILL && this.kothState) return;

    // Check which players still have HQs
    const playersWithHQ = new Set<number>();
    for (const building of this.gameState.buildings.values()) {
      if (building.type === BuildingType.HQ) {
        playersWithHQ.add(building.ownerId);
      }
    }

    // Eliminate players without HQ
    for (const player of this.players.values()) {
      if (!player.isEliminated && !playersWithHQ.has(player.id)) {
        player.isEliminated = true;
        this.broadcastAll({
          type: ServerMessageType.PLAYER_ELIMINATED,
          playerId: player.id,
        });
      }
    }

    // Check for winner based on game mode
    if (this.gameMode === GameMode.TEAM_4V4 || this.gameMode === GameMode.TEAM_2V2V2V2) {
      this.checkTeamWinCondition();
    } else {
      // FFA: last player standing
      const alive = Array.from(this.players.values()).filter((p) => !p.isEliminated);
      if (alive.length === 1) {
        this.broadcastAll({
          type: ServerMessageType.GAME_OVER,
          winnerId: alive[0].id,
        });
        this.recordGame(alive[0].id, null);
        this.gameLoop?.stop();
      } else if (alive.length === 0) {
        this.gameLoop?.stop();
      }
    }
  }

  private checkTeamWinCondition(): void {
    // In team modes, a team wins when all other teams are eliminated
    const teamsAlive = new Set<number>();
    for (const player of this.players.values()) {
      if (!player.isEliminated && player.teamId) {
        teamsAlive.add(player.teamId);
      }
    }

    if (teamsAlive.size === 1) {
      const winningTeamId = teamsAlive.values().next().value!;
      // Winner is the first alive player on the winning team
      const winner = Array.from(this.players.values()).find(
        (p) => p.teamId === winningTeamId && !p.isEliminated,
      );
      if (winner) {
        this.broadcastAll({
          type: ServerMessageType.GAME_OVER,
          winnerId: winner.id,
        });
        this.recordGame(winner.id, winningTeamId);
        this.gameLoop?.stop();
      }
    } else if (teamsAlive.size === 0) {
      this.gameLoop?.stop();
    }
  }

  /** King of the Hill: check who controls center, update hold times */
  private tickKoth(state: GameState, _players: Map<number, Player>): void {
    if (!this.kothState) return;

    const { controlPointX: cpx, controlPointY: cpy, controlPointRadius: r } = this.kothState;
    const r2 = r * r;

    // Count units per player near the control point
    const unitsNearCP = new Map<number, number>();
    for (const unit of state.units.values()) {
      const dx = unit.x - cpx;
      const dy = unit.y - cpy;
      if (dx * dx + dy * dy <= r2) {
        unitsNearCP.set(unit.ownerId, (unitsNearCP.get(unit.ownerId) ?? 0) + 1);
      }
    }

    // Determine controller: only one player/team can control at a time
    let controllerId: number | null = null;
    let maxUnits = 0;
    let contested = false;
    for (const [pid, count] of unitsNearCP) {
      if (pid === 0) continue; // mutants
      if (count > maxUnits) {
        maxUnits = count;
        controllerId = pid;
        contested = false;
      } else if (count === maxUnits) {
        contested = true;
      }
    }

    if (contested || maxUnits === 0) {
      this.kothState.controllerId = null;
    } else {
      this.kothState.controllerId = controllerId;
      if (controllerId !== null) {
        this.kothState.holdTimes[controllerId] =
          (this.kothState.holdTimes[controllerId] ?? 0) + 1; // 1 second per tick call
      }
    }

    // Broadcast KOTH update every 5 seconds
    if (state.tick % (BALANCE.TICK_RATE * 5) === 0) {
      this.broadcastAll({
        type: ServerMessageType.KOTH_UPDATE,
        holdTimes: { ...this.kothState.holdTimes },
        controllerId: this.kothState.controllerId,
      });
    }

    // Check if any player reached the target
    for (const [pid, seconds] of Object.entries(this.kothState.holdTimes)) {
      if (seconds >= this.kothState.targetSeconds) {
        this.broadcastAll({
          type: ServerMessageType.GAME_OVER,
          winnerId: Number(pid),
        });
        this.recordGame(Number(pid), null);
        this.gameLoop?.stop();
        return;
      }
    }
  }

  /** Eliminate disconnected players after RECONNECT_WINDOW expires */
  private tickReconnectTimeout(state: GameState, _players: Map<number, Player>): void {
    if (state.tick % BALANCE.TICK_RATE !== 0) return; // check every second

    const timeoutTicks = BALANCE.RECONNECT_WINDOW * BALANCE.TICK_RATE;
    for (const player of this.players.values()) {
      if (player.isDisconnected && !player.isEliminated) {
        if (state.tick - player.disconnectedAtTick >= timeoutTicks) {
          player.isEliminated = true;
          this.broadcastAll({
            type: ServerMessageType.PLAYER_ELIMINATED,
            playerId: player.id,
          });
          this.checkWinCondition();
        }
      }
    }
  }

  /** Compute formation offsets for N units so they spread around the target */
  private computeFormationOffsets(count: number): { x: number; y: number }[] {
    if (count <= 1) return [{ x: 0, y: 0 }];
    const offsets: { x: number; y: number }[] = [];
    // Place first unit at center
    offsets.push({ x: 0, y: 0 });
    // Spiral outward in concentric rings
    let placed = 1;
    let ring = 1;
    while (placed < count) {
      const spotsInRing = ring * 6; // hexagonal ring count
      for (let i = 0; i < spotsInRing && placed < count; i++) {
        const angle = (i / spotsInRing) * Math.PI * 2;
        offsets.push({
          x: Math.round(Math.cos(angle) * ring * 10) / 10,
          y: Math.round(Math.sin(angle) * ring * 10) / 10,
        });
        placed++;
      }
      ring++;
    }
    return offsets;
  }

  private broadcastRoomUpdate(): void {
    this.broadcastAll({
      type: ServerMessageType.ROOM_UPDATE,
      players: Array.from(this.players.values()).map((p) => ({
        id: p.id,
        name: p.name,
        ready: p.isReady,
        teamId: p.teamId,
        factionId: p.factionId ?? undefined,
      })),
    });
  }

  /** Send available faction list to all players in lobby */
  private broadcastFactionList(): void {
    const allFactions = getAllFactionIds();
    const takenFactions = new Set(
      Array.from(this.players.values())
        .filter((p) => p.factionId !== null)
        .map((p) => p.factionId),
    );
    const factionList = allFactions.map((id) => ({
      id,
      name: getFaction(id)?.name ?? id,
      taken: takenFactions.has(id),
    }));
    this.broadcastAll({
      type: ServerMessageType.FACTION_LIST,
      factions: factionList,
    });
  }

  private broadcastAll(message: ServerMessage): void {
    const sockets = Array.from(this.players.values())
      .filter((p) => !p.isDisconnected)
      .map((p) => p.ws);
    // Also send to spectators
    for (const spectator of this.spectators.values()) {
      if (spectator.ws) sockets.push(spectator.ws);
    }
    broadcastMessage(sockets, message);
  }

  /** Record match result for history + ELO after GAME_OVER */
  private recordGame(winnerId: number, winnerTeamId: number | null): void {
    if (!this.matchStartedAt) return;

    // Stop replay recording
    if (this.replayRecorder?.recording && this.gameState) {
      const replay = this.replayRecorder.stop(this.gameState.tick, winnerId);
      // Async compress and save replay (fire-and-forget)
      ReplayRecorder.compress(replay).then((compressed) => {
        const filePath = `logs/replays/${this.id}.replay.gz`;
        Bun.write(filePath, compressed).catch((e) =>
          console.error(`[Room ${this.id}] Failed to save replay:`, e),
        );
        console.log(`[Room ${this.id}] Replay saved: ${compressed.length} bytes`);
      }).catch((e) => console.error(`[Room ${this.id}] Replay compression failed:`, e));
    }

    const endedAt = new Date();

    // Assign placements: winner = 1, others ordered by elimination
    const allPlayers = Array.from(this.players.values());
    const players: MatchEndPlayerData[] = allPlayers.map((p) => {
      const accountInfo = this.playerAccountMap.get(p.id);
      return {
        inGameId: p.id,
        accountId: accountInfo?.accountId ?? null,
        username: accountInfo?.username ?? p.name,
        teamId: p.teamId ?? null,
        placement: p.id === winnerId ? 1 : (p.isEliminated ? allPlayers.length : 2),
        kills: 0, // TODO: track kills per player in GameState
        deaths: p.isEliminated ? 1 : 0,
        buildingsBuilt: 0, // TODO: track per player
        buildingsDestroyed: 0,
        resourcesCollected: 0,
      };
    });

    recordMatchResult({
      gameMode: this.gameMode,
      startedAt: this.matchStartedAt,
      endedAt,
      winnerId,
      winnerTeamId,
      players,
    }).catch((err) => console.error("[Room] Failed to record match:", err));
  }

  destroy(): void {
    this.gameLoop?.stop();
    this.players.clear();
    this.spectators.clear();
    this.reconnectTokens.clear();
    this.gameState = null;
    this.gameMap = null;
    this.fogOfWar = null;
    this.diplomacy = null;
    this.eventSystem = null;
    this.pollutionSystem = null;
    this.superWeaponSystem = null;
    this.replayRecorder = null;
    console.log(`[Room ${this.id}] Destroyed`);
  }
}
