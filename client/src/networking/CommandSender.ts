// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Command Sender
// ═══════════════════════════════════════════════════════════════

import {
  ClientMessageType,
  type BuildingType,
  type FactionId,
  type GameMode,
  type PingType,
  type SuperWeaponType,
} from "@polymer/shared";
import type { Socket } from "./Socket.js";

export class CommandSender {
  constructor(private socket: Socket) {}

  createRoom(playerName: string, gameMode: GameMode): void {
    this.socket.send({ type: ClientMessageType.CREATE_ROOM, playerName, gameMode });
  }

  joinRoom(roomId: string, playerName: string): void {
    this.socket.send({ type: ClientMessageType.JOIN_ROOM, roomId, playerName });
  }

  leaveRoom(): void {
    this.socket.send({ type: ClientMessageType.LEAVE_ROOM });
  }

  setReady(ready: boolean): void {
    this.socket.send({ type: ClientMessageType.SET_READY, ready });
  }

  startGame(): void {
    this.socket.send({ type: ClientMessageType.START_GAME });
  }

  selectFaction(factionId: FactionId): void {
    this.socket.send({ type: ClientMessageType.FACTION_SELECT, factionId });
  }

  moveUnits(unitIds: number[], targetX: number, targetY: number): void {
    this.socket.send({ type: ClientMessageType.MOVE, unitIds, targetX, targetY });
  }

  attackTarget(unitIds: number[], targetId: number): void {
    this.socket.send({ type: ClientMessageType.ATTACK, unitIds, targetId });
  }

  buildStructure(buildingType: BuildingType, x: number, y: number): void {
    this.socket.send({ type: ClientMessageType.BUILD, buildingType, x, y });
  }

  trainUnit(buildingId: number, unitType: string): void {
    this.socket.send({ type: ClientMessageType.TRAIN, buildingId, unitType });
  }

  upgradeBuilding(buildingId: number, upgradeType: string): void {
    this.socket.send({ type: ClientMessageType.UPGRADE, buildingId, upgradeType });
  }

  requestAlliance(targetPlayerId: number): void {
    this.socket.send({ type: ClientMessageType.ALLY, targetPlayerId });
  }

  betray(targetPlayerId: number): void {
    this.socket.send({ type: ClientMessageType.BETRAY, targetPlayerId });
  }

  fireSuperWeapon(weaponType: SuperWeaponType, x: number, y: number): void {
    this.socket.send({ type: ClientMessageType.SUPER_WEAPON, weaponType, x, y });
  }

  sendDistressSignal(): void {
    this.socket.send({ type: ClientMessageType.DISTRESS_SIGNAL });
  }

  tunnelMove(unitIds: number[], fromBunkerId: number, toBunkerId: number): void {
    this.socket.send({ type: ClientMessageType.TUNNEL_MOVE, unitIds, fromBunkerId, toBunkerId });
  }

  refineResources(amount: number): void {
    this.socket.send({ type: ClientMessageType.REFINE, amount });
  }

  setGameMode(gameMode: GameMode): void {
    this.socket.send({ type: ClientMessageType.SET_GAME_MODE, gameMode });
  }

  spectate(roomId: string, playerName: string): void {
    this.socket.send({ type: ClientMessageType.SPECTATE, roomId, playerName });
  }

  reconnect(roomId: string, token: string): void {
    this.socket.send({ type: ClientMessageType.RECONNECT, roomId, token });
  }

  chat(message: string): void {
    this.socket.send({ type: ClientMessageType.CHAT, message });
  }

  sendPing(pingType: PingType, x: number, y: number): void {
    this.socket.send({ type: ClientMessageType.PING, pingType, x, y });
  }

  // ── Auth ──

  login(username: string, password: string): void {
    this.socket.send({ type: ClientMessageType.LOGIN, username, password });
  }

  register(username: string, password: string, displayName: string): void {
    this.socket.send({ type: ClientMessageType.REGISTER, username, password, displayName });
  }

  logout(): void {
    this.socket.send({ type: ClientMessageType.LOGOUT });
  }

  authToken(token: string): void {
    this.socket.send({ type: ClientMessageType.AUTH_TOKEN, token });
  }

  // ── Profile / Leaderboard ──

  getProfile(accountId?: string): void {
    this.socket.send({ type: ClientMessageType.GET_PROFILE, accountId });
  }

  getLeaderboard(page = 0, pageSize = 20): void {
    this.socket.send({ type: ClientMessageType.GET_LEADERBOARD, page, pageSize });
  }

  getMatchHistory(page = 0, pageSize = 10, accountId?: string): void {
    this.socket.send({ type: ClientMessageType.GET_MATCH_HISTORY, page, pageSize, accountId });
  }
}
