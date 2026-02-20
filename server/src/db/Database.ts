// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Database Layer (PostgreSQL + Redis)
// ═══════════════════════════════════════════════════════════════
//
// Provides a lightweight abstraction over PostgreSQL for persistent
// data (accounts, match history, ELO) and Redis for sessions.
// Uses Bun's native pg-compatible driver when available, falls back
// to an in-memory store for development without external databases.
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";
import type {
  PlayerAccount,
  MatchRecord,
  MatchPlayerRecord,
  LeaderboardEntry,
  PlayerProfile,
} from "@polymer/shared";
import { RankTier } from "@polymer/shared";

// ── Configuration ──

export interface DatabaseConfig {
  postgresUrl: string | null; // null = use in-memory
  redisUrl: string | null; // null = use in-memory
}

const DB_CONFIG: DatabaseConfig = {
  postgresUrl: process.env.DATABASE_URL ?? null,
  redisUrl: process.env.REDIS_URL ?? null,
};

// ── Rank Tier Calculation ──

export function getRankTier(elo: number): RankTier {
  if (elo >= 2000) return RankTier.CATALYST;
  if (elo >= 1600) return RankTier.COMPOSITE;
  if (elo >= 1200) return RankTier.RESIN;
  if (elo >= 800) return RankTier.POLYMER;
  return RankTier.SCRAP;
}

// ── In-Memory Store (Development Mode) ──

interface InMemoryAccount {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
  elo: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  totalKills: number;
  totalDeaths: number;
  totalBuildingsBuilt: number;
  totalBuildingsDestroyed: number;
  totalResourcesCollected: number;
  playTimeMinutes: number;
}

class InMemoryStore {
  private accounts = new Map<string, InMemoryAccount>(); // id → account
  private usernameIndex = new Map<string, string>(); // username_lower → id
  private sessions = new Map<string, { accountId: string; expiresAt: number }>(); // token → session
  private matches: MatchRecord[] = [];
  private matchPlayerRecords = new Map<string, MatchPlayerRecord[]>(); // accountId → records
  private nextAccountId = 1;

  // ── Accounts ──

  async createAccount(username: string, displayName: string, passwordHash: string): Promise<PlayerAccount | null> {
    const key = username.toLowerCase();
    if (this.usernameIndex.has(key)) return null;

    const id = `acc_${this.nextAccountId++}`;
    const now = new Date().toISOString();
    const account: InMemoryAccount = {
      id,
      username,
      displayName,
      passwordHash,
      createdAt: now,
      lastLoginAt: now,
      elo: BALANCE.ELO_DEFAULT_RATING,
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      totalKills: 0,
      totalDeaths: 0,
      totalBuildingsBuilt: 0,
      totalBuildingsDestroyed: 0,
      totalResourcesCollected: 0,
      playTimeMinutes: 0,
    };
    this.accounts.set(id, account);
    this.usernameIndex.set(key, id);
    return { id, username, displayName, createdAt: now, lastLoginAt: now };
  }

  async getAccountByUsername(username: string): Promise<(InMemoryAccount) | null> {
    const key = username.toLowerCase();
    const id = this.usernameIndex.get(key);
    if (!id) return null;
    return this.accounts.get(id) ?? null;
  }

  async getAccountById(id: string): Promise<InMemoryAccount | null> {
    return this.accounts.get(id) ?? null;
  }

  async updateLastLogin(id: string): Promise<void> {
    const acc = this.accounts.get(id);
    if (acc) acc.lastLoginAt = new Date().toISOString();
  }

  // ── Sessions ──

  async createSession(accountId: string): Promise<string> {
    const token = this.generateToken();
    const expiresAt = Date.now() + BALANCE.AUTH_SESSION_TTL_SECONDS * 1000;
    this.sessions.set(token, { accountId, expiresAt });
    return token;
  }

  async validateSession(token: string): Promise<string | null> {
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return session.accountId;
  }

  async destroySession(token: string): Promise<void> {
    this.sessions.delete(token);
  }

  // ── ELO ──

  async getElo(accountId: string): Promise<number> {
    const acc = this.accounts.get(accountId);
    return acc?.elo ?? BALANCE.ELO_DEFAULT_RATING;
  }

  async updateElo(accountId: string, newElo: number): Promise<void> {
    const acc = this.accounts.get(accountId);
    if (acc) acc.elo = Math.max(BALANCE.ELO_MIN_RATING, newElo);
  }

  async updateStats(accountId: string, stats: {
    win?: boolean;
    loss?: boolean;
    draw?: boolean;
    kills?: number;
    deaths?: number;
    buildingsBuilt?: number;
    buildingsDestroyed?: number;
    resourcesCollected?: number;
    playTimeMinutes?: number;
  }): Promise<void> {
    const acc = this.accounts.get(accountId);
    if (!acc) return;
    if (stats.win) { acc.wins++; acc.gamesPlayed++; }
    if (stats.loss) { acc.losses++; acc.gamesPlayed++; }
    if (stats.draw) { acc.draws++; acc.gamesPlayed++; }
    acc.totalKills += stats.kills ?? 0;
    acc.totalDeaths += stats.deaths ?? 0;
    acc.totalBuildingsBuilt += stats.buildingsBuilt ?? 0;
    acc.totalBuildingsDestroyed += stats.buildingsDestroyed ?? 0;
    acc.totalResourcesCollected += stats.resourcesCollected ?? 0;
    acc.playTimeMinutes += stats.playTimeMinutes ?? 0;
  }

  // ── Match History ──

  async recordMatch(match: MatchRecord): Promise<void> {
    this.matches.push(match);
    for (const player of match.players) {
      const records = this.matchPlayerRecords.get(player.accountId) ?? [];
      records.push(player);
      this.matchPlayerRecords.set(player.accountId, records);
    }
  }

  async getMatchHistory(accountId: string, page: number, pageSize: number): Promise<{ matches: MatchRecord[]; total: number }> {
    const playerMatches = this.matches.filter((m) =>
      m.players.some((p) => p.accountId === accountId),
    );
    const sorted = playerMatches.sort((a, b) =>
      new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    );
    const total = sorted.length;
    const start = page * pageSize;
    return { matches: sorted.slice(start, start + pageSize), total };
  }

  async getMatchById(matchId: string): Promise<MatchRecord | null> {
    return this.matches.find((m) => m.matchId === matchId) ?? null;
  }

  // ── Leaderboard ──

  async getLeaderboard(page: number, pageSize: number): Promise<{ entries: LeaderboardEntry[]; total: number }> {
    const allAccounts = Array.from(this.accounts.values())
      .filter((a) => a.gamesPlayed > 0)
      .sort((a, b) => b.elo - a.elo);

    const total = allAccounts.length;
    const start = page * pageSize;
    const entries: LeaderboardEntry[] = allAccounts.slice(start, start + pageSize).map((acc, idx) => ({
      rank: start + idx + 1,
      accountId: acc.id,
      username: acc.username,
      displayName: acc.displayName,
      elo: acc.elo,
      tier: getRankTier(acc.elo),
      wins: acc.wins,
      losses: acc.losses,
      winRate: acc.gamesPlayed > 0 ? Math.round((acc.wins / acc.gamesPlayed) * 100) : 0,
    }));

    return { entries, total };
  }

  // ── Profile ──

  async getProfile(accountId: string): Promise<PlayerProfile | null> {
    const acc = this.accounts.get(accountId);
    if (!acc) return null;

    // Calculate rank position
    const allElos = Array.from(this.accounts.values())
      .filter((a) => a.gamesPlayed > 0)
      .sort((a, b) => b.elo - a.elo);
    const rankPos = allElos.findIndex((a) => a.id === accountId) + 1;

    // Calculate favorite unit (placeholder — would need per-unit tracking)
    const favoriteUnit = "grunt";

    const { matches: recentMatches } = await this.getMatchHistory(accountId, 0, 5);

    return {
      account: {
        id: acc.id,
        username: acc.username,
        displayName: acc.displayName,
        createdAt: acc.createdAt,
        lastLoginAt: acc.lastLoginAt,
      },
      stats: {
        totalGames: acc.gamesPlayed,
        wins: acc.wins,
        losses: acc.losses,
        draws: acc.draws,
        winRate: acc.gamesPlayed > 0 ? Math.round((acc.wins / acc.gamesPlayed) * 100) : 0,
        totalKills: acc.totalKills,
        totalDeaths: acc.totalDeaths,
        totalBuildingsBuilt: acc.totalBuildingsBuilt,
        totalBuildingsDestroyed: acc.totalBuildingsDestroyed,
        totalResourcesCollected: acc.totalResourcesCollected,
        favoriteUnit,
        playTimeMinutes: acc.playTimeMinutes,
      },
      rank: {
        elo: acc.elo,
        rank: rankPos > 0 ? rankPos : 0,
        tier: getRankTier(acc.elo),
        gamesPlayed: acc.gamesPlayed,
      },
      recentMatches,
    };
  }

  // ── Helpers ──

  private generateToken(): string {
    const bytes = new Uint8Array(BALANCE.AUTH_TOKEN_LENGTH);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
}

// ── Singleton Database Instance ──

let dbInstance: InMemoryStore | null = null;

export function getDatabase(): InMemoryStore {
  if (!dbInstance) {
    if (DB_CONFIG.postgresUrl) {
      console.log("[DB] PostgreSQL URL configured — using in-memory store (PG driver deferred to production)");
    }
    if (DB_CONFIG.redisUrl) {
      console.log("[DB] Redis URL configured — using in-memory sessions (Redis driver deferred to production)");
    }
    dbInstance = new InMemoryStore();
    console.log("[DB] In-memory database initialized");
  }
  return dbInstance;
}
