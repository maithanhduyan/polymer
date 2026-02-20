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
} from "@polymer/shared";
import type { ServerWebSocket } from "bun";
import { GameLoop } from "../game/GameLoop.js";
import { GameMap } from "../game/Map.js";
import { GameState } from "../game/GameState.js";
import { FogOfWar } from "../game/FogOfWar.js";
import { Player } from "./Player.js";
import { tickMovementSystem } from "../systems/MovementSystem.js";
import { tickCombatSystem } from "../systems/CombatSystem.js";
import { tickResourceSystem } from "../systems/ResourceSystem.js";
import { tickBuildingSystem, placeBuilding } from "../systems/BuildingSystem.js";
import { tickTrainingSystem, queueTraining } from "../systems/TrainingSystem.js";
import { sendMessage, broadcastMessage } from "../networking/StateSyncer.js";
import { tickCollectionSystem } from "../systems/CollectionSystem.js";
import type { SocketData } from "../networking/MessageHandler.js";

const PLAYER_COLORS = [0xff0000, 0x0000ff, 0x00ff00, 0xffff00, 0xff00ff, 0x00ffff, 0xff8800, 0x8800ff];

export class Room {
  readonly id: string;
  readonly gameMode: GameMode;
  readonly maxPlayers: number;
  hostId: number;
  players = new Map<number, Player>();
  private nextPlayerId = 1;
  private gameState: GameState | null = null;
  private gameLoop: GameLoop | null = null;
  private gameMap: GameMap | null = null;
  private fogOfWar: FogOfWar | null = null;
  private isStarted = false;

  constructor(id: string, gameMode: GameMode) {
    this.id = id;
    this.gameMode = gameMode;
    this.maxPlayers = BALANCE.MAX_PLAYERS;
    this.hostId = 0;
  }

  get playerCount(): number {
    return this.players.size;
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

    // Notify others
    this.broadcastRoomUpdate();

    return player;
  }

  removePlayer(playerId: number): void {
    const player = this.players.get(playerId);
    if (!player) return;

    this.players.delete(playerId);

    if (this.isStarted) {
      player.isEliminated = true;
      this.broadcastAll({
        type: ServerMessageType.PLAYER_ELIMINATED,
        playerId,
      });
      this.checkWinCondition();
    } else {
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
    this.isStarted = true;
    const mapSeed = Date.now();

    this.gameMap = new GameMap(BALANCE.MAP_SIZE, BALANCE.MAP_SIZE, mapSeed);
    this.gameState = new GameState(mapSeed);
    this.fogOfWar = new FogOfWar(BALANCE.MAP_SIZE);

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

    this.broadcastAll({
      type: ServerMessageType.GAME_STARTING,
      state: snapshot,
    });

    // Start game loop
    this.gameLoop = new GameLoop(this.gameState, this.players, (state, players) => {
      this.onTick(state, players);
    });
    this.gameLoop.start();

    console.log(`[Room ${this.id}] Game started with ${this.players.size} players`);
    return true;
  }

  handleMessage(playerId: number, msg: ClientMessage): void {
    const player = this.players.get(playerId);
    if (!player || player.isEliminated) return;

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

      case ClientMessageType.MOVE:
        if (this.gameState && this.gameMap) {
          for (const unitId of msg.unitIds) {
            const unit = this.gameState.units.get(unitId);
            if (unit && unit.ownerId === playerId) {
              const path = this.gameMap.pathfinder.findPath(
                { x: Math.round(unit.x), y: Math.round(unit.y) },
                { x: Math.round(msg.targetX), y: Math.round(msg.targetY) },
              );
              if (path) {
                unit.path = path;
                unit.pathIndex = 1; // skip start position
                unit.targetX = msg.targetX;
                unit.targetY = msg.targetY;
                unit.attackTargetId = undefined;
              }
            }
          }
        }
        break;

      case ClientMessageType.ATTACK:
        if (this.gameState) {
          for (const unitId of msg.unitIds) {
            const unit = this.gameState.units.get(unitId);
            if (unit && unit.ownerId === playerId) {
              unit.attackTargetId = msg.targetId;
            }
          }
        }
        break;

      case ClientMessageType.BUILD:
        if (this.gameState) {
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
          queueTraining(this.gameState, player, msg.buildingId, msg.unitType as UnitType);
        }
        break;

      case ClientMessageType.UPGRADE:
        if (this.gameState) {
          const building = this.gameState.buildings.get(msg.buildingId);
          if (building && building.ownerId === playerId && building.type === BuildingType.HQ) {
            const currentTier = building.tier ?? 1;
            const nextTier = currentTier + 1;
            if (nextTier <= 3) {
              const softCost = BALANCE.HQ_UPGRADE_COST_SOFT[nextTier - 1];
              const hardCost = BALANCE.HQ_UPGRADE_COST_HARD[nextTier - 1];
              if (player.spend(softCost, hardCost)) {
                building.tier = nextTier;
                const newMaxHp = BALANCE.HQ_HP[nextTier - 1];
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

      default:
        break;
    }
  }

  private onTick(state: GameState, players: Map<number, Player>): void {
    // 1. Movement
    tickMovementSystem(state);

    // 2. Combat
    const combatEvents = tickCombatSystem(state);
    for (const evt of combatEvents) {
      if (evt.type === "unit_died") {
        this.broadcastAll({ type: ServerMessageType.UNIT_DIED, unitId: evt.id });
      } else if (evt.type === "building_destroyed") {
        this.broadcastAll({ type: ServerMessageType.BUILDING_DESTROYED, buildingId: evt.id });
        this.checkWinCondition();
      }
    }

    // 3. Building construction
    tickBuildingSystem(state);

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

    // 6. Fog of War
    if (this.fogOfWar) {
      this.fogOfWar.update(state);
    }

    // 7. Send state deltas (simplified: send resource updates every second)
    if (state.tick % BALANCE.TICK_RATE === 0) {
      for (const player of players.values()) {
        if (player.ws && !player.isEliminated) {
          sendMessage(player.ws, {
            type: ServerMessageType.RESOURCE_UPDATE,
            playerId: player.id,
            soft: player.resources.softPlastic,
            hard: player.resources.hardPlastic,
          });
        }
      }
    }

    // 8. Broadcast positions (every 3 ticks = ~6.67 updates/s)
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
  }

  private checkWinCondition(): void {
    if (!this.gameState) return;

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

    // Check for winner
    const alive = Array.from(this.players.values()).filter((p) => !p.isEliminated);
    if (alive.length === 1) {
      this.broadcastAll({
        type: ServerMessageType.GAME_OVER,
        winnerId: alive[0].id,
      });
      this.gameLoop?.stop();
    } else if (alive.length === 0) {
      this.gameLoop?.stop();
    }
  }

  private broadcastRoomUpdate(): void {
    this.broadcastAll({
      type: ServerMessageType.ROOM_UPDATE,
      players: Array.from(this.players.values()).map((p) => ({
        id: p.id,
        name: p.name,
        ready: p.isReady,
      })),
    });
  }

  private broadcastAll(message: ServerMessage): void {
    broadcastMessage(
      Array.from(this.players.values()).map((p) => p.ws),
      message,
    );
  }

  destroy(): void {
    this.gameLoop?.stop();
    console.log(`[Room ${this.id}] Destroyed`);
  }
}
