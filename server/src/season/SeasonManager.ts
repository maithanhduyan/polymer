// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Season & Battle Pass System
// ═══════════════════════════════════════════════════════════════
//
// Drives long-term engagement via:
// - Seasonal progression with XP and levels
// - Free + Premium reward tracks
// - Daily & weekly rotating challenges
// - XP earned from gameplay actions
// ═══════════════════════════════════════════════════════════════

import {
  ChallengeType,
  ItemRarity,
  RewardType,
  type Challenge,
  type PlayerSeasonProgress,
  type RewardItem,
  type Season,
  type SeasonReward,
} from "@polymer/shared";

// ── Constants ──

const XP_PER_LEVEL = 1000;
const MAX_SEASON_LEVEL = 100;
const DAILY_CHALLENGE_COUNT = 3;
const WEEKLY_CHALLENGE_COUNT = 3;
const DAILY_RESET_HOUR_UTC = 0; // midnight UTC
const WEEKLY_RESET_DAY = 1; // Monday

// ── XP Rewards for gameplay actions ──

export const XP_REWARDS = {
  WIN_GAME: 300,
  LOSE_GAME: 100,
  KILL_UNIT: 10,
  KILL_BUILDING: 25,
  BUILD_STRUCTURE: 15,
  COLLECT_RESOURCES_100: 5, // per 100 resources
  USE_SUPER_WEAPON: 50,
  FORM_ALLIANCE: 20,
  SURVIVE_5_MIN: 30,
  FIRST_WIN_OF_DAY: 500, // bonus
} as const;

// ── Challenge Templates ──

interface ChallengeTemplate {
  type: ChallengeType;
  description: string;
  targetRange: [number, number]; // [min, max] for random target
  xpRewardRange: [number, number];
  isDaily: boolean; // false = weekly
}

const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  { type: ChallengeType.KILL_UNITS, description: "Eliminate {n} enemy units", targetRange: [5, 20], xpRewardRange: [100, 300], isDaily: true },
  { type: ChallengeType.WIN_GAMES, description: "Win {n} matches", targetRange: [1, 3], xpRewardRange: [200, 500], isDaily: true },
  { type: ChallengeType.BUILD_STRUCTURES, description: "Build {n} structures", targetRange: [3, 10], xpRewardRange: [75, 200], isDaily: true },
  { type: ChallengeType.COLLECT_RESOURCES, description: "Collect {n} Plastic", targetRange: [500, 2000], xpRewardRange: [100, 250], isDaily: true },
  { type: ChallengeType.TRAIN_UNITS, description: "Train {n} units", targetRange: [5, 15], xpRewardRange: [75, 200], isDaily: true },
  { type: ChallengeType.REFINE_ELECTRIC, description: "Refine {n} Electric", targetRange: [50, 200], xpRewardRange: [100, 250], isDaily: true },
  // Weekly challenges (harder)
  { type: ChallengeType.WIN_GAMES, description: "Win {n} matches this week", targetRange: [5, 15], xpRewardRange: [500, 1500], isDaily: false },
  { type: ChallengeType.KILL_UNITS, description: "Eliminate {n} enemy units this week", targetRange: [50, 150], xpRewardRange: [400, 1000], isDaily: false },
  { type: ChallengeType.DESTROY_BUILDINGS, description: "Destroy {n} enemy buildings this week", targetRange: [10, 30], xpRewardRange: [400, 800], isDaily: false },
  { type: ChallengeType.USE_SUPER_WEAPON, description: "Fire {n} super weapons this week", targetRange: [3, 10], xpRewardRange: [300, 700], isDaily: false },
  { type: ChallengeType.PLAY_GAME_MODE, description: "Play {n} matches in any game mode", targetRange: [10, 25], xpRewardRange: [500, 1200], isDaily: false },
  { type: ChallengeType.SURVIVE_MINUTES, description: "Survive a total of {n} minutes", targetRange: [30, 90], xpRewardRange: [300, 800], isDaily: false },
  { type: ChallengeType.FORM_ALLIANCE, description: "Form {n} alliances this week", targetRange: [3, 8], xpRewardRange: [200, 500], isDaily: false },
];

// ── Season Definition ──

function generateSeasonRewards(): SeasonReward[] {
  const rewards: SeasonReward[] = [];
  for (let tier = 1; tier <= MAX_SEASON_LEVEL; tier++) {
    // Free track
    rewards.push({
      tier,
      xpRequired: tier * XP_PER_LEVEL,
      reward: generateReward(tier, false),
      isPremium: false,
    });
    // Premium track (every 5 levels)
    if (tier % 5 === 0) {
      rewards.push({
        tier,
        xpRequired: tier * XP_PER_LEVEL,
        reward: generateReward(tier, true),
        isPremium: true,
      });
    }
  }
  return rewards;
}

function generateReward(tier: number, isPremium: boolean): RewardItem {
  const rarity = getRarityForTier(tier, isPremium);
  const types = isPremium
    ? [RewardType.UNIT_SKIN, RewardType.BUILDING_SKIN, RewardType.BANNER, RewardType.EMOTE]
    : [RewardType.TITLE, RewardType.AVATAR, RewardType.XP_BOOST, RewardType.EMOTE];
  const type = types[tier % types.length];

  return {
    type,
    id: `season_reward_t${tier}_${isPremium ? "p" : "f"}`,
    name: `${rarity.charAt(0).toUpperCase() + rarity.slice(1)} ${type.replace("_", " ")} #${tier}`,
    description: `Season reward for reaching level ${tier}`,
    rarity,
  };
}

function getRarityForTier(tier: number, isPremium: boolean): ItemRarity {
  if (tier >= 90 || (isPremium && tier >= 70)) return ItemRarity.LEGENDARY;
  if (tier >= 60 || (isPremium && tier >= 40)) return ItemRarity.EPIC;
  if (tier >= 30 || (isPremium && tier >= 20)) return ItemRarity.RARE;
  if (tier >= 10) return ItemRarity.UNCOMMON;
  return ItemRarity.COMMON;
}

// ── Season Manager ──

export class SeasonManager {
  private currentSeason: Season;
  private playerProgress = new Map<string, PlayerSeasonProgress>(); // accountId → progress
  private nextChallengeId = 1;

  constructor() {
    const now = new Date();
    const seasonEnd = new Date(now);
    seasonEnd.setDate(seasonEnd.getDate() + 90); // 90-day season

    this.currentSeason = {
      id: 1,
      name: "Season 1: Plastic Dawn",
      startDate: now.toISOString(),
      endDate: seasonEnd.toISOString(),
      isActive: true,
      rewardTiers: generateSeasonRewards(),
      totalXpRequired: MAX_SEASON_LEVEL * XP_PER_LEVEL,
    };

    console.log(`[Season] Season "${this.currentSeason.name}" active until ${seasonEnd.toLocaleDateString()}`);
  }

  // ── Public API ──

  getSeason(): Season {
    return this.currentSeason;
  }

  getPlayerProgress(accountId: string): PlayerSeasonProgress {
    if (!this.playerProgress.has(accountId)) {
      this.playerProgress.set(accountId, this.createDefaultProgress(accountId));
    }
    const progress = this.playerProgress.get(accountId)!;

    // Refresh expired challenges
    this.refreshChallenges(progress);
    return progress;
  }

  /**
   * Award XP to a player. Returns the amount of XP gained and new level.
   */
  awardXp(accountId: string, amount: number, _source: string): { xpGained: number; totalXp: number; newLevel: number } {
    const progress = this.getPlayerProgress(accountId);
    const prevLevel = progress.level;

    progress.xp += amount;
    progress.level = Math.min(Math.floor(progress.xp / XP_PER_LEVEL), MAX_SEASON_LEVEL);

    if (progress.level > prevLevel) {
      console.log(`[Season] ${accountId} leveled up: ${prevLevel} → ${progress.level}`);
    }

    return {
      xpGained: amount,
      totalXp: progress.xp,
      newLevel: progress.level,
    };
  }

  /**
   * Update challenge progress for a player. Returns completed challenges.
   */
  updateChallengeProgress(
    accountId: string,
    type: ChallengeType,
    amount: number,
  ): { completedChallenges: Challenge[]; xpGained: number } {
    const progress = this.getPlayerProgress(accountId);
    const completed: Challenge[] = [];
    let xpGained = 0;

    const allChallenges = [...progress.dailyChallenges, ...progress.weeklyChallenges];

    for (const challenge of allChallenges) {
      if (challenge.isCompleted) continue;
      if (challenge.type !== type) continue;

      challenge.progress = Math.min(challenge.progress + amount, challenge.target);

      if (challenge.progress >= challenge.target) {
        challenge.isCompleted = true;
        xpGained += challenge.xpReward;
        completed.push(challenge);
      }
    }

    if (xpGained > 0) {
      this.awardXp(accountId, xpGained, "challenge_completion");
    }

    return { completedChallenges: completed, xpGained };
  }

  /**
   * Claim a tier reward. Returns the reward item or null if not eligible.
   */
  claimReward(accountId: string, tier: number): RewardItem | null {
    const progress = this.getPlayerProgress(accountId);

    if (progress.level < tier) return null; // not high enough level
    if (progress.claimedRewards.includes(tier)) return null; // already claimed

    const reward = this.currentSeason.rewardTiers.find(
      (r) => r.tier === tier && (r.isPremium ? progress.hasBattlePass : true),
    );
    if (!reward) return null;

    progress.claimedRewards.push(tier);
    console.log(`[Season] ${accountId} claimed tier ${tier} reward: ${reward.reward.name}`);
    return reward.reward;
  }

  activateBattlePass(accountId: string): boolean {
    const progress = this.getPlayerProgress(accountId);
    if (progress.hasBattlePass) return false;
    progress.hasBattlePass = true;
    console.log(`[Season] ${accountId} activated Battle Pass`);
    return true;
  }

  // ── Internal ──

  private createDefaultProgress(_accountId: string): PlayerSeasonProgress {
    return {
      seasonId: this.currentSeason.id,
      xp: 0,
      level: 0,
      hasBattlePass: false,
      claimedRewards: [],
      dailyChallenges: this.generateChallenges(true),
      weeklyChallenges: this.generateChallenges(false),
    };
  }

  private generateChallenges(isDaily: boolean): Challenge[] {
    const templates = CHALLENGE_TEMPLATES.filter((t) => t.isDaily === isDaily);
    const count = isDaily ? DAILY_CHALLENGE_COUNT : WEEKLY_CHALLENGE_COUNT;
    const selected: Challenge[] = [];
    const usedTypes = new Set<ChallengeType>();

    // Shuffle and pick unique types
    const shuffled = [...templates].sort(() => Math.random() - 0.5);

    for (const tmpl of shuffled) {
      if (usedTypes.has(tmpl.type)) continue;
      if (selected.length >= count) break;

      const target = randomInRange(tmpl.targetRange[0], tmpl.targetRange[1]);
      const xpReward = randomInRange(tmpl.xpRewardRange[0], tmpl.xpRewardRange[1]);

      const now = new Date();
      const expiresAt = new Date(now);
      if (isDaily) {
        expiresAt.setUTCHours(24 + DAILY_RESET_HOUR_UTC, 0, 0, 0);
      } else {
        // Next Monday
        const daysUntilMonday = (WEEKLY_RESET_DAY - expiresAt.getUTCDay() + 7) % 7 || 7;
        expiresAt.setUTCDate(expiresAt.getUTCDate() + daysUntilMonday);
        expiresAt.setUTCHours(0, 0, 0, 0);
      }

      selected.push({
        id: `ch_${this.nextChallengeId++}`,
        description: tmpl.description.replace("{n}", String(target)),
        type: tmpl.type,
        target,
        progress: 0,
        xpReward,
        isCompleted: false,
        expiresAt: expiresAt.toISOString(),
      });
      usedTypes.add(tmpl.type);
    }

    return selected;
  }

  private refreshChallenges(progress: PlayerSeasonProgress): void {
    const now = Date.now();

    // Refresh expired daily challenges
    const needsDailyRefresh = progress.dailyChallenges.some(
      (c) => new Date(c.expiresAt).getTime() < now,
    );
    if (needsDailyRefresh) {
      progress.dailyChallenges = this.generateChallenges(true);
    }

    // Refresh expired weekly challenges
    const needsWeeklyRefresh = progress.weeklyChallenges.some(
      (c) => new Date(c.expiresAt).getTime() < now,
    );
    if (needsWeeklyRefresh) {
      progress.weeklyChallenges = this.generateChallenges(false);
    }
  }
}

function randomInRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ── Singleton ──

let instance: SeasonManager | null = null;

export function getSeasonManager(): SeasonManager {
  if (!instance) {
    instance = new SeasonManager();
  }
  return instance;
}
