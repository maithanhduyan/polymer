// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Faction System (Phase 6: Road to 1 Million)
// ═══════════════════════════════════════════════════════════════

// ── Faction Identifiers ──

export enum FactionId {
  RECYCLERS = "recyclers",
  MOLDERS = "molders",
  SCRAPPERS = "scrappers",
  CHEMISTS = "chemists",
  DRIFTERS = "drifters",
  CULT_OF_POLYMER = "cult_of_polymer",
  ENGINEERS = "engineers",
  SURVIVORS = "survivors",
}

// ── Faction Bonus Types ──

export interface FactionBonus {
  /** Multiplier for building costs (e.g., 0.8 = 20% cheaper) */
  buildingCostMultiplier: number;
  /** Multiplier for unit training costs */
  unitCostMultiplier: number;
  /** Multiplier for resource production rate */
  productionMultiplier: number;
  /** Multiplier for unit movement speed */
  moveSpeedMultiplier: number;
  /** Multiplier for combat damage dealt */
  damageMultiplier: number;
  /** Multiplier for unit/building HP */
  hpMultiplier: number;
  /** Multiplier for pollution generated */
  pollutionMultiplier: number;
  /** Multiplier for vision range */
  visionMultiplier: number;
}

// ── Commander Definition ──

export interface CommanderData {
  name: string;
  title: string;
  backstory: string;
  passiveAbility: string;
  passiveDescription: string;
  voiceLines: {
    greeting: string;
    victory: string;
    defeat: string;
    attack: string;
    defend: string;
  };
}

// ── Faction Configuration ──

export interface FactionConfig {
  id: FactionId;
  name: string;
  tagline: string;
  lore: string;
  playstyle: string;
  difficulty: "Easy" | "Medium" | "Hard";
  colors: {
    primary: string;
    secondary: string;
    glowColor: string;
    glowIntensity: number;
  };
  bonuses: FactionBonus;
  commander: CommanderData;
  /** Unit types unlocked at each tech tier */
  uniqueUnits: string[];
}

// ── Default Bonuses (neutral baseline) ──

const NEUTRAL_BONUS: FactionBonus = {
  buildingCostMultiplier: 1.0,
  unitCostMultiplier: 1.0,
  productionMultiplier: 1.0,
  moveSpeedMultiplier: 1.0,
  damageMultiplier: 1.0,
  hpMultiplier: 1.0,
  pollutionMultiplier: 1.0,
  visionMultiplier: 1.0,
};

// ═══════════════════════════════════════════════════════════════
// 8 FACTIONS — Unique identities, playstyles, and lore
// ═══════════════════════════════════════════════════════════════

export const FACTIONS: Record<FactionId, FactionConfig> = {
  // ── 1. THE RECYCLERS ──
  [FactionId.RECYCLERS]: {
    id: FactionId.RECYCLERS,
    name: "The Recyclers",
    tagline: "Waste Nothing, Want Nothing",
    lore: "Born from the first settlements built on garbage mounds, the Recyclers turned waste into wealth. They believe every scrap of plastic has value — and they'll fight to prove it.",
    playstyle: "Economy-focused. Cheaper buildings and faster resource production. Outlast opponents through superior economy.",
    difficulty: "Easy",
    colors: {
      primary: "#00BCD4",
      secondary: "#004D40",
      glowColor: "#00F5FF",
      glowIntensity: 0.8,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      buildingCostMultiplier: 0.8, // 20% cheaper buildings
      productionMultiplier: 1.2, // 20% faster resource production
    },
    commander: {
      name: "Ada Reclaim",
      title: "The Waste Alchemist",
      backstory: "A former chemist who discovered how to transmute garbage into building-grade polymer. She founded the Recyclers after saving an entire settlement from starvation using waste reclamation.",
      passiveAbility: "Reclaim Aura",
      passiveDescription: "Buildings within 5 tiles of HQ cost 20% less and produce 20% more resources.",
      voiceLines: {
        greeting: "Nothing is truly wasted. Let's build something beautiful.",
        victory: "From garbage, we built an empire!",
        defeat: "The cycle continues... we will reclaim what's ours.",
        attack: "Reduce, reuse, RECKON with us!",
        defend: "Our walls are built from your failures!",
      },
    },
    uniqueUnits: ["Salvage Mech", "Reclaim Drone"],
  },

  // ── 2. THE MOLDERS ──
  [FactionId.MOLDERS]: {
    id: FactionId.MOLDERS,
    name: "The Molders",
    tagline: "Shape the Future",
    lore: "Masters of polymer manipulation, the Molders can reshape plastic at a molecular level. Their advanced units are living sculptures of war — beautiful and deadly.",
    playstyle: "Tech-focused. Standard economy but access to powerful unique units at higher tiers. Late-game domination.",
    difficulty: "Hard",
    colors: {
      primary: "#9C27B0",
      secondary: "#4A148C",
      glowColor: "#E040FB",
      glowIntensity: 0.9,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      damageMultiplier: 1.1, // 10% more damage (advanced weapons)
      unitCostMultiplier: 1.15, // 15% more expensive units (but stronger)
    },
    commander: {
      name: "Viktor Mold",
      title: "The Sculptor of War",
      backstory: "A visionary artist turned warlord. Viktor believes war is the ultimate art form, and his polymer constructs are his masterpieces.",
      passiveAbility: "Masterwork",
      passiveDescription: "Unique units deal 10% bonus damage and have +5% HP.",
      voiceLines: {
        greeting: "Every battle is a canvas. Let me paint.",
        victory: "A masterpiece of destruction!",
        defeat: "Even broken art has value...",
        attack: "Behold my creations!",
        defend: "Art does not yield to barbarians!",
      },
    },
    uniqueUnits: ["Polymer Golem", "Shape Shifter"],
  },

  // ── 3. THE SCRAPPERS ──
  [FactionId.SCRAPPERS]: {
    id: FactionId.SCRAPPERS,
    name: "The Scrappers",
    tagline: "Take What's Yours",
    lore: "Raiders and salvagers who believe the strong deserve everything. The Scrappers gain strength from destroying their enemies — literally harvesting wreckage for resources.",
    playstyle: "Aggression-focused. Gain resources from killing enemies. Snowball through early combat.",
    difficulty: "Medium",
    colors: {
      primary: "#FF5722",
      secondary: "#BF360C",
      glowColor: "#FF6D00",
      glowIntensity: 0.85,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      damageMultiplier: 1.15, // 15% more damage
      moveSpeedMultiplier: 1.1, // 10% faster units
      productionMultiplier: 0.9, // 10% slower economy (offset by combat loot)
    },
    commander: {
      name: "Rex Ironjaw",
      title: "The Warlord",
      backstory: "A gladiator champion from the Scrap Pits, Rex united the raider gangs through sheer force. His philosophy: if you want something, take it.",
      passiveAbility: "Salvage Fury",
      passiveDescription: "Gain 15% of killed enemy unit's resource cost back as resources. Units deal +15% damage.",
      voiceLines: {
        greeting: "What's yours is mine. Nothing personal.",
        victory: "The strong survive. Everyone else is scrap!",
        defeat: "I'll be back... and I'll bring more!",
        attack: "Tear them apart! Salvage everything!",
        defend: "You think you can take what's MINE?!",
      },
    },
    uniqueUnits: ["Berserker", "Scrap Harvester"],
  },

  // ── 4. THE CHEMISTS ──
  [FactionId.CHEMISTS]: {
    id: FactionId.CHEMISTS,
    name: "The Chemists",
    tagline: "Toxicity is Power",
    lore: "Pollution isn't a problem for the Chemists — it's a weapon. They've evolved to thrive in toxic environments and weaponize chemical waste against their enemies.",
    playstyle: "Pollution-focused. Immune to pollution effects. Weapons deal toxic damage over time. Thrive in late-game toxic environments.",
    difficulty: "Hard",
    colors: {
      primary: "#76FF03",
      secondary: "#33691E",
      glowColor: "#39FF14",
      glowIntensity: 0.95,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      pollutionMultiplier: 0.0, // IMMUNE to pollution damage
      hpMultiplier: 0.9, // 10% less HP (glass cannon)
      visionMultiplier: 1.15, // 15% better vision (chemical sensors)
    },
    commander: {
      name: "Dr. Nyx Venom",
      title: "The Toxic Oracle",
      backstory: "A brilliant biochemist who was exposed to polymer toxins and survived — changed. Now she sees pollution as evolution, and her followers have adapted to thrive in the most toxic wastelands.",
      passiveAbility: "Toxic Immunity",
      passiveDescription: "All units and buildings immune to pollution damage. Toxic Pool tiles give +10% vision instead of damage.",
      voiceLines: {
        greeting: "Breathe deep. The future smells like... innovation.",
        victory: "Adaptation is the only truth!",
        defeat: "Even in death, our toxins spread...",
        attack: "Let the fog of war become the fog of DEATH!",
        defend: "They choke on our air!",
      },
    },
    uniqueUnits: ["Toxin Sprayer", "Plague Carrier"],
  },

  // ── 5. THE DRIFTERS ──
  [FactionId.DRIFTERS]: {
    id: FactionId.DRIFTERS,
    name: "The Drifters",
    tagline: "The Wasteland is Our Home",
    lore: "Nomads who never stay in one place. The Drifters' mobile lifestyle gives them unmatched speed and scouting ability. Their HQ can even relocate!",
    playstyle: "Mobility-focused. Faster units, better vision, mobile HQ. Excel at hit-and-run tactics and map control.",
    difficulty: "Medium",
    colors: {
      primary: "#00BCD4",
      secondary: "#006064",
      glowColor: "#18FFFF",
      glowIntensity: 0.7,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      moveSpeedMultiplier: 1.2, // 20% faster all units
      visionMultiplier: 1.2, // 20% better vision
      buildingCostMultiplier: 1.1, // 10% more expensive buildings (nomads don't build much)
    },
    commander: {
      name: "Zara Windwalker",
      title: "The Endless Road",
      backstory: "Born during a sandstorm while her caravan was on the move. Zara has never slept in the same place twice. Her people say she can read the wasteland wind like a map.",
      passiveAbility: "Nomad's Swiftness",
      passiveDescription: "All units move 20% faster. HQ can relocate once every 120 seconds (packs up for 10s, moves, unpacks for 10s).",
      voiceLines: {
        greeting: "The road goes ever on. Walk with us — or get out of the way.",
        victory: "We drift on... to new horizons!",
        defeat: "We'll move on. We always do.",
        attack: "Strike fast, vanish faster!",
        defend: "You can't pin down the wind!",
      },
    },
    uniqueUnits: ["Wind Runner", "Sandstorm Scout"],
  },

  // ── 6. THE CULT OF POLYMER ──
  [FactionId.CULT_OF_POLYMER]: {
    id: FactionId.CULT_OF_POLYMER,
    name: "The Cult of Polymer",
    tagline: "Through Sacrifice, Transcendence",
    lore: "Fanatical believers who worship the Polymer as a living god. They sacrifice themselves willingly — their suicide units are terrifyingly effective, leaving areas of denial.",
    playstyle: "Sacrifice-focused. Powerful suicide units with area denial. Cheaper disposable units but fragile buildings. High risk, high reward.",
    difficulty: "Hard",
    colors: {
      primary: "#E91E63",
      secondary: "#880E4F",
      glowColor: "#FF1493",
      glowIntensity: 1.0,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      unitCostMultiplier: 0.8, // 20% cheaper units (disposable zealots)
      hpMultiplier: 0.85, // 15% less HP (fragile fanatics)
      damageMultiplier: 1.2, // 20% more damage (fanatical fervor)
    },
    commander: {
      name: "Prophet Ignix",
      title: "The Burning Voice",
      backstory: "Once a quiet monk, Ignix heard the 'voice of the Polymer' during a toxic storm. Now he leads thousands of zealots who believe death in service of the Polymer grants eternal life.",
      passiveAbility: "Martyr's Flame",
      passiveDescription: "Suicide units deal 20% more damage and leave a burning area (DoT zone, 5 tiles, 10 seconds). Units cost 20% less.",
      voiceLines: {
        greeting: "The Polymer speaks! Listen... or BURN!",
        victory: "TRANSCENDENCE! The Polymer is pleased!",
        defeat: "We shall be reborn... in molten glory!",
        attack: "FOR THE POLYMER! CHARGE!",
        defend: "The faithful do not flee!",
      },
    },
    uniqueUnits: ["Zealot Bomber", "Immolator"],
  },

  // ── 7. THE ENGINEERS ──
  [FactionId.ENGINEERS]: {
    id: FactionId.ENGINEERS,
    name: "The Engineers",
    tagline: "Build. Fortify. Endure.",
    lore: "Methodical builders who believe the best offense is an impenetrable defense. Their structures are works of engineering art — tougher, smarter, and more efficient than anyone else's.",
    playstyle: "Defense-focused. Superior buildings with more HP and better turrets. Slower units but excellent at holding territory.",
    difficulty: "Easy",
    colors: {
      primary: "#FFC107",
      secondary: "#FF6F00",
      glowColor: "#FFD700",
      glowIntensity: 0.75,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      buildingCostMultiplier: 0.9, // 10% cheaper buildings
      hpMultiplier: 1.2, // 20% more HP for buildings AND units
      moveSpeedMultiplier: 0.9, // 10% slower units (heavy armor)
    },
    commander: {
      name: "Chief Bolts",
      title: "The Architect",
      backstory: "A construction prodigy who rebuilt an entire city from scrap in 3 months. Bolts sees war as an engineering problem — and every problem has a structural solution.",
      passiveAbility: "Fortified Foundation",
      passiveDescription: "All buildings have 20% more HP. Turrets have +1 range. Construction time reduced by 15%.",
      voiceLines: {
        greeting: "Give me enough polymer and I'll build you a fortress.",
        victory: "Built to last. THAT is the Engineer way!",
        defeat: "Even the strongest walls fall... but we rebuild.",
        attack: "Advance behind our mobile fortifications!",
        defend: "They shall not pass these walls!",
      },
    },
    uniqueUnits: ["Siege Tank", "Repair Drone"],
  },

  // ── 8. THE SURVIVORS ──
  [FactionId.SURVIVORS]: {
    id: FactionId.SURVIVORS,
    name: "The Survivors",
    tagline: "Adapt. Overcome. Survive.",
    lore: "The most common faction — ordinary people who survived through adaptability. No special tricks, just solid fundamentals. The perfect faction for learning the game.",
    playstyle: "Balanced generalists. No major bonuses or weaknesses. Access to all standard units. Recommended for new players.",
    difficulty: "Easy",
    colors: {
      primary: "#9E9E9E",
      secondary: "#424242",
      glowColor: "#E0E0E0",
      glowIntensity: 0.6,
    },
    bonuses: {
      ...NEUTRAL_BONUS,
      // Survivors get small bonuses to everything
      productionMultiplier: 1.05,
      damageMultiplier: 1.05,
      hpMultiplier: 1.05,
    },
    commander: {
      name: "Captain Kira",
      title: "The People's Shield",
      backstory: "A former military officer who protected civilian convoys during the Polymer Collapse. Kira leads by example — calm, competent, and universally respected.",
      passiveAbility: "Adaptive Tactics",
      passiveDescription: "All stats receive a small +5% bonus. Balanced and adaptable to any situation.",
      voiceLines: {
        greeting: "We've survived worse. Let's do this together.",
        victory: "We survive. That's what we do!",
        defeat: "Fall back. Regroup. We'll try again.",
        attack: "Stay together! Push forward!",
        defend: "Hold the line! Protect our people!",
      },
    },
    uniqueUnits: ["Veteran Guard", "Field Medic"],
  },
};

// ── Helper Functions ──

export function getFaction(id: FactionId): FactionConfig {
  return FACTIONS[id];
}

export function getFactionBonus(id: FactionId): FactionBonus {
  return FACTIONS[id].bonuses;
}

export function getAllFactionIds(): FactionId[] {
  return Object.values(FactionId);
}

export function getFactionGlowColor(id: FactionId): string {
  return FACTIONS[id].colors.glowColor;
}

export function applyFactionBonus(
  baseValue: number,
  multiplier: number,
): number {
  return Math.round(baseValue * multiplier);
}

/** Apply a named faction bonus from a FactionBonus object */
export function applyFactionBonusByKey(
  baseValue: number,
  key: keyof FactionBonus,
  bonus: FactionBonus,
): number {
  return Math.round(baseValue * bonus[key]);
}
