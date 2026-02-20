// ═══════════════════════════════════════════════════════════════
// Polymer Wars — ELO Rating System
// ═══════════════════════════════════════════════════════════════
//
// Standard Elo implementation adapted for multiplayer (2-8 players).
// In FFA, each player is compared against every other player.
// In team modes, each team's average ELO is compared.
// ═══════════════════════════════════════════════════════════════

import { BALANCE } from "@polymer/shared";
import { getDatabase } from "../db/Database.js";

// ── Core ELO Calculation ──

/**
 * Calculate expected score of player A against player B.
 * Returns a value between 0 and 1.
 */
function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

/**
 * Get K-factor based on number of games played.
 * New players have higher K for faster convergence.
 */
function getKFactor(gamesPlayed: number): number {
  return gamesPlayed < BALANCE.ELO_NEW_PLAYER_THRESHOLD
    ? BALANCE.ELO_K_FACTOR_NEW_PLAYER
    : BALANCE.ELO_K_FACTOR;
}

// ── Multiplayer ELO ──

export interface EloPlayer {
  accountId: string;
  currentElo: number;
  gamesPlayed: number;
  placement: number; // 1 = winner, higher = worse
  teamId: number | null;
}

export interface EloResult {
  accountId: string;
  eloBefore: number;
  eloAfter: number;
  eloChange: number;
}

/**
 * Calculate ELO changes for a completed FFA match.
 * Each player is compared pairwise against every other player.
 * A player "wins" against those placed below them and "loses" against those above.
 */
export function calculateFfaElo(players: EloPlayer[]): EloResult[] {
  const results: EloResult[] = [];
  const n = players.length;

  for (const player of players) {
    const k = getKFactor(player.gamesPlayed);
    let totalExpected = 0;
    let totalActual = 0;

    for (const opponent of players) {
      if (opponent.accountId === player.accountId) continue;

      const expected = expectedScore(player.currentElo, opponent.currentElo);
      totalExpected += expected;

      // Actual score: 1 if player placed higher (lower number), 0.5 if tied, 0 if lower
      if (player.placement < opponent.placement) {
        totalActual += 1;
      } else if (player.placement === opponent.placement) {
        totalActual += 0.5;
      }
      // else: 0
    }

    // Scale K-factor by number of opponents for consistency
    const scaledK = k / (n - 1);
    const eloChange = Math.round(scaledK * (totalActual - totalExpected) * (n - 1));
    const newElo = Math.max(BALANCE.ELO_MIN_RATING, player.currentElo + eloChange);

    results.push({
      accountId: player.accountId,
      eloBefore: player.currentElo,
      eloAfter: newElo,
      eloChange: newElo - player.currentElo,
    });
  }

  return results;
}

/**
 * Calculate ELO changes for a team-based match.
 * Uses average team ELO for the pairwise comparison.
 * All members of a team get the same ELO change direction,
 * but individual K-factors determine magnitude.
 */
export function calculateTeamElo(players: EloPlayer[], winningTeamId: number | null): EloResult[] {
  // Group by team
  const teams = new Map<number, EloPlayer[]>();
  for (const p of players) {
    if (p.teamId == null) continue;
    const team = teams.get(p.teamId) ?? [];
    team.push(p);
    teams.set(p.teamId, team);
  }

  const teamAvgElo = new Map<number, number>();
  for (const [tid, members] of teams) {
    const avg = members.reduce((sum, m) => sum + m.currentElo, 0) / members.length;
    teamAvgElo.set(tid, avg);
  }

  const results: EloResult[] = [];
  const teamIds = Array.from(teams.keys());

  for (const [tid, members] of teams) {
    const teamElo = teamAvgElo.get(tid)!;

    for (const player of members) {
      const k = getKFactor(player.gamesPlayed);
      let totalExpected = 0;
      let totalActual = 0;

      for (const otherTid of teamIds) {
        if (otherTid === tid) continue;
        const otherElo = teamAvgElo.get(otherTid)!;
        totalExpected += expectedScore(teamElo, otherElo);

        // Did this team beat the other team?
        if (winningTeamId === tid) {
          totalActual += 1;
        } else if (winningTeamId === null) {
          totalActual += 0.5; // draw
        }
        // else: 0 (lost)
      }

      const numOpponentTeams = teamIds.length - 1;
      const scaledK = numOpponentTeams > 0 ? k / numOpponentTeams : k;
      const eloChange = Math.round(scaledK * (totalActual - totalExpected) * numOpponentTeams);
      const newElo = Math.max(BALANCE.ELO_MIN_RATING, player.currentElo + eloChange);

      results.push({
        accountId: player.accountId,
        eloBefore: player.currentElo,
        eloAfter: newElo,
        eloChange: newElo - player.currentElo,
      });
    }
  }

  return results;
}

/**
 * Apply ELO results to the database.
 */
export async function applyEloResults(results: EloResult[]): Promise<void> {
  const db = getDatabase();
  for (const result of results) {
    await db.updateElo(result.accountId, result.eloAfter);
  }
  console.log(`[ELO] Updated ratings for ${results.length} players`);
}
