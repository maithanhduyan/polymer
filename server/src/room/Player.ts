// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Player State
// ═══════════════════════════════════════════════════════════════

import { BALANCE, type PlayerData, type PlayerResources } from "@polymer/shared";
import { type FactionId, type FactionBonus, getFactionBonus } from "@polymer/shared";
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

  // Phase 6: Faction
  factionId: FactionId | null;
  private _factionBonus: FactionBonus | null;

  constructor(id: number, name: string, color: number, ws: ServerWebSocket<SocketData> | null) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.resources = {
      plastic: BALANCE.STARTING_PLASTIC,
      electric: BALANCE.STARTING_ELECTRIC,
    };
    this.pollution = 0;
    this.isEliminated = false;
    this.isReady = false;
    this.isSpectator = false;
    this.isDisconnected = false;
    this.disconnectedAtTick = 0;
    this.reconnectToken = randomBytes(16).toString("hex");
    this.ws = ws;
    this.factionId = null;
    this._factionBonus = null;
  }

  /** Set faction and cache bonuses */
  selectFaction(factionId: FactionId): void {
    this.factionId = factionId;
    this._factionBonus = getFactionBonus(factionId);
  }

  /** Get cached faction bonus (null if no faction selected) */
  get factionBonus(): FactionBonus | null {
    return this._factionBonus;
  }

  canAfford(plasticCost: number, electricCost: number): boolean {
    return this.resources.plastic >= plasticCost && this.resources.electric >= electricCost;
  }

  spend(plasticCost: number, electricCost: number): boolean {
    if (!this.canAfford(plasticCost, electricCost)) return false;
    this.resources.plastic -= plasticCost;
    this.resources.electric -= electricCost;
    return true;
  }

  toData(): PlayerData {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      teamId: this.teamId,
      factionId: this.factionId ?? undefined,
      resources: { ...this.resources },
      isEliminated: this.isEliminated,
      pollution: this.pollution,
      isSpectator: this.isSpectator,
      isDisconnected: this.isDisconnected,
    };
  }
}
