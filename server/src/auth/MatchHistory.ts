// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Match History System
// ═══════════════════════════════════════════════════════════════

import { GameMode, type MatchRecord, type MatchPlayerRecord } from "@polymer/shared";
import { getDatabase } from "../db/Database.js";
import {
  calculateFfaElo,
  calculateTeamElo,
  applyEloResults,
  type EloPlayer,
} from "./EloSystem.js";
import { nextEntityId } from "../utils/IdGenerator.js";

const matchIdGen = { next: () => nextEntityId() };

export interface MatchEndData {
  gameMode: GameMode;
  startedAt: Date;
  endedAt: Date;
  winnerId: number; // in-game player id
  winnerTeamId: number | null;
  players: MatchEndPlayerData[];
}

export interface MatchEndPlayerData {
  inGameId: number; // in-game player id
  accountId: string | null; // null if anonymous
  username: string;
  teamId: number | null;
  placement: number;
  kills: number;
  deaths: number;
  buildingsBuilt: number;
  buildingsDestroyed: number;
  resourcesCollected: number;
}

/**
 * Record a completed match, calculate ELO changes, update stats.
 */
export async function recordMatchResult(data: MatchEndData): Promise<MatchRecord | null> {
  const db = getDatabase();

  // Filter to authenticated players only for ELO
  const authenticatedPlayers = data.players.filter((p) => p.accountId !== null);
  if (authenticatedPlayers.length === 0) {
    console.log("[MatchHistory] No authenticated players — skipping record");
    return null;
  }

  const durationSeconds = Math.floor((data.endedAt.getTime() - data.startedAt.getTime()) / 1000);
  const matchId = `match_${matchIdGen.next()}`;

  // Prepare ELO calculation
  const eloPlayers: EloPlayer[] = [];
  for (const p of authenticatedPlayers) {
    const elo = await db.getElo(p.accountId!);
    const acc = await db.getAccountById(p.accountId!);
    eloPlayers.push({
      accountId: p.accountId!,
      currentElo: elo,
      gamesPlayed: acc?.gamesPlayed ?? 0,
      placement: p.placement,
      teamId: p.teamId,
    });
  }

  // Calculate ELO changes
  const isTeamMode = data.gameMode === GameMode.TEAM_4V4 || data.gameMode === GameMode.TEAM_2V2V2V2;
  const eloResults = isTeamMode
    ? calculateTeamElo(eloPlayers, data.winnerTeamId)
    : calculateFfaElo(eloPlayers);

  // Build match player records
  const matchPlayers: MatchPlayerRecord[] = authenticatedPlayers.map((p) => {
    const eloResult = eloResults.find((r) => r.accountId === p.accountId);
    return {
      accountId: p.accountId!,
      username: p.username,
      teamId: p.teamId,
      placement: p.placement,
      kills: p.kills,
      deaths: p.deaths,
      buildingsBuilt: p.buildingsBuilt,
      buildingsDestroyed: p.buildingsDestroyed,
      resourcesCollected: p.resourcesCollected,
      eloChange: eloResult?.eloChange ?? 0,
      eloBefore: eloResult?.eloBefore ?? 0,
      eloAfter: eloResult?.eloAfter ?? 0,
    };
  });

  // Find winner account id
  const winnerPlayer = data.players.find((p) => p.inGameId === data.winnerId);
  const winnerAccountId = winnerPlayer?.accountId ?? null;

  const matchRecord: MatchRecord = {
    matchId,
    gameMode: data.gameMode,
    startedAt: data.startedAt.toISOString(),
    endedAt: data.endedAt.toISOString(),
    durationSeconds,
    players: matchPlayers,
    winnerId: winnerAccountId,
    winnerTeamId: data.winnerTeamId,
  };

  // Persist
  await db.recordMatch(matchRecord);
  await applyEloResults(eloResults);

  // Update per-player stats
  for (const p of authenticatedPlayers) {
    const isWinner = isTeamMode
      ? (p.teamId === data.winnerTeamId)
      : (p.inGameId === data.winnerId);

    const playMinutes = Math.floor(durationSeconds / 60);

    await db.updateStats(p.accountId!, {
      win: isWinner,
      loss: !isWinner,
      kills: p.kills,
      deaths: p.deaths,
      buildingsBuilt: p.buildingsBuilt,
      buildingsDestroyed: p.buildingsDestroyed,
      resourcesCollected: p.resourcesCollected,
      playTimeMinutes: playMinutes,
    });
  }

  console.log(`[MatchHistory] Recorded match ${matchId} (${data.gameMode}, ${durationSeconds}s, ${authenticatedPlayers.length} players)`);
  return matchRecord;
}
