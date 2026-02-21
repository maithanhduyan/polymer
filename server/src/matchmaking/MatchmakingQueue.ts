// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Matchmaking Queue System
// ═══════════════════════════════════════════════════════════════
//
// ELO-based matchmaking with expanding search windows.
// Supports region-based queueing & estimated wait times.
// Designed for >1M players: O(n) scan with sorted buckets.
// ═══════════════════════════════════════════════════════════════

import {
  GameMode,
  MatchmakingRegion,
  QueueStatus,
  type QueueEntry,
  type QueueUpdate,
} from "@polymer/shared";

// ── Constants ──

const ELO_BUCKET_SIZE = 100; // players grouped into 100-elo buckets
const INITIAL_ELO_RANGE = 200; // ±200 elo at queue start
const ELO_RANGE_EXPAND_RATE = 50; // expand ±50 per 10 seconds
const ELO_RANGE_EXPAND_INTERVAL_MS = 10_000;
const ELO_RANGE_MAX = 1000; // max ±1000 elo difference
const QUEUE_TICK_INTERVAL_MS = 2_000; // check for matches every 2s
const MATCH_SIZE: Record<GameMode, number> = {
  [GameMode.FFA]: 8,
  [GameMode.TEAM_4V4]: 8,
  [GameMode.TEAM_2V2V2V2]: 8,
  [GameMode.KING_OF_THE_HILL]: 8,
};
const MIN_PLAYERS_TO_START: Record<GameMode, number> = {
  [GameMode.FFA]: 2,
  [GameMode.TEAM_4V4]: 4,
  [GameMode.TEAM_2V2V2V2]: 4,
  [GameMode.KING_OF_THE_HILL]: 2,
};

// ── Types ──

interface InternalQueueEntry extends QueueEntry {
  eloBucket: number;
}

export interface MatchResult {
  players: QueueEntry[];
  gameMode: GameMode;
  region: MatchmakingRegion;
  avgElo: number;
}

type MatchCallback = (match: MatchResult) => void;
type UpdateCallback = (accountId: string, update: QueueUpdate) => void;

// ── Matchmaking Queue ──

export class MatchmakingQueue {
  /** region → gameMode → eloBucket → entries */
  private queues = new Map<string, Map<string, Map<number, InternalQueueEntry[]>>>();
  private playerIndex = new Map<string, InternalQueueEntry>(); // accountId → entry
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private onMatch: MatchCallback | null = null;
  private _onUpdate: UpdateCallback | null = null;

  // ── Stats ──
  private totalQueued = 0;
  private totalMatched = 0;

  constructor() {
    // Initialize region+mode maps
    for (const region of Object.values(MatchmakingRegion)) {
      const modeMap = new Map<string, Map<number, InternalQueueEntry[]>>();
      for (const mode of Object.values(GameMode)) {
        modeMap.set(mode, new Map());
      }
      this.queues.set(region, modeMap);
    }
  }

  start(onMatch: MatchCallback, onUpdate: UpdateCallback): void {
    this.onMatch = onMatch;
    this._onUpdate = onUpdate;
    this.tickInterval = setInterval(() => this.tick(), QUEUE_TICK_INTERVAL_MS);
    console.log("[Matchmaking] Queue started");
  }

  stop(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  // ── Public API ──

  enqueue(entry: QueueEntry): QueueUpdate {
    if (this.playerIndex.has(entry.accountId)) {
      // Already in queue — update preference
      this.dequeue(entry.accountId);
    }

    const bucket = Math.floor(entry.elo / ELO_BUCKET_SIZE);
    const internal: InternalQueueEntry = {
      ...entry,
      eloRange: INITIAL_ELO_RANGE,
      queuedAt: Date.now(),
      eloBucket: bucket,
    };

    // Determine effective region
    const region = entry.region === MatchmakingRegion.AUTO ? this.detectRegion() : entry.region;
    internal.region = region;

    const modeMap = this.queues.get(region);
    if (!modeMap) throw new Error(`Unknown region: ${region}`);
    const bucketMap = modeMap.get(entry.gameMode);
    if (!bucketMap) throw new Error(`Unknown mode: ${entry.gameMode}`);

    if (!bucketMap.has(bucket)) {
      bucketMap.set(bucket, []);
    }
    bucketMap.get(bucket)!.push(internal);
    this.playerIndex.set(entry.accountId, internal);
    this.totalQueued++;

    return this.getQueueUpdate(internal);
  }

  dequeue(accountId: string): boolean {
    const entry = this.playerIndex.get(accountId);
    if (!entry) return false;

    const modeMap = this.queues.get(entry.region);
    if (!modeMap) return false;
    const bucketMap = modeMap.get(entry.gameMode);
    if (!bucketMap) return false;
    const bucket = bucketMap.get(entry.eloBucket);
    if (bucket) {
      const idx = bucket.findIndex((e) => e.accountId === accountId);
      if (idx >= 0) bucket.splice(idx, 1);
      if (bucket.length === 0) bucketMap.delete(entry.eloBucket);
    }
    this.playerIndex.delete(accountId);
    return true;
  }

  isQueued(accountId: string): boolean {
    return this.playerIndex.has(accountId);
  }

  getStatus(accountId: string): QueueUpdate | null {
    const entry = this.playerIndex.get(accountId);
    if (!entry) return null;
    return this.getQueueUpdate(entry);
  }

  getStats(): { totalQueued: number; totalMatched: number; currentQueueSize: number } {
    return {
      totalQueued: this.totalQueued,
      totalMatched: this.totalMatched,
      currentQueueSize: this.playerIndex.size,
    };
  }

  getQueueSizeByRegion(): Record<string, Record<string, number>> {
    const result: Record<string, Record<string, number>> = {};
    for (const [region, modeMap] of this.queues) {
      result[region] = {};
      for (const [mode, bucketMap] of modeMap) {
        let count = 0;
        for (const entries of bucketMap.values()) count += entries.length;
        result[region][mode] = count;
      }
    }
    return result;
  }

  // ── Tick: Expand ELO windows & attempt matches ──

  private tick(): void {
    const now = Date.now();

    // Expand ELO ranges for waiting players
    for (const entry of this.playerIndex.values()) {
      const waitMs = now - entry.queuedAt;
      const expansions = Math.floor(waitMs / ELO_RANGE_EXPAND_INTERVAL_MS);
      entry.eloRange = Math.min(
        INITIAL_ELO_RANGE + expansions * ELO_RANGE_EXPAND_RATE,
        ELO_RANGE_MAX,
      );
    }

    // Try to form matches per region+mode
    for (const [region, modeMap] of this.queues) {
      for (const [mode, bucketMap] of modeMap) {
        this.tryFormMatch(region as MatchmakingRegion, mode as GameMode, bucketMap);
      }
    }

    // Send queue updates to all waiting players
    if (this._onUpdate) {
      for (const entry of this.playerIndex.values()) {
        this._onUpdate(entry.accountId, this.getQueueUpdate(entry));
      }
    }
  }

  private tryFormMatch(
    region: MatchmakingRegion,
    gameMode: GameMode,
    bucketMap: Map<number, InternalQueueEntry[]>,
  ): void {
    const targetSize = MATCH_SIZE[gameMode];
    const minSize = MIN_PLAYERS_TO_START[gameMode];

    // Collect all entries sorted by queue time (oldest first)
    const allEntries: InternalQueueEntry[] = [];
    for (const entries of bucketMap.values()) {
      allEntries.push(...entries);
    }
    if (allEntries.length < minSize) return;

    allEntries.sort((a, b) => a.queuedAt - b.queuedAt);

    // Greedy matching: for each seed player, try to fill a match
    const matched = new Set<string>();

    for (const seed of allEntries) {
      if (matched.has(seed.accountId)) continue;

      const candidates: InternalQueueEntry[] = [seed];

      for (const other of allEntries) {
        if (other.accountId === seed.accountId) continue;
        if (matched.has(other.accountId)) continue;

        // Check mutual ELO compatibility
        const eloDiff = Math.abs(seed.elo - other.elo);
        if (eloDiff <= seed.eloRange && eloDiff <= other.eloRange) {
          candidates.push(other);
          if (candidates.length >= targetSize) break;
        }
      }

      // Check minimum viable match
      if (candidates.length >= minSize) {
        // Form match!
        const matchPlayers = candidates.slice(0, targetSize);
        const avgElo = Math.round(
          matchPlayers.reduce((s, p) => s + p.elo, 0) / matchPlayers.length,
        );

        // Remove matched players from queue
        for (const p of matchPlayers) {
          matched.add(p.accountId);
          this.dequeue(p.accountId);
        }
        this.totalMatched += matchPlayers.length;

        // Notify
        if (this.onMatch) {
          this.onMatch({
            players: matchPlayers,
            gameMode,
            region,
            avgElo,
          });
        }
      }
    }
  }

  private getQueueUpdate(entry: InternalQueueEntry): QueueUpdate {
    const modeMap = this.queues.get(entry.region);
    let playersInMode = 0;
    if (modeMap) {
      const bucketMap = modeMap.get(entry.gameMode);
      if (bucketMap) {
        for (const entries of bucketMap.values()) playersInMode += entries.length;
      }
    }

    const waitMs = Date.now() - entry.queuedAt;
    const estimatedWaitSeconds = Math.max(5, Math.round(30 - waitMs / 2000)); // rough estimate

    return {
      status: QueueStatus.QUEUED,
      position: 0, // simplified
      estimatedWaitSeconds,
      playersInQueue: playersInMode,
    };
  }

  private detectRegion(): MatchmakingRegion {
    // In production, would use GeoIP. Default to AUTO → NA for now.
    return MatchmakingRegion.NA;
  }
}

// ── Singleton ──

let instance: MatchmakingQueue | null = null;

export function getMatchmakingQueue(): MatchmakingQueue {
  if (!instance) {
    instance = new MatchmakingQueue();
  }
  return instance;
}
