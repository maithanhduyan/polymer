// ═══════════════════════════════════════════════════════════════
// Polymer Wars — HUD Scene (overlay UI with Build Menu)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BALANCE, BuildingType, GameEventType, PingType, SuperWeaponType, UnitType } from "@polymer/shared";
import type { KillFeedEntry } from "@polymer/shared";
import type { StateReceiver } from "../networking/StateReceiver.js";
import type { CommandSender } from "../networking/CommandSender.js";
import type { GameScene } from "./GameScene.js";
import { Minimap } from "../rendering/Minimap.js";
import { sfx } from "../audio/SFXManager.js";
import { t, type TranslationSet } from "../i18n/index.js";

interface HUDData {
  receiver?: StateReceiver;
  sender?: CommandSender;
  gameScene?: GameScene;
  gameOver?: boolean;
  won?: boolean;
}

// ── Building definitions for menu ──
interface BuildingDef {
  type: BuildingType;
  labelKey: keyof TranslationSet;
  costPlastic: number;
  costElectric: number;
  hotkey: string;
  descKey: keyof TranslationSet;
  requiresKey: keyof TranslationSet;
  unlocksKey: keyof TranslationSet;
}

const BUILDINGS: BuildingDef[] = [
  {
    type: BuildingType.RESOURCE_PROCESSOR,
    labelKey: "bld_processor",
    costPlastic: BALANCE.PROCESSOR_COST_PLASTIC,
    costElectric: BALANCE.PROCESSOR_COST_ELECTRIC,
    hotkey: "Q",
    descKey: "bld_processor_desc",
    requiresKey: "requires_hq1",
    unlocksKey: "unlocks_plastic",
  },
  {
    type: BuildingType.BARRACKS,
    labelKey: "bld_barracks",
    costPlastic: BALANCE.BARRACKS_COST_PLASTIC,
    costElectric: BALANCE.BARRACKS_COST_ELECTRIC,
    hotkey: "W",
    descKey: "bld_barracks_desc",
    requiresKey: "requires_hq1",
    unlocksKey: "unlocks_infantry",
  },
  {
    type: BuildingType.VEHICLE_FACTORY,
    labelKey: "bld_vehicle_factory",
    costPlastic: BALANCE.VEHICLE_FACTORY_COST_PLASTIC,
    costElectric: BALANCE.VEHICLE_FACTORY_COST_ELECTRIC,
    hotkey: "E",
    descKey: "bld_vehicle_factory_desc",
    requiresKey: "requires_hq2",
    unlocksKey: "unlocks_vehicles",
  },
  {
    type: BuildingType.TOWER_TURRET,
    labelKey: "bld_tower",
    costPlastic: BALANCE.TOWER_TURRET_COST_PLASTIC,
    costElectric: BALANCE.TOWER_TURRET_COST_ELECTRIC,
    hotkey: "R",
    descKey: "bld_tower_desc",
    requiresKey: "requires_hq1",
    unlocksKey: "unlocks_defense",
  },
  {
    type: BuildingType.BUNKER_TURRET,
    labelKey: "bld_bunker",
    costPlastic: BALANCE.BUNKER_TURRET_COST_PLASTIC,
    costElectric: BALANCE.BUNKER_TURRET_COST_ELECTRIC,
    hotkey: "T",
    descKey: "bld_bunker_desc",
    requiresKey: "requires_hq2",
    unlocksKey: "unlocks_tunnel",
  },
];

// ── Unit definitions for training menu ──
interface UnitDef {
  type: UnitType;
  labelKey: keyof TranslationSet;
  costPlastic: number;
  costElectric: number;
  from: "hq" | "barracks" | "vehicle_factory";
  hotkey: string;
}

const UNITS: UnitDef[] = [
  { type: UnitType.SCAVENGER, labelKey: "unit_scavenger", costPlastic: 30, costElectric: 0, from: "hq", hotkey: "1" },
  { type: UnitType.GRUNT, labelKey: "unit_grunt", costPlastic: 50, costElectric: 0, from: "barracks", hotkey: "2" },
  { type: UnitType.SHARPSHOOTER, labelKey: "unit_sharpshooter", costPlastic: 80, costElectric: 20, from: "barracks", hotkey: "3" },
  { type: UnitType.SUICIDE_BOMBER, labelKey: "unit_bomber", costPlastic: 30, costElectric: 30, from: "barracks", hotkey: "4" },
  { type: UnitType.PLASTIC_BULLDOZER, labelKey: "unit_bulldozer", costPlastic: 200, costElectric: 100, from: "vehicle_factory", hotkey: "5" },
  { type: UnitType.HOT_PLASTIC_SPRAYER, labelKey: "unit_sprayer", costPlastic: 150, costElectric: 150, from: "vehicle_factory", hotkey: "6" },
  { type: UnitType.RECYCLER_DRONE, labelKey: "unit_recycler", costPlastic: 100, costElectric: 50, from: "vehicle_factory", hotkey: "7" },
];

export class HUDScene extends Phaser.Scene {
  private receiver?: StateReceiver;
  private sender?: CommandSender;
  private gameScene?: GameScene;

  // Resource bar
  private plasticText!: Phaser.GameObjects.Text;
  private electricText!: Phaser.GameObjects.Text;
  private unitCountText!: Phaser.GameObjects.Text;

  // Build panel
  private buildPanel!: Phaser.GameObjects.Container;
  private buildButtons: Phaser.GameObjects.Container[] = [];
  private buildLockIcons: Phaser.GameObjects.Text[] = [];

  // Train panel
  private trainPanel!: Phaser.GameObjects.Container;
  private trainButtons: Phaser.GameObjects.Container[] = [];

  // Selection info
  private selectionPanel!: Phaser.GameObjects.Container;
  private selectionText!: Phaser.GameObjects.Text;

  // Tooltip
  private tooltip!: Phaser.GameObjects.Container;
  private tooltipText!: Phaser.GameObjects.Text;

  // Building Info Modal
  private buildingInfoModal!: Phaser.GameObjects.Container;
  private buildingInfoModalVisible = false;

  // Build mode label
  private buildModeLabel!: Phaser.GameObjects.Text;

  // Minimap
  private minimap?: Minimap;

  // HQ Upgrade panel
  private upgradePanel!: Phaser.GameObjects.Container;
  private upgradeTierText!: Phaser.GameObjects.Text;
  private upgradeCostText!: Phaser.GameObjects.Text;
  private upgradeBtn!: Phaser.GameObjects.Text;

  // Refine panel (inside upgrade panel)
  private refineSeparator!: Phaser.GameObjects.Graphics;
  private refineLabel!: Phaser.GameObjects.Text;
  private refineInfoText!: Phaser.GameObjects.Text;
  private refineBtn!: Phaser.GameObjects.Text;
  private refineBtnSmall!: Phaser.GameObjects.Text;
  private upgradePanelBg!: Phaser.GameObjects.Graphics;

  // Phase 3: Event notification
  private eventToast!: Phaser.GameObjects.Text;
  private eventToastTimer?: Phaser.Time.TimerEvent;

  // Phase 3: Pollution indicator
  private pollutionText!: Phaser.GameObjects.Text;

  // Phase 3: Diplomacy panel
  private diplomacyPanel!: Phaser.GameObjects.Container;
  private allyStatusText!: Phaser.GameObjects.Text;

  // Phase 3: Super weapon panel
  private superWeaponPanel!: Phaser.GameObjects.Container;
  private diplomacyPlayerBtns: { container: Phaser.GameObjects.Container; nameText: Phaser.GameObjects.Text; actionBtn: Phaser.GameObjects.Text; playerId: number }[] = [];
  private superWeaponBtns: { btn: Phaser.GameObjects.Text; costText: Phaser.GameObjects.Text }[] = [];

  // Phase 4: KOTH overlay
  private kothPanel!: Phaser.GameObjects.Container;
  private kothTimerTexts: Phaser.GameObjects.Text[] = [];
  private kothControllerText!: Phaser.GameObjects.Text;

  // Phase 4: Chat
  private chatPanel!: Phaser.GameObjects.Container;
  private chatMessages: Phaser.GameObjects.Text[] = [];
  private chatInputActive = false;

  // ── Creative Features ──
  // Kill feed
  private killFeedTexts: Phaser.GameObjects.Text[] = [];
  // Day/Night indicator
  private dayNightText!: Phaser.GameObjects.Text;
  // Ping buttons
  private pingPanel!: Phaser.GameObjects.Container;

  // ── Build Order Guide ──
  private guidePanel!: Phaser.GameObjects.Container;
  private guideStepText!: Phaser.GameObjects.Text;
  private guideDescText!: Phaser.GameObjects.Text;
  private guideDismissed = false;

  /** Build order steps for new player guidance (tier 1-2) */
  private static readonly BUILD_GUIDE_STEPS_KEYS: { key: string; labelKey: keyof import("../i18n/types.js").TranslationSet; descKey: keyof import("../i18n/types.js").TranslationSet }[] = [
    { key: "processor", labelKey: "guide_step1", descKey: "guide_step1_desc" },
    { key: "scavenger", labelKey: "guide_step2", descKey: "guide_step2_desc" },
    { key: "barracks", labelKey: "guide_step3", descKey: "guide_step3_desc" },
    { key: "grunt", labelKey: "guide_step4", descKey: "guide_step4_desc" },
    { key: "upgrade_hq", labelKey: "guide_step5", descKey: "guide_step5_desc" },
    { key: "refine", labelKey: "guide_step6", descKey: "guide_step6_desc" },
    { key: "done", labelKey: "guide_done", descKey: "guide_done_desc" },
  ];

  constructor() {
    super({ key: "HUDScene" });
  }

  init(data: HUDData): void {
    this.receiver = data.receiver;
    this.sender = data.sender;
    this.gameScene = data.gameScene;

    if (data.gameOver) {
      this.showGameOver(data.won ?? false);
    }
  }

  create(): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;

    // ── Top resource bar ──
    this.createResourceBar(w);

    // ── Bottom-left: Build panel ──
    this.createBuildPanel(h);

    // ── Bottom-right: Train panel ──
    this.createTrainPanel(w, h);

    // ── Center-bottom: Selection info ──
    this.createSelectionPanel(w, h);

    // ── Tooltip ──
    this.createTooltip();

    // ── Building Info Modal ──
    this.createBuildingInfoModal(w, h);

    // ── Build mode indicator ──
    this.buildModeLabel = this.add
      .text(w / 2, 60, "", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#00ff00",
        backgroundColor: "#000000aa",
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);

    // ── HQ Upgrade panel ──
    this.createUpgradePanel(w, h);

    // ── Phase 3: Event toast (center-top) ──
    this.eventToast = this.add
      .text(w / 2, 90, "", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffff00",
        backgroundColor: "#1a1a00cc",
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1100)
      .setVisible(false);

    // ── Phase 3: Pollution indicator in resource bar ──
    this.pollutionText = this.add
      .text(400, 8, "", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#aa88ff",
      })
      .setScrollFactor(0)
      .setDepth(1000);

    // ── Phase 3: Diplomacy panel (left-center) ──
    this.createDiplomacyPanel(h);

    // ── Phase 3: Super weapon panel ──
    this.createSuperWeaponPanel(w, h);

    // ── Phase 3: Wire receiver callbacks ──
    this.setupPhase3Callbacks();

    // ── Phase 4: KOTH panel (top-center) ──
    this.createKothPanel(w);

    // ── Phase 4: Chat panel (bottom-center-left) ──
    this.createChatPanel(w, h);

    // ── Phase 4: Wire receiver callbacks ──
    this.setupPhase4Callbacks();

    // ── Hotkeys ──
    this.setupHotkeys();

    // ── Minimap (top-right) ──
    if (this.gameScene) {
      const gameCam = this.gameScene.cameras.main;
      this.minimap = new Minimap(this, w - 172, 46, gameCam);
      if (this.gameScene.fog) {
        this.minimap.setFog(this.gameScene.fog);
      }
      if (this.receiver?.mapSeed) {
        this.minimap.refreshTerrain(this.receiver.mapSeed);
      }
    }

    // ── Creative: Kill Feed (top-right, below minimap) ──
    this.createKillFeedUI(w);

    // ── Creative: Day/Night indicator (top bar) ──
    this.dayNightText = this.add
      .text(530, 8, t("day"), {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffcc00",
      })
      .setScrollFactor(0)
      .setDepth(1000);

    // ── Creative: Ping buttons (left edge) ──
    this.createPingPanel(h);

    // ── Creative: Wire callbacks ──
    this.setupCreativeCallbacks();

    // ── Build Order Guide (new player guidance) ──
    this.createBuildGuide(w);

    // Handle resize
    this.scale.on("resize", (size: Phaser.Structs.Size) => {
      this.repositionUI(size.width, size.height);
    });
  }

  update(): void {
    if (!this.receiver) return;

    // Resources with pulse on change
    const newPlastic = Math.floor(this.receiver.plastic);
    const newElectric = Math.floor(this.receiver.electric);
    this.plasticText.setText(`🟡 ${newPlastic}`);
    this.electricText.setText(`⚡ ${newElectric}`);

    // Unit count
    let myUnits = 0;
    for (const u of this.receiver.units.values()) {
      if (u.ownerId === this.receiver.playerId) myUnits++;
    }
    this.unitCountText.setText(`⚔ ${myUnits}/${BALANCE.MAX_UNITS_PER_PLAYER}`);

    // Update build button affordability + prerequisite status
    for (let i = 0; i < BUILDINGS.length; i++) {
      const def = BUILDINGS[i];
      const btn = this.buildButtons[i];
      if (!btn) continue;
      const canBuild = this.checkBuildPrerequisites(def);
      const canAfford =
        this.receiver.plastic >= def.costPlastic &&
        this.receiver.electric >= def.costElectric;
      if (!canBuild) {
        btn.setAlpha(0.3);
      } else {
        btn.setAlpha(canAfford ? 1 : 0.5);
      }
      // Update lock icon
      const lockIcon = this.buildLockIcons[i];
      if (lockIcon) {
        lockIcon.setText(canBuild ? "🔓" : "🔒");
      }
    }

    // Update train button affordability + building availability
    for (let i = 0; i < UNITS.length; i++) {
      const def = UNITS[i];
      const btn = this.trainButtons[i];
      if (!btn) continue;
      const canAfford =
        this.receiver.plastic >= def.costPlastic &&
        this.receiver.electric >= def.costElectric;
      // Check if the required building exists and is not under construction
      const reqType = def.from === "hq" ? "hq" : def.from === "barracks" ? "barracks" : "vehicle_factory";
      let hasBuilding = false;
      for (const b of this.receiver.buildings.values()) {
        if (b.ownerId === this.receiver.playerId && b.type === reqType && !b.isConstructing) {
          hasBuilding = true;
          break;
        }
      }
      btn.setAlpha(canAfford && hasBuilding ? 1 : 0.4);
    }

    // Update selection info
    if (this.gameScene) {
      const sel = this.gameScene.selectedUnitIds;
      const selBuilding = this.gameScene.selectedBuildingId;
      if (sel.length > 0) {
        this.selectionPanel.setVisible(true);
        // Group selected units by type and show names
        const typeCounts = new Map<string, number>();
        for (const id of sel) {
          const u = this.receiver?.units.get(id);
          if (u) typeCounts.set(u.type, (typeCounts.get(u.type) ?? 0) + 1);
        }
        const parts: string[] = [];
        for (const [type, count] of typeCounts) {
          const name = type.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
          parts.push(`${count} ${name}`);
        }
        this.selectionText.setText(parts.join(", ") || `${sel.length} unit${sel.length > 1 ? "s" : ""}`);
      } else if (selBuilding !== null) {
        const b = this.receiver?.buildings.get(selBuilding);
        if (b) {
          this.selectionPanel.setVisible(true);
          const typeLabel = b.type.replace(/_/g, " ").toUpperCase();
          const tierStr = b.tier ? ` T${b.tier}` : "";
          this.selectionText.setText(`${typeLabel}${tierStr} HP:${b.hp}/${b.maxHp}`);
        } else {
          this.selectionPanel.setVisible(false);
        }
      } else {
        this.selectionPanel.setVisible(false);
      }

      // Build mode label
      if (this.gameScene.buildMode) {
        this.buildModeLabel.setVisible(true);
        this.buildModeLabel.setText(
          `${t("placing")} ${this.gameScene.buildMode.replace(/_/g, " ").toUpperCase()} ${t("click_place_cancel")}`,
        );
      } else if (this.gameScene.superWeaponMode) {
        this.buildModeLabel.setVisible(true);
        this.buildModeLabel.setText(
          `${t("target")} ${this.gameScene.superWeaponMode.replace(/_/g, " ").toUpperCase()} ${t("click_fire_cancel")}`,
        );
      } else {
        this.buildModeLabel.setVisible(false);
      }
    }

    // Update minimap
    if (this.minimap && this.receiver) {
      this.minimap.update(
        this.receiver.playerId,
        this.receiver.units,
        this.receiver.buildings,
        this.receiver.players,
      );
    }

    // Update HQ upgrade panel
    this.updateUpgradePanel();

    // Update super weapon panel
    this.updateSuperWeaponPanel();

    // Update pollution display
    if (this.receiver) {
      const pollution = this.receiver.pollution;
      if (pollution >= BALANCE.POLLUTION_CRITICAL_THRESHOLD) {
        this.pollutionText.setText(t("pollution_critical")).setColor("#ff0000");
      } else if (pollution >= BALANCE.POLLUTION_HIGH_THRESHOLD) {
        this.pollutionText.setText(t("pollution_high")).setColor("#ff8800");
      } else if (pollution >= BALANCE.POLLUTION_MEDIUM_THRESHOLD) {
        this.pollutionText.setText(t("pollution_medium")).setColor("#ffaa44");
      } else {
        this.pollutionText.setText("");
      }
    }

    // Update diplomacy panel
    this.updateDiplomacyPanel();

    // Update KOTH panel (Phase 4)
    this.updateKothPanel();

    // Update build order guide
    this.updateBuildGuide();
  }

  // ══════════════════════════════════════════════════════════
  // UI Creation
  // ══════════════════════════════════════════════════════════

  private createResourceBar(w: number): void {
    const bar = this.add.container(0, 0);

    // Background with gradient effect
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a12, 0.92);
    bg.fillRect(0, 0, w, 38);
    // Top highlight line
    bg.lineStyle(1, 0x00ff00, 0.15);
    bg.lineBetween(0, 0, w, 0);
    // Bottom border with glow
    bg.lineStyle(2, 0x00aa44, 0.4);
    bg.lineBetween(0, 37, w, 37);
    bg.lineStyle(1, 0x00ff00, 0.08);
    bg.lineBetween(0, 38, w, 38);
    // Corner accents
    bg.lineStyle(2, 0x00ff88, 0.5);
    bg.lineBetween(0, 0, 20, 0);
    bg.lineBetween(0, 0, 0, 12);
    bg.lineBetween(w - 20, 0, w, 0);
    bg.lineBetween(w, 0, w, 12);
    bar.add(bg);

    this.plasticText = this.add
      .text(16, 9, "🟡 0", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#ffee44",
        stroke: "#332200",
        strokeThickness: 1,
      })
      .setScrollFactor(0);
    bar.add(this.plasticText);

    this.electricText = this.add
      .text(140, 9, "⚡ 0", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#ff6644",
        stroke: "#331100",
        strokeThickness: 1,
      })
      .setScrollFactor(0);
    bar.add(this.electricText);

    this.unitCountText = this.add
      .text(280, 9, "⚔ 0/50", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#88bbff",
        stroke: "#001133",
        strokeThickness: 1,
      })
      .setScrollFactor(0);
    bar.add(this.unitCountText);

    bar.setScrollFactor(0).setDepth(1000);
  }

  private createBuildPanel(h: number): void {
    this.buildPanel = this.add.container(8, h - 230);
    this.buildPanel.setScrollFactor(0).setDepth(1000);

    // Panel background with tech aesthetic
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a14, 0.9);
    bg.fillRoundedRect(0, 0, 180, 225, 4);
    // Border glow
    bg.lineStyle(1, 0x00ff00, 0.25);
    bg.strokeRoundedRect(0, 0, 180, 225, 4);
    // Inner highlight
    bg.lineStyle(1, 0x00ff44, 0.08);
    bg.strokeRoundedRect(2, 2, 176, 221, 3);
    // Corner accents
    bg.lineStyle(2, 0x00ff88, 0.5);
    bg.lineBetween(0, 0, 14, 0);
    bg.lineBetween(0, 0, 0, 14);
    bg.lineBetween(180, 0, 166, 0);
    bg.lineBetween(180, 0, 180, 14);
    bg.lineBetween(0, 225, 14, 225);
    bg.lineBetween(0, 225, 0, 211);
    bg.lineBetween(180, 225, 166, 225);
    bg.lineBetween(180, 225, 180, 211);
    // Scan-line effect (subtle)
    for (let sy = 6; sy < 225; sy += 4) {
      bg.lineStyle(1, 0x00ff00, 0.02);
      bg.lineBetween(2, sy, 178, sy);
    }
    this.buildPanel.add(bg);

    // Title
    const title = this.add
      .text(90, 8, t("build_title"), {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.buildPanel.add(title);

    // Building buttons
    this.buildButtons = [];
    for (let i = 0; i < BUILDINGS.length; i++) {
      const def = BUILDINGS[i];
      const y = 30 + i * 38;
      const btn = this.createBuildButton(10, y, def, i);
      this.buildPanel.add(btn);
      this.buildButtons.push(btn);
    }
  }

  private createBuildButton(x: number, y: number, def: BuildingDef, idx: number): Phaser.GameObjects.Container {
    const btn = this.add.container(x, y);

    // Icon background
    const iconBg = this.add.graphics();
    iconBg.fillStyle(0x1a1a2a, 0.9);
    iconBg.fillRect(0, 0, 30, 30);
    iconBg.lineStyle(1, 0x44ff44, 0.5);
    iconBg.strokeRect(0, 0, 30, 30);
    btn.add(iconBg);

    // Building icon
    const icon = this.add.image(15, 15, def.type).setOrigin(0.5).setScale(0.8);
    btn.add(icon);

    // Lock/Unlock icon (top-right of icon)
    const lockIcon = this.add.text(28, -2, "🔓", {
      fontSize: "10px",
    }).setOrigin(0.5, 0);
    btn.add(lockIcon);
    this.buildLockIcons[idx] = lockIcon;

    // Label + cost
    const label = this.add
      .text(36, 2, `[${def.hotkey}] ${t(def.labelKey)}`, {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#cccccc",
      });
    btn.add(label);

    const cost = this.add
      .text(36, 17, `${def.costPlastic}🟡 ${def.costElectric > 0 ? def.costElectric + "⚡" : ""}`, {
        fontSize: "10px",
        fontFamily: "monospace",
        color: "#888888",
      });
    btn.add(cost);

    // Interactive zone
    const hitZone = this.add
      .rectangle(80, 15, 160, 32, 0x000000, 0)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    btn.add(hitZone);

    hitZone.on("pointerover", () => {
      iconBg.clear();
      iconBg.fillStyle(0x223322, 0.9);
      iconBg.fillRect(0, 0, 30, 30);
      iconBg.lineStyle(2, 0x88ff88, 1);
      iconBg.strokeRect(0, 0, 30, 30);
      label.setColor("#ffffff");
      this.showTooltip(
        `${t(def.labelKey)}\n${t("cost_label")} ${def.costPlastic} ${t("plastic")}${def.costElectric > 0 ? `, ${def.costElectric} ${t("electric")}` : ""}\n${t("hotkey_label")} ${def.hotkey}`,
      );
    });

    hitZone.on("pointerout", () => {
      iconBg.clear();
      iconBg.fillStyle(0x1a1a2a, 0.9);
      iconBg.fillRect(0, 0, 30, 30);
      iconBg.lineStyle(1, 0x44ff44, 0.5);
      iconBg.strokeRect(0, 0, 30, 30);
      label.setColor("#cccccc");
      this.hideTooltip();
    });

    hitZone.on("pointerdown", () => {
      this.onBuildClick(def);
    });

    return btn;
  }

  private createTrainPanel(w: number, h: number): void {
    this.trainPanel = this.add.container(w - 188, h - 298);
    this.trainPanel.setScrollFactor(0).setDepth(1000);

    // Panel bg with tech aesthetic
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a14, 0.9);
    bg.fillRoundedRect(0, 0, 180, 293, 4);
    bg.lineStyle(1, 0x00ff00, 0.25);
    bg.strokeRoundedRect(0, 0, 180, 293, 4);
    bg.lineStyle(1, 0x00ff44, 0.08);
    bg.strokeRoundedRect(2, 2, 176, 289, 3);
    // Corner accents
    bg.lineStyle(2, 0x00ff88, 0.5);
    bg.lineBetween(0, 0, 14, 0);
    bg.lineBetween(0, 0, 0, 14);
    bg.lineBetween(180, 0, 166, 0);
    bg.lineBetween(180, 0, 180, 14);
    bg.lineBetween(0, 293, 14, 293);
    bg.lineBetween(0, 293, 0, 279);
    bg.lineBetween(180, 293, 166, 293);
    bg.lineBetween(180, 293, 180, 279);
    // Scan-line effect
    for (let sy = 6; sy < 293; sy += 4) {
      bg.lineStyle(1, 0x00ff00, 0.02);
      bg.lineBetween(2, sy, 178, sy);
    }
    this.trainPanel.add(bg);

    // Title
    const title = this.add
      .text(90, 8, t("train_title"), {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.trainPanel.add(title);

    this.trainButtons = [];
    for (let i = 0; i < UNITS.length; i++) {
      const def = UNITS[i];
      const y = 30 + i * 37;
      const btn = this.createTrainButton(10, y, def);
      this.trainPanel.add(btn);
      this.trainButtons.push(btn);
    }
  }

  private createTrainButton(x: number, y: number, def: UnitDef): Phaser.GameObjects.Container {
    const btn = this.add.container(x, y);

    const iconBg = this.add.graphics();
    iconBg.fillStyle(0x1a1a2a, 0.9);
    iconBg.fillRect(0, 0, 28, 28);
    iconBg.lineStyle(1, 0x44ff44, 0.5);
    iconBg.strokeRect(0, 0, 28, 28);
    btn.add(iconBg);

    const icon = this.add.image(14, 14, def.type).setOrigin(0.5).setScale(1.2);
    btn.add(icon);

    const label = this.add.text(34, 1, `[⇧${def.hotkey}] ${t(def.labelKey)}`, {
      fontSize: "10px",
      fontFamily: "monospace",
      color: "#cccccc",
    });
    btn.add(label);

    const cost = this.add.text(34, 16, `${def.costPlastic}🟡 ${def.costElectric > 0 ? def.costElectric + "⚡" : ""}`, {
      fontSize: "9px",
      fontFamily: "monospace",
      color: "#888888",
    });
    btn.add(cost);

    const hitZone = this.add
      .rectangle(75, 14, 150, 30, 0x000000, 0)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    btn.add(hitZone);

    hitZone.on("pointerover", () => {
      iconBg.clear();
      iconBg.fillStyle(0x223322, 0.9);
      iconBg.fillRect(0, 0, 28, 28);
      iconBg.lineStyle(2, 0x88ff88, 1);
      iconBg.strokeRect(0, 0, 28, 28);
      label.setColor("#ffffff");
      const stats = BALANCE.UNITS[def.type.toUpperCase() as keyof typeof BALANCE.UNITS];
      this.showTooltip(
        `${t(def.labelKey)} (${t(def.from === "barracks" ? "from_barracks" : def.from === "vehicle_factory" ? "from_vehicle_factory" : "from_hq")})\n${t("stat_hp")}: ${stats.hp}  ${t("stat_dps")}: ${stats.dps}  ${t("stat_speed")}: ${stats.speed}\n${t("cost_label")} ${def.costPlastic} ${t("plastic")}${def.costElectric > 0 ? `, ${def.costElectric} ${t("electric")}` : ""}\n${t("hotkey_label")} Shift+${def.hotkey}`,
      );
    });

    hitZone.on("pointerout", () => {
      iconBg.clear();
      iconBg.fillStyle(0x1a1a2a, 0.9);
      iconBg.fillRect(0, 0, 28, 28);
      iconBg.lineStyle(1, 0x44ff44, 0.5);
      iconBg.strokeRect(0, 0, 28, 28);
      label.setColor("#cccccc");
      this.hideTooltip();
    });

    hitZone.on("pointerdown", () => {
      this.onTrainClick(def);
    });

    return btn;
  }

  private createSelectionPanel(w: number, h: number): void {
    this.selectionPanel = this.add.container(w / 2 - 100, h - 45);
    this.selectionPanel.setScrollFactor(0).setDepth(1000).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRect(0, 0, 200, 36);
    bg.lineStyle(1, 0x00ff00, 0.3);
    bg.strokeRect(0, 0, 200, 36);
    this.selectionPanel.add(bg);

    this.selectionText = this.add
      .text(100, 18, "", {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#44ff44",
      })
      .setOrigin(0.5);
    this.selectionPanel.add(this.selectionText);
  }

  private createTooltip(): void {
    this.tooltip = this.add.container(0, 0);
    this.tooltip.setScrollFactor(0).setDepth(1100).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x111111, 0.95);
    bg.fillRect(0, 0, 220, 80);
    bg.lineStyle(1, 0x44ff44, 0.6);
    bg.strokeRect(0, 0, 220, 80);
    this.tooltip.add(bg);

    this.tooltipText = this.add
      .text(8, 8, "", {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#cccccc",
        lineSpacing: 4,
      });
    this.tooltip.add(this.tooltipText);
  }

  private showTooltip(text: string): void {
    this.tooltipText.setText(text);
    const pointer = this.input.activePointer;
    this.tooltip.setPosition(pointer.x + 16, pointer.y - 90);
    this.tooltip.setVisible(true);
  }

  private hideTooltip(): void {
    this.tooltip.setVisible(false);
  }

  // ══════════════════════════════════════════════════════════
  // Building Info Modal
  // ══════════════════════════════════════════════════════════

  private createBuildingInfoModal(w: number, h: number): void {
    this.buildingInfoModal = this.add.container(w / 2, h / 2);
    this.buildingInfoModal.setScrollFactor(0).setDepth(2000).setVisible(false);
    this.buildingInfoModal.setAlpha(0);
  }

  private showBuildingInfoModal(def: BuildingDef): void {
    if (this.buildingInfoModalVisible) return;
    this.buildingInfoModalVisible = true;

    // Clear previous contents
    this.buildingInfoModal.removeAll(true);

    const MODAL_W = 340;
    const MODAL_H = 310;

    // Dimmed backdrop (full screen clickable overlay to close)
    const backdrop = this.add.rectangle(0, 0, 2000, 2000, 0x000000, 0.5)
      .setInteractive({ useHandCursor: false })
      .setOrigin(0.5);
    backdrop.on("pointerdown", () => this.hideBuildingInfoModal());
    this.buildingInfoModal.add(backdrop);

    // Modal background
    const modalBg = this.add.graphics();
    modalBg.fillStyle(0x0d0d1a, 0.97);
    modalBg.fillRoundedRect(-MODAL_W / 2, -MODAL_H / 2, MODAL_W, MODAL_H, 12);
    modalBg.lineStyle(2, 0x44ff44, 0.7);
    modalBg.strokeRoundedRect(-MODAL_W / 2, -MODAL_H / 2, MODAL_W, MODAL_H, 12);
    this.buildingInfoModal.add(modalBg);

    // Glow line at top
    const glowLine = this.add.graphics();
    glowLine.lineStyle(3, 0x00ff88, 0.6);
    glowLine.lineBetween(-MODAL_W / 2 + 20, -MODAL_H / 2 + 3, MODAL_W / 2 - 20, -MODAL_H / 2 + 3);
    this.buildingInfoModal.add(glowLine);

    // Check prerequisites
    const canBuild = this.checkBuildPrerequisites(def);
    const canAfford = this.receiver
      ? this.receiver.plastic >= def.costPlastic && this.receiver.electric >= def.costElectric
      : false;

    // Lock/Unlock icon
    const lockIcon = canBuild ? "🔓" : "🔒";
    const lockColor = canBuild ? "#44ff44" : "#ff4444";
    const lockText = this.add.text(-MODAL_W / 2 + 16, -MODAL_H / 2 + 14, lockIcon, {
      fontSize: "22px",
    }).setOrigin(0, 0);
    this.buildingInfoModal.add(lockText);

    // Title
    const title = this.add.text(0, -MODAL_H / 2 + 16, t(def.labelKey).toUpperCase(), {
      fontSize: "18px",
      fontFamily: "monospace",
      color: lockColor,
      fontStyle: "bold",
    }).setOrigin(0.5, 0);
    this.buildingInfoModal.add(title);

    // Close button
    const closeBtn = this.add.text(MODAL_W / 2 - 16, -MODAL_H / 2 + 12, "✕", {
      fontSize: "18px",
      fontFamily: "monospace",
      color: "#666666",
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    closeBtn.on("pointerover", () => closeBtn.setColor("#ff4444"));
    closeBtn.on("pointerout", () => closeBtn.setColor("#666666"));
    closeBtn.on("pointerdown", () => this.hideBuildingInfoModal());
    this.buildingInfoModal.add(closeBtn);

    // Separator line
    const sep1 = this.add.graphics();
    sep1.lineStyle(1, 0x44ff44, 0.25);
    sep1.lineBetween(-MODAL_W / 2 + 16, -MODAL_H / 2 + 44, MODAL_W / 2 - 16, -MODAL_H / 2 + 44);
    this.buildingInfoModal.add(sep1);

    // Description
    const desc = this.add.text(-MODAL_W / 2 + 20, -MODAL_H / 2 + 54, t(def.descKey), {
      fontSize: "12px",
      fontFamily: "monospace",
      color: "#bbbbbb",
      lineSpacing: 4,
      wordWrap: { width: MODAL_W - 40 },
    });
    this.buildingInfoModal.add(desc);

    // Stats section
    const statsY = -MODAL_H / 2 + 120;
    const sep2 = this.add.graphics();
    sep2.lineStyle(1, 0x44ff44, 0.15);
    sep2.lineBetween(-MODAL_W / 2 + 16, statsY, MODAL_W / 2 - 16, statsY);
    this.buildingInfoModal.add(sep2);

    // Cost
    const costLabel = this.add.text(-MODAL_W / 2 + 20, statsY + 10, t("cost_label"), {
      fontSize: "12px", fontFamily: "monospace", color: "#888888",
    });
    this.buildingInfoModal.add(costLabel);

    const costStr = `${def.costPlastic}🟡` + (def.costElectric > 0 ? `  ${def.costElectric}⚡` : "");
    const costVal = this.add.text(-MODAL_W / 2 + 80, statsY + 10, costStr, {
      fontSize: "13px", fontFamily: "monospace",
      color: canAfford ? "#ffffff" : "#ff6666",
    });
    this.buildingInfoModal.add(costVal);

    // HP
    const hpMap: Record<string, number> = {
      [BuildingType.RESOURCE_PROCESSOR]: BALANCE.PROCESSOR_HP,
      [BuildingType.BARRACKS]: BALANCE.BARRACKS_HP,
      [BuildingType.VEHICLE_FACTORY]: BALANCE.VEHICLE_FACTORY_HP,
      [BuildingType.TOWER_TURRET]: BALANCE.TOWER_TURRET_HP,
      [BuildingType.BUNKER_TURRET]: BALANCE.BUNKER_TURRET_HP,
    };
    const hp = hpMap[def.type] ?? 0;
    const hpLabel = this.add.text(-MODAL_W / 2 + 20, statsY + 30, `${t("hp_label")} ${hp}`, {
      fontSize: "12px", fontFamily: "monospace", color: "#66ff66",
    });
    this.buildingInfoModal.add(hpLabel);

    // Hotkey
    const hotkeyLabel = this.add.text(MODAL_W / 2 - 20, statsY + 30, `${t("hotkey_label")} [${def.hotkey}]`, {
      fontSize: "12px", fontFamily: "monospace", color: "#888888",
    }).setOrigin(1, 0);
    this.buildingInfoModal.add(hotkeyLabel);

    // Requirements section
    const reqY = statsY + 60;
    const sep3 = this.add.graphics();
    sep3.lineStyle(1, 0x44ff44, 0.15);
    sep3.lineBetween(-MODAL_W / 2 + 16, reqY, MODAL_W / 2 - 16, reqY);
    this.buildingInfoModal.add(sep3);

    const reqTitle = this.add.text(-MODAL_W / 2 + 20, reqY + 10, t("requires_label"), {
      fontSize: "12px", fontFamily: "monospace", color: "#ccaa44", fontStyle: "bold",
    });
    this.buildingInfoModal.add(reqTitle);

    const reqIcon = canBuild ? "✓" : "✗";
    const reqColor = canBuild ? "#44ff44" : "#ff4444";
    const reqText = this.add.text(-MODAL_W / 2 + 40, reqY + 28, `${reqIcon} ${t(def.requiresKey)}`, {
      fontSize: "12px", fontFamily: "monospace", color: reqColor,
    });
    this.buildingInfoModal.add(reqText);

    // Unlocks section
    const unlockTitle = this.add.text(-MODAL_W / 2 + 20, reqY + 52, t("unlocks_label"), {
      fontSize: "12px", fontFamily: "monospace", color: "#44aacc", fontStyle: "bold",
    });
    this.buildingInfoModal.add(unlockTitle);

    const unlockText = this.add.text(-MODAL_W / 2 + 40, reqY + 70, `→ ${t(def.unlocksKey)}`, {
      fontSize: "12px", fontFamily: "monospace", color: "#88ccee",
    });
    this.buildingInfoModal.add(unlockText);

    // Build button
    const btnY = MODAL_H / 2 - 50;
    const btnEnabled = canBuild && canAfford;
    const btnBg = this.add.graphics();
    if (btnEnabled) {
      btnBg.fillStyle(0x116611, 0.9);
      btnBg.fillRoundedRect(-70, btnY, 140, 36, 6);
      btnBg.lineStyle(2, 0x44ff44, 0.8);
      btnBg.strokeRoundedRect(-70, btnY, 140, 36, 6);
    } else {
      btnBg.fillStyle(0x333333, 0.7);
      btnBg.fillRoundedRect(-70, btnY, 140, 36, 6);
      btnBg.lineStyle(1, 0x666666, 0.5);
      btnBg.strokeRoundedRect(-70, btnY, 140, 36, 6);
    }
    this.buildingInfoModal.add(btnBg);

    const btnLabel = btnEnabled ? t("build_btn") : (canBuild ? t("no_funds") : t("locked"));
    const btnColor = btnEnabled ? "#44ff44" : "#888888";
    const buildBtn = this.add.text(0, btnY + 18, btnLabel, {
      fontSize: "14px", fontFamily: "monospace", color: btnColor, fontStyle: "bold",
    }).setOrigin(0.5);
    this.buildingInfoModal.add(buildBtn);

    if (btnEnabled) {
      const hitArea = this.add.rectangle(0, btnY + 18, 140, 36, 0x000000, 0)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      hitArea.on("pointerover", () => {
        btnBg.clear();
        btnBg.fillStyle(0x228822, 0.95);
        btnBg.fillRoundedRect(-70, btnY, 140, 36, 6);
        btnBg.lineStyle(2, 0x88ff88, 1);
        btnBg.strokeRoundedRect(-70, btnY, 140, 36, 6);
        buildBtn.setColor("#ffffff");
      });
      hitArea.on("pointerout", () => {
        btnBg.clear();
        btnBg.fillStyle(0x116611, 0.9);
        btnBg.fillRoundedRect(-70, btnY, 140, 36, 6);
        btnBg.lineStyle(2, 0x44ff44, 0.8);
        btnBg.strokeRoundedRect(-70, btnY, 140, 36, 6);
        buildBtn.setColor("#44ff44");
      });
      hitArea.on("pointerdown", () => {
        this.hideBuildingInfoModal();
        if (this.gameScene) {
          this.gameScene.enterBuildMode(def.type);
        }
      });
      this.buildingInfoModal.add(hitArea);
    }

    // Show with animation
    this.buildingInfoModal.setVisible(true);
    this.buildingInfoModal.setScale(0.85);
    this.tweens.add({
      targets: this.buildingInfoModal,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: "Back.easeOut",
    });
  }

  private hideBuildingInfoModal(): void {
    if (!this.buildingInfoModalVisible) return;
    this.buildingInfoModalVisible = false;

    this.tweens.add({
      targets: this.buildingInfoModal,
      alpha: 0,
      scaleX: 0.9,
      scaleY: 0.9,
      duration: 120,
      ease: "Cubic.easeIn",
      onComplete: () => {
        this.buildingInfoModal.setVisible(false);
        this.buildingInfoModal.removeAll(true);
      },
    });
  }

  /** Check if the player meets the prerequisites for building this type */
  private checkBuildPrerequisites(def: BuildingDef): boolean {
    if (!this.receiver) return false;

    // Find HQ tier
    let hqTier = 0;
    for (const b of this.receiver.buildings.values()) {
      if (b.ownerId === this.receiver.playerId && b.type === BuildingType.HQ) {
        hqTier = b.tier ?? 1;
        break;
      }
    }

    // Vehicle Factory and Bunker Turret require HQ Tier 2
    if (def.type === BuildingType.VEHICLE_FACTORY || def.type === BuildingType.BUNKER_TURRET) {
      return hqTier >= 2;
    }

    // All other buildings just require HQ to exist (tier 1+)
    return hqTier >= 1;
  }

  // ══════════════════════════════════════════════════════════
  // Actions
  // ══════════════════════════════════════════════════════════

  private onBuildClick(def: BuildingDef): void {
    if (!this.receiver || !this.gameScene) return;

    // Show building info modal instead of immediately entering build mode
    this.showBuildingInfoModal(def);
  }

  private onTrainClick(def: UnitDef): void {
    if (!this.receiver || !this.sender) return;
    if (
      this.receiver.plastic < def.costPlastic ||
      this.receiver.electric < def.costElectric
    ) return;

    // Find an owned building of the right type that has finished construction
    const requiredBuilding = def.from === "hq" ? "hq" : def.from === "barracks" ? "barracks" : "vehicle_factory";
    for (const b of this.receiver.buildings.values()) {
      if (b.ownerId === this.receiver.playerId && b.type === requiredBuilding && !b.isConstructing) {
        this.sender.trainUnit(b.id, def.type);
        return;
      }
    }
  }

  // ══════════════════════════════════════════════════════════
  // Hotkeys
  // ══════════════════════════════════════════════════════════

  private setupHotkeys(): void {
    // Build hotkeys
    for (const def of BUILDINGS) {
      this.input.keyboard?.on(`keydown-${def.hotkey}`, () => {
        this.onBuildClick(def);
      });
    }
    // Train hotkeys (Shift+1..7 to avoid conflict with ctrl-groups)
    for (const def of UNITS) {
      this.input.keyboard?.on(`keydown-${def.hotkey}`, (event: KeyboardEvent) => {
        if (event.shiftKey) {
          this.onTrainClick(def);
        }
      });
    }
  }

  // ══════════════════════════════════════════════════════════
  // Resize
  // ══════════════════════════════════════════════════════════

  private repositionUI(w: number, h: number): void {
    this.buildPanel?.setPosition(8, h - 230);
    this.trainPanel?.setPosition(w - 188, h - 298);
    this.selectionPanel?.setPosition(w / 2 - 100, h - 45);
    this.buildModeLabel?.setPosition(w / 2, 60);
    this.minimap?.setPosition(w - 172, 46);
    this.upgradePanel?.setPosition(w / 2 - 140, h - 170);
    this.diplomacyPanel?.setPosition(8, h / 2 - 120);
    this.superWeaponPanel?.setPosition(w / 2 - 160, 40);
    this.guidePanel?.setPosition(w / 2 - 160, 100);
  }

  // ══════════════════════════════════════════════════════════
  // Build Order Guide (new player tutorial)
  // ══════════════════════════════════════════════════════════

  private createBuildGuide(w: number): void {
    this.guidePanel = this.add.container(w / 2 - 160, 100);
    this.guidePanel.setScrollFactor(0).setDepth(1200);

    // Background with subtle glow border
    const bg = this.add.graphics();
    bg.fillStyle(0x0a1a0a, 0.92);
    bg.fillRoundedRect(0, 0, 320, 60, 8);
    bg.lineStyle(2, 0x44ff44, 0.6);
    bg.strokeRoundedRect(0, 0, 320, 60, 8);
    this.guidePanel.add(bg);

    // Step label (e.g. "① Build a Processor [Q]")
    this.guideStepText = this.add
      .text(16, 10, "", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#44ff44",
        fontStyle: "bold",
      });
    this.guidePanel.add(this.guideStepText);

    // Description
    this.guideDescText = this.add
      .text(16, 32, "", {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#88bb88",
      });
    this.guidePanel.add(this.guideDescText);

    // Dismiss button (X)
    const dismissBtn = this.add
      .text(298, 6, "✕", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#666666",
      })
      .setInteractive({ useHandCursor: true })
      .on("pointerover", () => dismissBtn.setColor("#ff4444"))
      .on("pointerout", () => dismissBtn.setColor("#666666"))
      .on("pointerdown", () => {
        this.guideDismissed = true;
        this.guidePanel.setVisible(false);
      });
    this.guidePanel.add(dismissBtn);
  }

  /** Determine which guide step to show based on current game state */
  private getGuideStep(): number {
    if (!this.receiver) return 0;

    const pid = this.receiver.playerId;
    let hasProcessor = false;
    let hasBarracks = false;
    let hqTier = 1;
    let scavengerCount = 0;
    let gruntCount = 0;

    for (const b of this.receiver.buildings.values()) {
      if (b.ownerId !== pid) continue;
      if (b.type === BuildingType.RESOURCE_PROCESSOR && !b.isConstructing) hasProcessor = true;
      if (b.type === BuildingType.BARRACKS && !b.isConstructing) hasBarracks = true;
      if (b.type === BuildingType.HQ) hqTier = b.tier ?? 1;
    }
    for (const u of this.receiver.units.values()) {
      if (u.ownerId !== pid) continue;
      if (u.type === UnitType.SCAVENGER) scavengerCount++;
      if (u.type === UnitType.GRUNT) gruntCount++;
    }

    if (!hasProcessor) return 0; // Step 1: Build Processor
    if (scavengerCount < 4) return 1; // Step 2: Train Scavengers (need at least 4)
    if (!hasBarracks) return 2; // Step 3: Build Barracks
    if (gruntCount < 2) return 3; // Step 4: Train Grunts
    if (hqTier < 2) return 4; // Step 5: Upgrade HQ to Tier 2
    if (this.receiver.electric < 150) return 5; // Step 6: Refine Electric (until they have some)
    return 6; // Done — free play
  }

  private updateBuildGuide(): void {
    if (this.guideDismissed || !this.guidePanel) return;

    const step = this.getGuideStep();
    const steps = HUDScene.BUILD_GUIDE_STEPS_KEYS;

    if (step >= steps.length - 1) {
      // "Done" step — show briefly then hide
      const doneStep = steps[steps.length - 1];
      this.guideStepText.setText(t(doneStep.labelKey));
      this.guideDescText.setText(t(doneStep.descKey));
      // Auto-dismiss after 4 seconds
      if (!this.guideDismissed) {
        this.guideDismissed = true;
        this.time.delayedCall(4000, () => {
          this.tweens.add({
            targets: this.guidePanel,
            alpha: 0,
            duration: 800,
            ease: "Power2",
            onComplete: () => this.guidePanel?.setVisible(false),
          });
        });
      }
      return;
    }

    const current = steps[step];
    this.guideStepText.setText(t(current.labelKey));
    this.guideDescText.setText(t(current.descKey));
    this.guidePanel.setVisible(true);

    // Pulse animation for attention
    if (!this.guidePanel.getData("pulsing")) {
      this.guidePanel.setData("pulsing", true);
      this.tweens.add({
        targets: this.guidePanel,
        alpha: { from: 0.85, to: 1 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  // ══════════════════════════════════════════════════════════
  // HQ Upgrade Panel
  // ══════════════════════════════════════════════════════════

  private createUpgradePanel(w: number, h: number): void {
    this.upgradePanel = this.add.container(w / 2 - 140, h - 170);
    this.upgradePanel.setScrollFactor(0).setDepth(1000).setVisible(false);

    // Background — dynamically resized in updateUpgradePanel
    this.upgradePanelBg = this.add.graphics();
    this.upgradePanel.add(this.upgradePanelBg);

    // ── Upgrade Section ──
    this.upgradeTierText = this.add
      .text(140, 10, `${t("hq_tier")} 1 / 3`, {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#ffaa00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.upgradePanel.add(this.upgradeTierText);

    this.upgradeCostText = this.add
      .text(140, 30, "", {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#888888",
      })
      .setOrigin(0.5, 0);
    this.upgradePanel.add(this.upgradeCostText);

    this.upgradeBtn = this.add
      .text(140, 55, t("upgrade_hq"), {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#ffaa00",
        backgroundColor: "#1a1a0a",
        padding: { x: 12, y: 4 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.upgradePanel.add(this.upgradeBtn);

    this.upgradeBtn.on("pointerover", () => this.upgradeBtn.setColor("#ffdd44"));
    this.upgradeBtn.on("pointerout", () => this.upgradeBtn.setColor("#ffaa00"));
    this.upgradeBtn.on("pointerdown", () => this.onUpgradeHQ());

    // ── Refine Section (separator + refine controls) ──
    this.refineSeparator = this.add.graphics();
    this.upgradePanel.add(this.refineSeparator);

    this.refineLabel = this.add
      .text(140, 88, t("refine_electric"), {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#44ccff",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.upgradePanel.add(this.refineLabel);

    this.refineInfoText = this.add
      .text(140, 106, "2🟡 → 1⚡", {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#778899",
      })
      .setOrigin(0.5, 0);
    this.upgradePanel.add(this.refineInfoText);

    // Refine 100 plastic button
    this.refineBtn = this.add
      .text(80, 128, t("refine_100"), {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#44ccff",
        backgroundColor: "#0a1a1a",
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.upgradePanel.add(this.refineBtn);

    this.refineBtn.on("pointerover", () => this.refineBtn.setColor("#77eeff"));
    this.refineBtn.on("pointerout", () => this.refineBtn.setColor("#44ccff"));
    this.refineBtn.on("pointerdown", () => this.onRefine(100));

    // Refine ALL button
    this.refineBtnSmall = this.add
      .text(200, 128, t("refine_all"), {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#44ccff",
        backgroundColor: "#0a1a1a",
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.upgradePanel.add(this.refineBtnSmall);

    this.refineBtnSmall.on("pointerover", () => this.refineBtnSmall.setColor("#77eeff"));
    this.refineBtnSmall.on("pointerout", () => this.refineBtnSmall.setColor("#44ccff"));
    this.refineBtnSmall.on("pointerdown", () => this.onRefine(-1)); // -1 = all
  }

  private updateUpgradePanel(): void {
    if (!this.gameScene || !this.receiver) {
      this.upgradePanel.setVisible(false);
      return;
    }

    const buildingId = this.gameScene.selectedBuildingId;
    if (buildingId === null) {
      this.upgradePanel.setVisible(false);
      return;
    }

    const building = this.receiver.buildings.get(buildingId);
    if (!building || building.type !== BuildingType.HQ || building.ownerId !== this.receiver.playerId) {
      this.upgradePanel.setVisible(false);
      return;
    }

    const tier = building.tier ?? 1;
    this.upgradeTierText.setText(`${t("hq_tier")} ${tier} / 3`);

    if (tier >= 3) {
      this.upgradeCostText.setText(t("max_tier"));
      this.upgradeBtn.setVisible(false);
    } else {
      const nextTier = tier + 1;
      const plasticCost = BALANCE.HQ_UPGRADE_COST_PLASTIC[nextTier - 1];
      const electricCost = BALANCE.HQ_UPGRADE_COST_ELECTRIC[nextTier - 1];
      this.upgradeCostText.setText(
        `${t("upgrade_to")}${nextTier}: ${plasticCost}🟡${electricCost > 0 ? ` ${electricCost}⚡` : ""}  HP: ${BALANCE.HQ_HP[nextTier - 1]}`,
      );
      this.upgradeBtn.setVisible(true);
      const canAfford =
        this.receiver.plastic >= plasticCost &&
        this.receiver.electric >= electricCost;
      this.upgradeBtn.setAlpha(canAfford ? 1 : 0.4);
    }

    // ── Refine section: visible when HQ Tier >= 2 ──
    const showRefine = tier >= 2;
    this.refineSeparator.setVisible(showRefine);
    this.refineLabel.setVisible(showRefine);
    this.refineInfoText.setVisible(showRefine);
    this.refineBtn.setVisible(showRefine);
    this.refineBtnSmall.setVisible(showRefine);

    if (showRefine) {
      const ratio = BALANCE.ELECTRIC_REFINE_RATIO;
      const plasticNeeded = Math.ceil(1 / ratio); // how many plastic per 1 electric
      this.refineInfoText.setText(`${plasticNeeded}🟡 → 1⚡  |  ${t("you_have")} ${this.receiver.plastic}🟡`);

      // Can afford 100 plastic refine?
      const canRefine100 = this.receiver.plastic >= 100;
      this.refineBtn.setAlpha(canRefine100 ? 1 : 0.4);

      const canRefineAny = this.receiver.plastic >= plasticNeeded;
      this.refineBtnSmall.setAlpha(canRefineAny ? 1 : 0.4);
    }

    // Redraw background based on whether refine section is visible
    this.upgradePanelBg.clear();
    const panelW = 280;
    const panelH = showRefine ? 155 : 80;
    this.upgradePanelBg.fillStyle(0x0a0a0a, 0.92);
    this.upgradePanelBg.fillRoundedRect(0, 0, panelW, panelH, 6);
    this.upgradePanelBg.lineStyle(1, 0xffaa00, 0.5);
    this.upgradePanelBg.strokeRoundedRect(0, 0, panelW, panelH, 6);

    if (showRefine) {
      // Draw separator line between upgrade and refine sections
      this.refineSeparator.clear();
      this.refineSeparator.lineStyle(1, 0x44ccff, 0.3);
      this.refineSeparator.lineBetween(10, 78, panelW - 10, 78);
    }

    this.upgradePanel.setVisible(true);
  }

  private onRefine(amount: number): void {
    if (!this.sender || !this.receiver) return;
    const plasticNeeded = Math.ceil(1 / BALANCE.ELECTRIC_REFINE_RATIO);
    if (amount === -1) {
      // Refine ALL — send all available plastic
      if (this.receiver.plastic < plasticNeeded) return;
      this.sender.refineResources(this.receiver.plastic);
    } else {
      if (this.receiver.plastic < amount) return;
      this.sender.refineResources(amount);
    }
  }

  private onUpgradeHQ(): void {
    if (!this.sender || !this.receiver || !this.gameScene) return;

    const buildingId = this.gameScene.selectedBuildingId;
    if (buildingId === null) return;

    const building = this.receiver.buildings.get(buildingId);
    if (!building || building.type !== BuildingType.HQ) return;

    const tier = building.tier ?? 1;
    if (tier >= 3) return;

    const nextTier = tier + 1;
    const plasticCost = BALANCE.HQ_UPGRADE_COST_PLASTIC[nextTier - 1];
    const electricCost = BALANCE.HQ_UPGRADE_COST_ELECTRIC[nextTier - 1];
    if (this.receiver.plastic < plasticCost || this.receiver.electric < electricCost) return;

    this.sender.upgradeBuilding(buildingId, "tier");
  }

  // ══════════════════════════════════════════════════════════
  // Phase 3: Diplomacy Panel
  // ══════════════════════════════════════════════════════════

  private createDiplomacyPanel(h: number): void {
    this.diplomacyPanel = this.add.container(8, h / 2 - 120);
    this.diplomacyPanel.setScrollFactor(0).setDepth(1000);

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRect(0, 0, 190, 260);
    bg.lineStyle(1, 0x4488ff, 0.4);
    bg.strokeRect(0, 0, 190, 260);
    this.diplomacyPanel.add(bg);

    const title = this.add
      .text(95, 8, t("diplomacy_title"), {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#4488ff",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.diplomacyPanel.add(title);

    this.allyStatusText = this.add
      .text(10, 28, t("no_alliance"), {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#888888",
        wordWrap: { width: 170 },
      });
    this.diplomacyPanel.add(this.allyStatusText);

    // Pre-create player entries (up to 7 other players)
    for (let i = 0; i < 7; i++) {
      const y = 52 + i * 26;
      const container = this.add.container(10, y);
      container.setVisible(false);

      const nameText = this.add.text(0, 0, "", {
        fontSize: "10px",
        fontFamily: "monospace",
        color: "#aaaaaa",
      });
      container.add(nameText);

      const actionBtn = this.add
        .text(120, 0, "", {
          fontSize: "10px",
          fontFamily: "monospace",
          color: "#44aaff",
          backgroundColor: "#0a1a2a",
          padding: { x: 4, y: 1 },
        })
        .setInteractive({ useHandCursor: true });
      container.add(actionBtn);

      actionBtn.on("pointerdown", () => {
        const entry = this.diplomacyPlayerBtns[i];
        if (!entry || !this.sender || !this.receiver) return;
        const alliance = this.receiver.alliance;
        const myId = this.receiver.playerId;
        const isAlly =
          alliance &&
          ((alliance.player1Id === myId && alliance.player2Id === entry.playerId) ||
            (alliance.player2Id === myId && alliance.player1Id === entry.playerId));
        if (isAlly) {
          this.sender.betray(entry.playerId);
        } else if (!alliance) {
          this.sender.requestAlliance(entry.playerId);
        }
      });

      this.diplomacyPanel.add(container);
      this.diplomacyPlayerBtns.push({ container, nameText, actionBtn, playerId: 0 });
    }

    // Distress signal button at bottom
    const distressBtn = this.add
      .text(95, 235, t("distress"), {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#ff4444",
        backgroundColor: "#1a0a0a",
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.diplomacyPanel.add(distressBtn);

    distressBtn.on("pointerover", () => distressBtn.setColor("#ff8888"));
    distressBtn.on("pointerout", () => distressBtn.setColor("#ff4444"));
    distressBtn.on("pointerdown", () => {
      this.sender?.sendDistressSignal();
    });
  }

  private updateDiplomacyPanel(): void {
    if (!this.receiver) return;

    const players = this.receiver.players;
    const myId = this.receiver.playerId;
    const alliance = this.receiver.alliance;

    // Update alliance status text
    if (alliance) {
      const allyId = alliance.player1Id === myId ? alliance.player2Id : alliance.player1Id;
      const ally = players.find((p) => p.id === allyId);
      this.allyStatusText.setText(`${t("allied_with")} ${ally?.name ?? t("player") + " " + allyId}`).setColor("#44aaff");
    } else {
      this.allyStatusText.setText(t("no_alliance")).setColor("#888888");
    }

    // Update player entries
    let idx = 0;
    for (const p of players) {
      if (p.id === myId || p.isEliminated) continue;
      if (idx >= this.diplomacyPlayerBtns.length) break;

      const entry = this.diplomacyPlayerBtns[idx];
      entry.playerId = p.id;
      entry.container.setVisible(true);
      entry.nameText.setText(p.name);

      const isAlly =
        alliance &&
        ((alliance.player1Id === myId && alliance.player2Id === p.id) ||
          (alliance.player2Id === myId && alliance.player1Id === p.id));
      if (isAlly) {
        entry.actionBtn.setText(t("betray")).setColor("#ff4444");
      } else if (alliance) {
        entry.actionBtn.setText("—").setColor("#444444");
      } else {
        entry.actionBtn.setText(t("ally")).setColor("#44aaff");
      }
      idx++;
    }

    // Hide unused entries
    for (let i = idx; i < this.diplomacyPlayerBtns.length; i++) {
      this.diplomacyPlayerBtns[i].container.setVisible(false);
    }
  }

  // ══════════════════════════════════════════════════════════
  // Phase 3: Super Weapon Panel
  // ══════════════════════════════════════════════════════════

  private createSuperWeaponPanel(w: number, _h: number): void {
    this.superWeaponPanel = this.add.container(w / 2 - 160, 40);
    this.superWeaponPanel.setScrollFactor(0).setDepth(1000).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x1a0a0a, 0.9);
    bg.fillRect(0, 0, 320, 50);
    bg.lineStyle(1, 0xff4400, 0.5);
    bg.strokeRect(0, 0, 320, 50);
    this.superWeaponPanel.add(bg);

    const weapons = [
      { type: SuperWeaponType.MOLTEN_PLASTIC_BOMB, labelKey: "sw_molten" as const, cost: BALANCE.MOLTEN_BOMB_COST },
      { type: SuperWeaponType.POLYMER_EMP, labelKey: "sw_emp" as const, cost: BALANCE.EMP_COST },
      { type: SuperWeaponType.RESOURCE_FREEZE, labelKey: "sw_freeze" as const, cost: BALANCE.RESOURCE_FREEZE_COST },
    ];

    for (let i = 0; i < weapons.length; i++) {
      const wep = weapons[i];
      const x = 10 + i * 105;

      const btn = this.add
        .text(x, 6, t(wep.labelKey), {
          fontSize: "11px",
          fontFamily: "monospace",
          color: "#ff8844",
          backgroundColor: "#0a0a0a",
          padding: { x: 6, y: 3 },
        })
        .setInteractive({ useHandCursor: true });
      this.superWeaponPanel.add(btn);

      const costText = this.add.text(x, 30, `${wep.cost}⚡`, {
        fontSize: "9px",
        fontFamily: "monospace",
        color: "#666666",
      });
      this.superWeaponPanel.add(costText);

      btn.on("pointerover", () => btn.setColor("#ffaa66"));
      btn.on("pointerout", () => btn.setColor("#ff8844"));
      btn.on("pointerdown", () => {
        if (!this.receiver || !this.gameScene) return;
        if (this.receiver.electric >= wep.cost) {
          this.gameScene.enterSuperWeaponMode(wep.type);
        }
      });

      this.superWeaponBtns.push({ btn, costText });
    }
  }

  private updateSuperWeaponPanel(): void {
    if (!this.receiver) {
      this.superWeaponPanel.setVisible(false);
      return;
    }

    // Check if player has Tier 3 HQ
    let hasTier3 = false;
    for (const b of this.receiver.buildings.values()) {
      if (b.ownerId === this.receiver.playerId && b.type === BuildingType.HQ && (b.tier ?? 1) >= 3) {
        hasTier3 = true;
        break;
      }
    }

    this.superWeaponPanel.setVisible(hasTier3);
    if (!hasTier3) return;

    // Update affordability
    const costs = [BALANCE.MOLTEN_BOMB_COST, BALANCE.EMP_COST, BALANCE.RESOURCE_FREEZE_COST];
    for (let i = 0; i < this.superWeaponBtns.length; i++) {
      const canAfford = this.receiver.electric >= costs[i];
      this.superWeaponBtns[i].btn.setAlpha(canAfford ? 1 : 0.4);
    }
  }

  // ══════════════════════════════════════════════════════════
  // Phase 3: Event Notifications & Callbacks
  // ══════════════════════════════════════════════════════════

  private setupPhase3Callbacks(): void {
    if (!this.receiver) return;

    this.receiver.onEventTriggered = (event) => {
      let msg = "";
      switch (event.type) {
        case GameEventType.ACID_RAIN:
          msg = t("event_acid_rain");
          break;
        case GameEventType.EARTHQUAKE:
          msg = t("event_earthquake");
          break;
        case GameEventType.GARBAGE_SHIP:
          msg = t("event_garbage_ship");
          break;
        case GameEventType.TOXIC_STORM:
          msg = t("event_toxic_storm");
          break;
      }
      this.showEventToast(msg);
    };

    this.receiver.onDistressSignal = (playerId, _x, _y) => {
      const p = this.receiver!.players.find((pl) => pl.id === playerId);
      this.showEventToast(`🆘 ${p?.name ?? t("player")} ${t("requests_help")}`);
    };

    this.receiver.onSuperWeaponFired = (weaponType, playerId, _x, _y) => {
      const p = this.receiver!.players.find((pl) => pl.id === playerId);
      const name = p?.name ?? t("unknown");
      let msg = "";
      switch (weaponType) {
        case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
          msg = `💣 ${name} ${t("sw_fired_molten")}`;
          break;
        case SuperWeaponType.POLYMER_EMP:
          msg = `⚡ ${name} ${t("sw_fired_emp")}`;
          break;
        case SuperWeaponType.RESOURCE_FREEZE:
          msg = `❄ ${name} ${t("sw_fired_freeze")}`;
          break;
      }
      this.showEventToast(msg);
    };

    this.receiver.onAllianceFormed = () => {
      this.showEventToast(t("alliance_formed"));
    };

    this.receiver.onAllianceBroken = (_p1, _p2, reason) => {
      this.showEventToast(`${t("alliance_broken")} ${reason}`);
    };
  }

  private showEventToast(msg: string): void {
    this.eventToast.setText(msg).setVisible(true);
    if (this.eventToastTimer) this.eventToastTimer.destroy();
    this.eventToastTimer = this.time.delayedCall(5000, () => {
      this.eventToast.setVisible(false);
    });
  }

  // ══════════════════════════════════════════════════════════
  // Phase 4: KOTH panel
  // ══════════════════════════════════════════════════════════

  private createKothPanel(w: number): void {
    this.kothPanel = this.add.container(w / 2, 35).setDepth(1100).setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x111122, 0.85);
    bg.fillRect(-160, -15, 320, 90);
    bg.lineStyle(1, 0x4488ff, 0.5);
    bg.strokeRect(-160, -15, 320, 90);
    this.kothPanel.add(bg);

    const title = this.add.text(0, -10, t("koth_title"), {
      fontSize: "12px",
      fontFamily: "monospace",
      color: "#4488ff",
      fontStyle: "bold",
    }).setOrigin(0.5);
    this.kothPanel.add(title);

    this.kothControllerText = this.add.text(0, 8, t("koth_contested"), {
      fontSize: "11px",
      fontFamily: "monospace",
      color: "#aaaaaa",
    }).setOrigin(0.5);
    this.kothPanel.add(this.kothControllerText);
  }

  private updateKothPanel(): void {
    if (!this.receiver?.kothState) {
      this.kothPanel.setVisible(false);
      return;
    }
    this.kothPanel.setVisible(true);

    const koth = this.receiver.kothState;

    // Controller text
    if (koth.controllerId) {
      const p = this.receiver.players.find((pl) => pl.id === koth.controllerId);
      this.kothControllerText.setText(`${t("koth_controlled_by")} ${p?.name ?? t("unknown")}`).setColor("#88ff88");
    } else {
      this.kothControllerText.setText(t("koth_contested")).setColor("#aaaaaa");
    }

    // Remove old timer texts
    for (const t of this.kothTimerTexts) t.destroy();
    this.kothTimerTexts = [];

    // Show hold times for each player
    let i = 0;
    for (const player of this.receiver.players) {
      if (player.isEliminated) continue;
      const seconds = koth.holdTimes[player.id] ?? 0;
      const pct = Math.min(seconds / koth.targetSeconds, 1);
      const txt = this.add.text(-140, 24 + i * 14, `${player.name}: ${seconds}s / ${koth.targetSeconds}s (${Math.floor(pct * 100)}%)`, {
        fontSize: "10px",
        fontFamily: "monospace",
        color: player.id === this.receiver.playerId ? "#88ff88" : "#aaaaaa",
      });
      this.kothPanel.add(txt);
      this.kothTimerTexts.push(txt);
      i++;
    }
  }

  // ══════════════════════════════════════════════════════════
  // Phase 4: Chat panel
  // ══════════════════════════════════════════════════════════

  private createChatPanel(_w: number, h: number): void {
    this.chatPanel = this.add.container(8, h - 220).setDepth(1050);

    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.4);
    bg.fillRect(0, 0, 280, 120);
    this.chatPanel.add(bg);

    // Chat prompt text
    const prompt = this.add.text(4, 122, t("chat_prompt"), {
      fontSize: "10px",
      fontFamily: "monospace",
      color: "#555555",
    });
    this.chatPanel.add(prompt);
  }

  private addChatMessage(playerName: string, message: string): void {
    const y = this.chatMessages.length * 14;
    const txt = this.add.text(4, y, `${playerName}: ${message}`, {
      fontSize: "10px",
      fontFamily: "monospace",
      color: "#cccccc",
      wordWrap: { width: 272 },
    });
    this.chatPanel.add(txt);
    this.chatMessages.push(txt);

    // Keep only last 8 messages
    while (this.chatMessages.length > 8) {
      const old = this.chatMessages.shift();
      old?.destroy();
    }
    // Reposition remaining messages
    for (let i = 0; i < this.chatMessages.length; i++) {
      this.chatMessages[i].setY(i * 14);
    }
  }

  private setupPhase4Callbacks(): void {
    if (!this.receiver) return;

    this.receiver.onKothUpdate = (holdTimes, controllerId) => {
      if (this.receiver?.kothState) {
        this.receiver.kothState.holdTimes = holdTimes;
        this.receiver.kothState.controllerId = controllerId;
      }
      this.updateKothPanel();
    };

    this.receiver.onChat = (_playerId, playerName, message) => {
      this.addChatMessage(playerName, message);
      sfx.chatMessage();
    };

    this.receiver.onPlayerReconnected = (playerId) => {
      const p = this.receiver!.players.find((pl) => pl.id === playerId);
      this.showEventToast(`🔄 ${p?.name ?? t("player")} ${t("reconnected")}`);
    };

    // Chat input via Enter key
    this.input.keyboard?.on("keydown-ENTER", () => {
      if (this.chatInputActive) return;
      this.chatInputActive = true;
      const msg = prompt(t("chat_input_prompt"));
      this.chatInputActive = false;
      if (msg && msg.trim().length > 0 && this.sender) {
        this.sender.chat(msg.trim().substring(0, 200));
      }
    });
  }

  // ══════════════════════════════════════════════════════════
  // Game Over overlay
  // ══════════════════════════════════════════════════════════

  private showGameOver(won: boolean): void {
    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    // Darken everything
    this.add.rectangle(cx, cy, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.7);

    // Result panel
    const panel = this.add.graphics();
    panel.fillStyle(0x111111, 0.95);
    panel.fillRect(cx - 220, cy - 120, 440, 240);
    panel.lineStyle(2, won ? 0x00ff00 : 0xff0000, 0.8);
    panel.strokeRect(cx - 220, cy - 120, 440, 240);

    this.add
      .text(cx, cy - 70, won ? t("victory") : t("defeated"), {
        fontSize: "42px",
        fontFamily: "monospace",
        color: won ? "#00ff00" : "#ff0000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy - 20, won ? t("victory_msg") : t("defeated_msg"), {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#888888",
      })
      .setOrigin(0.5);

    const btn = this.add
      .text(cx, cy + 50, t("back_to_menu"), {
        fontSize: "18px",
        fontFamily: "monospace",
        color: "#00ff00",
        backgroundColor: "#1a2a1a",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    btn.on("pointerover", () => btn.setColor("#88ff88"));
    btn.on("pointerout", () => btn.setColor("#00ff00"));
    btn.on("pointerdown", () => {
      this.scene.stop("GameScene");
      this.scene.stop("HUDScene");
      this.scene.start("MenuScene");
    });
  }

  // ═══════════════════════════════════════════════════════════════
  // Creative Features — Kill Feed, Ping Panel, Day/Night, Callbacks
  // ═══════════════════════════════════════════════════════════════

  private createKillFeedUI(w: number): void {
    // Kill feed texts (right side, below minimap area)
    const startY = 230;
    for (let i = 0; i < BALANCE.KILL_FEED_MAX_ENTRIES; i++) {
      const text = this.add
        .text(w - 10, startY + i * 18, "", {
          fontSize: "11px",
          fontFamily: "monospace",
          color: "#cccccc",
          stroke: "#000000",
          strokeThickness: 1,
        })
        .setOrigin(1, 0)
        .setScrollFactor(0)
        .setDepth(1100)
        .setAlpha(0);
      this.killFeedTexts.push(text);
    }
  }

  private addKillFeedEntry(entry: KillFeedEntry): void {
    // Shift existing entries down
    for (let i = this.killFeedTexts.length - 1; i > 0; i--) {
      this.killFeedTexts[i].setText(this.killFeedTexts[i - 1].text);
      this.killFeedTexts[i].setAlpha(this.killFeedTexts[i - 1].alpha * 0.85);
    }
    // Add new entry at top
    const text = `${entry.killerName} ⚔ ${entry.victimName}`;
    this.killFeedTexts[0].setText(text).setAlpha(1);

    // Fade out oldest
    this.tweens.add({
      targets: this.killFeedTexts[0],
      alpha: 0,
      duration: BALANCE.KILL_FEED_DISPLAY_SECONDS * 1000,
      ease: "Cubic.easeIn",
    });
  }

  private createPingPanel(h: number): void {
    this.pingPanel = this.add.container(10, h / 2 - 80).setDepth(1000).setScrollFactor(0);

    const bg = this.add.rectangle(0, 0, 36, 180, 0x0a0a0a, 0.7).setOrigin(0);
    this.pingPanel.add(bg);

    const pings: { type: PingType; label: string; color: string }[] = [
      { type: PingType.ALERT, label: "⚠", color: "#ffff00" },
      { type: PingType.ATTACK, label: "⚔", color: "#ff4444" },
      { type: PingType.DEFEND, label: "🛡", color: "#4488ff" },
      { type: PingType.HELP, label: "❗", color: "#ff8800" },
      { type: PingType.ON_MY_WAY, label: "➤", color: "#00ff00" },
    ];

    pings.forEach((p, i) => {
      const btn = this.add
        .text(18, 10 + i * 34, p.label, {
          fontSize: "18px",
          color: p.color,
          backgroundColor: "#1a1a1a",
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      btn.on("pointerdown", () => {
        if (this.sender && this.gameScene) {
          // Center of viewport in world coordinates
          const cam = this.gameScene.cameras.main;
          const worldX = cam.scrollX + cam.width / 2;
          const worldY = cam.scrollY + cam.height / 2;
          const tileX = Math.round(worldX / 32); // TILE_SIZE
          const tileY = Math.round(worldY / 32);
          this.sender.sendPing(p.type, tileX, tileY);
        }
      });

      btn.on("pointerover", () => btn.setScale(1.2));
      btn.on("pointerout", () => btn.setScale(1.0));

      this.pingPanel.add(btn);
    });
  }

  private setupCreativeCallbacks(): void {
    if (!this.receiver) return;

    this.receiver.onKillFeed = (entry) => {
      this.addKillFeedEntry(entry);
    };

    this.receiver.onDayNightUpdate = (phase, _progress) => {
      const icons: Record<string, keyof import("../i18n/types.js").TranslationSet> = {
        dawn: "dawn",
        day: "day",
        dusk: "dusk",
        night: "night",
      };
      const colors: Record<string, string> = {
        dawn: "#ff8844",
        day: "#ffcc00",
        dusk: "#8844aa",
        night: "#4466aa",
      };
      this.dayNightText.setText(t(icons[phase] ?? "day"));
      this.dayNightText.setColor(colors[phase] ?? "#ffcc00");
    };
  }
}
