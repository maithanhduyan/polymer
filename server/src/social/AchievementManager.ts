// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Achievement System
// ═══════════════════════════════════════════════════════════════
//
// Completionist engagement: tracked milestones, progressive unlock,
// tiered achievements. Integrates with Season XP for rewards.
// ═══════════════════════════════════════════════════════════════

import {
  AchievementCategory,
  ItemRarity,
  type Achievement,
  type PlayerAchievement,
} from "@polymer/shared";

// ── Achievement Definitions ──

const ACHIEVEMENTS: Achievement[] = [
  // ── Combat ──
  { id: "first_blood", name: "First Blood", description: "Eliminate your first enemy unit", icon: "🗡️", category: AchievementCategory.COMBAT, rarity: ItemRarity.COMMON, xpReward: 50, isSecret: false },
  { id: "kill_10", name: "Getting Warmed Up", description: "Eliminate 10 enemy units in a single match", icon: "🔥", category: AchievementCategory.COMBAT, rarity: ItemRarity.UNCOMMON, xpReward: 100, isSecret: false },
  { id: "kill_50_match", name: "One-Army", description: "Eliminate 50 enemy units in a single match", icon: "💀", category: AchievementCategory.COMBAT, rarity: ItemRarity.EPIC, xpReward: 500, isSecret: false },
  { id: "kill_1000_total", name: "Warmonger", description: "Eliminate 1,000 enemy units total", icon: "☠️", category: AchievementCategory.COMBAT, rarity: ItemRarity.LEGENDARY, xpReward: 2000, isSecret: false },
  { id: "legendary_unit", name: "Living Legend", description: "Have a unit reach Legendary veterancy", icon: "⭐", category: AchievementCategory.COMBAT, rarity: ItemRarity.RARE, xpReward: 300, isSecret: false },
  { id: "super_weapon_kill", name: "Nuclear Option", description: "Eliminate 5+ units with a single super weapon", icon: "💣", category: AchievementCategory.COMBAT, rarity: ItemRarity.EPIC, xpReward: 400, isSecret: false },
  { id: "bomber_ace", name: "Bomber Ace", description: "Destroy an HQ with Suicide Bombers only", icon: "💥", category: AchievementCategory.COMBAT, rarity: ItemRarity.LEGENDARY, xpReward: 1000, isSecret: true },

  // ── Building ──
  { id: "first_building", name: "Architect", description: "Build your first structure", icon: "🏗️", category: AchievementCategory.BUILDING, rarity: ItemRarity.COMMON, xpReward: 50, isSecret: false },
  { id: "build_50_total", name: "City Planner", description: "Build 50 structures total", icon: "🏙️", category: AchievementCategory.BUILDING, rarity: ItemRarity.UNCOMMON, xpReward: 150, isSecret: false },
  { id: "max_hq", name: "Headquarters Maxed", description: "Upgrade HQ to Tier 3", icon: "🏰", category: AchievementCategory.BUILDING, rarity: ItemRarity.RARE, xpReward: 200, isSecret: false },
  { id: "turret_master", name: "Turret Master", description: "Build 5 turrets in a single match", icon: "🗼", category: AchievementCategory.BUILDING, rarity: ItemRarity.UNCOMMON, xpReward: 125, isSecret: false },
  { id: "tunnel_network", name: "Underground Railroad", description: "Connect 3+ Bunker Turrets via tunnels", icon: "🕳️", category: AchievementCategory.BUILDING, rarity: ItemRarity.RARE, xpReward: 250, isSecret: false },

  // ── Economy ──
  { id: "collect_1000", name: "Scrap Collector", description: "Collect 1,000 Plastic in a single match", icon: "🟡", category: AchievementCategory.ECONOMY, rarity: ItemRarity.COMMON, xpReward: 75, isSecret: false },
  { id: "collect_100k_total", name: "Plastic Magnate", description: "Collect 100,000 Plastic total", icon: "💰", category: AchievementCategory.ECONOMY, rarity: ItemRarity.EPIC, xpReward: 750, isSecret: false },
  { id: "refine_500", name: "Power Plant", description: "Refine 500 Electric in a single match", icon: "⚡", category: AchievementCategory.ECONOMY, rarity: ItemRarity.RARE, xpReward: 200, isSecret: false },
  { id: "economic_victory", name: "Economic Overlord", description: "Win a match with 0 military unit kills (workers only)", icon: "📊", category: AchievementCategory.ECONOMY, rarity: ItemRarity.LEGENDARY, xpReward: 1500, isSecret: true },

  // ── Diplomacy ──
  { id: "first_alliance", name: "Handshake", description: "Form your first alliance", icon: "🤝", category: AchievementCategory.DIPLOMACY, rarity: ItemRarity.COMMON, xpReward: 50, isSecret: false },
  { id: "betrayer", name: "Et Tu, Brute?", description: "Betray an alliance partner", icon: "🗡️", category: AchievementCategory.DIPLOMACY, rarity: ItemRarity.UNCOMMON, xpReward: 100, isSecret: false },
  { id: "diplomat", name: "Master Diplomat", description: "Form 10 alliances total", icon: "🕊️", category: AchievementCategory.DIPLOMACY, rarity: ItemRarity.RARE, xpReward: 250, isSecret: false },
  { id: "lone_wolf", name: "Lone Wolf", description: "Win a match without ever forming an alliance", icon: "🐺", category: AchievementCategory.DIPLOMACY, rarity: ItemRarity.RARE, xpReward: 300, isSecret: false },

  // ── Survival ──
  { id: "first_win", name: "Victory!", description: "Win your first match", icon: "🏆", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.COMMON, xpReward: 100, isSecret: false },
  { id: "win_10", name: "Veteran Commander", description: "Win 10 matches", icon: "🎖️", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.UNCOMMON, xpReward: 300, isSecret: false },
  { id: "win_100", name: "Conqueror", description: "Win 100 matches", icon: "👑", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.EPIC, xpReward: 1500, isSecret: false },
  { id: "survive_30min", name: "Endurance", description: "Survive for 30 minutes in a single match", icon: "⏱️", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.RARE, xpReward: 200, isSecret: false },
  { id: "comeback", name: "Comeback King", description: "Win a match after losing your HQ to <10% HP", icon: "💪", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.EPIC, xpReward: 500, isSecret: true },
  { id: "flawless", name: "Flawless Victory", description: "Win a match without losing your HQ below 75% HP", icon: "💎", category: AchievementCategory.SURVIVAL, rarity: ItemRarity.LEGENDARY, xpReward: 1000, isSecret: true },

  // ── Legendary ──
  { id: "rank_catalyst", name: "Catalyst", description: "Reach the Catalyst rank (2000+ ELO)", icon: "🔥", category: AchievementCategory.LEGENDARY, rarity: ItemRarity.LEGENDARY, xpReward: 3000, isSecret: false },
  { id: "win_streak_10", name: "Unstoppable", description: "Win 10 matches in a row", icon: "🔥", category: AchievementCategory.LEGENDARY, rarity: ItemRarity.LEGENDARY, xpReward: 2000, isSecret: false },
  { id: "all_factions", name: "Master of All", description: "Win at least 1 match with every faction", icon: "🌀", category: AchievementCategory.LEGENDARY, rarity: ItemRarity.EPIC, xpReward: 1000, isSecret: false },
  { id: "all_modes", name: "Versatile", description: "Win at least 1 match in every game mode", icon: "🎲", category: AchievementCategory.LEGENDARY, rarity: ItemRarity.RARE, xpReward: 500, isSecret: false },

  // ── Social ──
  { id: "first_friend", name: "Social Butterfly", description: "Add your first friend", icon: "👋", category: AchievementCategory.SOCIAL, rarity: ItemRarity.COMMON, xpReward: 50, isSecret: false },
  { id: "friends_10", name: "Popular", description: "Have 10 friends", icon: "👥", category: AchievementCategory.SOCIAL, rarity: ItemRarity.UNCOMMON, xpReward: 150, isSecret: false },
  { id: "play_with_friend", name: "Better Together", description: "Complete a match with a friend in the same room", icon: "💚", category: AchievementCategory.SOCIAL, rarity: ItemRarity.COMMON, xpReward: 75, isSecret: false },
];

// ── Achievement Manager ──

export class AchievementManager {
  private allAchievements: Achievement[];
  private playerAchievements = new Map<string, Map<string, PlayerAchievement>>(); // accountId → (achievementId → progress)

  constructor() {
    this.allAchievements = ACHIEVEMENTS;
    console.log(`[Achievements] Loaded ${this.allAchievements.length} achievements`);
  }

  // ── Public API ──

  getAllAchievements(includeSecret: boolean = false): Achievement[] {
    if (includeSecret) return this.allAchievements;
    return this.allAchievements.filter((a) => !a.isSecret);
  }

  getPlayerAchievements(accountId: string): PlayerAchievement[] {
    const map = this.playerAchievements.get(accountId);
    if (!map) return [];
    return Array.from(map.values());
  }

  /**
   * Check and unlock an achievement if conditions are met.
   * Returns the Achievement if newly unlocked, null otherwise.
   */
  checkAndUnlock(
    accountId: string,
    achievementId: string,
    progress: number = 1,
    target: number = 1,
  ): Achievement | null {
    const achievement = this.allAchievements.find((a) => a.id === achievementId);
    if (!achievement) return null;

    if (!this.playerAchievements.has(accountId)) {
      this.playerAchievements.set(accountId, new Map());
    }
    const playerMap = this.playerAchievements.get(accountId)!;

    let playerAch = playerMap.get(achievementId);
    if (playerAch?.isCompleted) return null; // already done

    if (!playerAch) {
      playerAch = {
        achievementId,
        unlockedAt: "",
        progress: 0,
        target,
        isCompleted: false,
      };
      playerMap.set(achievementId, playerAch);
    }

    playerAch.progress = Math.min(playerAch.progress + progress, target);
    playerAch.target = target;

    if (playerAch.progress >= target) {
      playerAch.isCompleted = true;
      playerAch.unlockedAt = new Date().toISOString();
      console.log(`[Achievements] ${accountId} unlocked: "${achievement.name}"`);
      return achievement;
    }

    return null;
  }

  /**
   * Bulk progress update — check multiple achievements at once.
   * Used after a match ends to evaluate all match-based achievements.
   */
  evaluatePostMatch(
    accountId: string,
    stats: {
      kills: number;
      deaths: number;
      buildingsBuilt: number;
      buildingsDestroyed: number;
      resourcesCollected: number;
      matchDurationSeconds: number;
      won: boolean;
      hqMinHpPercent: number; // lowest HP% the player's HQ reached
      usedSuperWeapon: boolean;
      formedAlliance: boolean;
      betrayedAlliance: boolean;
      totalWins: number;
      totalKills: number;
      totalBuildings: number;
      totalResources: number;
      totalAlliances: number;
      currentElo: number;
      winStreak: number;
    },
  ): Achievement[] {
    const unlocked: Achievement[] = [];

    const check = (id: string, progress?: number, target?: number) => {
      const result = this.checkAndUnlock(accountId, id, progress, target);
      if (result) unlocked.push(result);
    };

    // Combat
    if (stats.kills >= 1) check("first_blood");
    if (stats.kills >= 10) check("kill_10");
    if (stats.kills >= 50) check("kill_50_match");
    check("kill_1000_total", stats.totalKills, 1000);

    // Building
    if (stats.buildingsBuilt >= 1) check("first_building");
    check("build_50_total", stats.totalBuildings, 50);

    // Economy
    if (stats.resourcesCollected >= 1000) check("collect_1000");
    check("collect_100k_total", stats.totalResources, 100000);

    // Diplomacy
    if (stats.formedAlliance) check("first_alliance");
    if (stats.betrayedAlliance) check("betrayer");
    check("diplomat", stats.totalAlliances, 10);

    // Survival
    if (stats.won) {
      check("first_win");
      check("win_10", stats.totalWins, 10);
      check("win_100", stats.totalWins, 100);
      if (!stats.formedAlliance) check("lone_wolf");
      if (stats.hqMinHpPercent >= 75) check("flawless");
      if (stats.hqMinHpPercent < 10) check("comeback");
      if (stats.kills === 0) check("economic_victory");
    }

    if (stats.matchDurationSeconds >= 1800) check("survive_30min");

    // Legendary
    if (stats.currentElo >= 2000) check("rank_catalyst");
    if (stats.winStreak >= 10) check("win_streak_10");

    // Super weapon
    if (stats.usedSuperWeapon) check("super_weapon_kill");

    return unlocked;
  }
}

// ── Singleton ──

let instance: AchievementManager | null = null;

export function getAchievementManager(): AchievementManager {
  if (!instance) {
    instance = new AchievementManager();
  }
  return instance;
}
