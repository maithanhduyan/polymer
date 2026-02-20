// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Room Manager
// ═══════════════════════════════════════════════════════════════

import { GameMode, generateRoomId } from "@polymer/shared";
import { Room } from "./Room.js";
import { SERVER_CONFIG } from "../config.js";

export class RoomManager {
  private rooms = new Map<string, Room>();

  createRoom(gameMode: GameMode = GameMode.FFA): Room {
    if (this.rooms.size >= SERVER_CONFIG.MAX_ROOMS) {
      throw new Error("Maximum number of rooms reached");
    }

    let id: string;
    do {
      id = generateRoomId();
    } while (this.rooms.has(id));

    const room = new Room(id, gameMode);
    this.rooms.set(id, room);
    console.log(`[RoomManager] Room ${id} created (${gameMode})`);
    return room;
  }

  getRoom(id: string): Room | undefined {
    return this.rooms.get(id);
  }

  removeRoom(id: string): void {
    const room = this.rooms.get(id);
    if (room) {
      room.destroy();
      this.rooms.delete(id);
      console.log(`[RoomManager] Room ${id} removed`);
    }
  }

  /** Remove empty rooms that have no players */
  cleanup(): void {
    for (const [id, room] of this.rooms) {
      if (room.playerCount === 0) {
        this.removeRoom(id);
      }
    }
  }

  getRoomList(): { id: string; players: number; maxPlayers: number; gameMode: GameMode; started: boolean }[] {
    return Array.from(this.rooms.values()).map((r) => ({
      id: r.id,
      players: r.playerCount,
      maxPlayers: r.maxPlayers,
      gameMode: r.gameMode,
      started: r.isStarted,
    }));
  }

  /** Find an available room with matching game mode that hasn't started */
  findAvailableRoom(gameMode?: GameMode): Room | undefined {
    for (const room of this.rooms.values()) {
      if (room.isStarted) continue;
      if (room.playerCount >= room.maxPlayers) continue;
      if (gameMode && room.gameMode !== gameMode) continue;
      return room;
    }
    return undefined;
  }
}
