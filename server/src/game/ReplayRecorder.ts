// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Replay Recorder (Phase 6: Deterministic Replay)
// ═══════════════════════════════════════════════════════════════
//
// Records all player commands per tick along with the initial
// game seed so the entire match can be replayed deterministically.
// Uses FixedMath + SeededRNG for bit-exact reproduction.
// ═══════════════════════════════════════════════════════════════

import type { ClientMessage } from "@polymer/shared";
import type { GameMode, FactionId } from "@polymer/shared";

// ── Replay data structures ──

export interface ReplayHeader {
  version: number; // replay format version
  matchId: string;
  gameMode: GameMode;
  mapSeed: number;
  tickRate: number;
  startedAt: string; // ISO 8601
  players: ReplayPlayerInfo[];
}

export interface ReplayPlayerInfo {
  id: number;
  name: string;
  factionId: FactionId | null;
  teamId?: number;
  accountId: string | null;
}

export interface ReplayCommand {
  tick: number;
  playerId: number;
  command: ClientMessage;
}

export interface ReplayData {
  header: ReplayHeader;
  commands: ReplayCommand[];
  endTick: number;
  winnerId: number | null;
}

// ── Replay Recorder class ──

const REPLAY_VERSION = 1;

export class ReplayRecorder {
  private header: ReplayHeader;
  private commands: ReplayCommand[] = [];
  private isRecording = false;
  private endTick = 0;
  private winnerId: number | null = null;

  constructor(
    matchId: string,
    gameMode: GameMode,
    mapSeed: number,
    tickRate: number,
    players: ReplayPlayerInfo[],
  ) {
    this.header = {
      version: REPLAY_VERSION,
      matchId,
      gameMode,
      mapSeed,
      tickRate,
      startedAt: new Date().toISOString(),
      players,
    };
  }

  /** Start recording commands */
  start(): void {
    this.isRecording = true;
    console.log(`[ReplayRecorder] Recording match ${this.header.matchId}`);
  }

  /** Record a player command at a given tick */
  recordCommand(tick: number, playerId: number, command: ClientMessage): void {
    if (!this.isRecording) return;
    this.commands.push({ tick, playerId, command });
  }

  /** Stop recording and finalize the replay */
  stop(endTick: number, winnerId: number | null): ReplayData {
    this.isRecording = false;
    this.endTick = endTick;
    this.winnerId = winnerId;

    const replay: ReplayData = {
      header: this.header,
      commands: this.commands,
      endTick: this.endTick,
      winnerId: this.winnerId,
    };

    console.log(
      `[ReplayRecorder] Match ${this.header.matchId} recorded: ` +
      `${this.commands.length} commands over ${endTick} ticks`,
    );

    return replay;
  }

  /** Check if currently recording */
  get recording(): boolean {
    return this.isRecording;
  }

  /** Get current command count */
  get commandCount(): number {
    return this.commands.length;
  }

  /** Serialize replay to JSON string (for storage/transport) */
  static serialize(replay: ReplayData): string {
    return JSON.stringify(replay);
  }

  /** Deserialize replay from JSON string */
  static deserialize(json: string): ReplayData {
    const data = JSON.parse(json) as ReplayData;
    if (data.header.version !== REPLAY_VERSION) {
      console.warn(
        `[ReplayRecorder] Replay version mismatch: expected ${REPLAY_VERSION}, got ${data.header.version}`,
      );
    }
    return data;
  }

  /** Compress replay using Bun's gzip (returns Buffer) */
  static async compress(replay: ReplayData): Promise<Uint8Array> {
    const json = ReplayRecorder.serialize(replay);
    const encoder = new TextEncoder();
    const data = encoder.encode(json);
    return Bun.gzipSync(data);
  }

  /** Decompress replay from gzip buffer */
  static async decompress(buffer: Uint8Array): Promise<ReplayData> {
    const decompressed = Bun.gunzipSync(new Uint8Array(buffer.buffer) as Uint8Array<ArrayBuffer>);
    const decoder = new TextDecoder();
    const json = decoder.decode(decompressed);
    return ReplayRecorder.deserialize(json);
  }
}
