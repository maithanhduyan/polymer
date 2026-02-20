// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Player State
// ═══════════════════════════════════════════════════════════════

import { BALANCE, type PlayerData, type PlayerResources } from "@polymer/shared";
import type { ServerWebSocket } from "bun";
import type { SocketData } from "../networking/MessageHandler.js";
import { randomBytes } from "crypto";

export class Player {
  readonly id: number;
  readonly name: string;
  readonly color: number;
  teamId?: number;
  resources: PlayerResources;
  pollution: number;
  isEliminated: boolean;
  isReady: boolean;
  isSpectator: boolean;
  isDisconnected: boolean;
  disconnectedAtTick: number;
  reconnectToken: string;
  ws: ServerWebSocket<SocketData> | null;

  constructor(id: number, name: string, color: number, ws: ServerWebSocket<SocketData> | null) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.resources = {
      softPlastic: BALANCE.STARTING_SOFT_PLASTIC,
      hardPlastic: BALANCE.STARTING_HARD_PLASTIC,
    };
    this.pollution = 0;
    this.isEliminated = false;
    this.isReady = false;
    this.isSpectator = false;
    this.isDisconnected = false;
    this.disconnectedAtTick = 0;
    this.reconnectToken = randomBytes(16).toString("hex");
    this.ws = ws;
  }

  canAfford(softCost: number, hardCost: number): boolean {
    return this.resources.softPlastic >= softCost && this.resources.hardPlastic >= hardCost;
  }

  spend(softCost: number, hardCost: number): boolean {
    if (!this.canAfford(softCost, hardCost)) return false;
    this.resources.softPlastic -= softCost;
    this.resources.hardPlastic -= hardCost;
    return true;
  }

  toData(): PlayerData {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      teamId: this.teamId,
      resources: { ...this.resources },
      isEliminated: this.isEliminated,
      pollution: this.pollution,
      isSpectator: this.isSpectator,
      isDisconnected: this.isDisconnected,
    };
  }
}
