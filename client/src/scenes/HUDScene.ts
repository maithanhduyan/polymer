// ═══════════════════════════════════════════════════════════════
// Polymer Wars — HUD Scene (overlay UI with Build Menu)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BALANCE, BuildingType, UnitType } from "@polymer/shared";
import type { StateReceiver } from "../networking/StateReceiver.js";
import type { CommandSender } from "../networking/CommandSender.js";
import type { GameScene } from "./GameScene.js";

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
  label: string;
  costSoft: number;
  costHard: number;
  hotkey: string;
}

const BUILDINGS: BuildingDef[] = [
  {
    type: BuildingType.RESOURCE_PROCESSOR,
    label: "Processor",
    costSoft: BALANCE.PROCESSOR_COST_SOFT,
    costHard: BALANCE.PROCESSOR_COST_HARD,
    hotkey: "Q",
  },
  {
    type: BuildingType.BARRACKS,
    label: "Barracks",
    costSoft: BALANCE.BARRACKS_COST_SOFT,
    costHard: BALANCE.BARRACKS_COST_HARD,
    hotkey: "W",
  },
  {
    type: BuildingType.VEHICLE_FACTORY,
    label: "Vehicle Fac.",
    costSoft: BALANCE.VEHICLE_FACTORY_COST_SOFT,
    costHard: BALANCE.VEHICLE_FACTORY_COST_HARD,
    hotkey: "E",
  },
  {
    type: BuildingType.TOWER_TURRET,
    label: "Tower",
    costSoft: BALANCE.TOWER_TURRET_COST_SOFT,
    costHard: BALANCE.TOWER_TURRET_COST_HARD,
    hotkey: "R",
  },
  {
    type: BuildingType.BUNKER_TURRET,
    label: "Bunker",
    costSoft: BALANCE.BUNKER_TURRET_COST_SOFT,
    costHard: BALANCE.BUNKER_TURRET_COST_HARD,
    hotkey: "T",
  },
];

// ── Unit definitions for training menu ──
interface UnitDef {
  type: UnitType;
  label: string;
  costSoft: number;
  costHard: number;
  from: "barracks" | "vehicle_factory";
  hotkey: string;
}

const UNITS: UnitDef[] = [
  { type: UnitType.SCAVENGER, label: "Scavenger", costSoft: 30, costHard: 0, from: "barracks", hotkey: "1" },
  { type: UnitType.GRUNT, label: "Grunt", costSoft: 50, costHard: 0, from: "barracks", hotkey: "2" },
  { type: UnitType.SHARPSHOOTER, label: "Sharpshooter", costSoft: 80, costHard: 20, from: "barracks", hotkey: "3" },
  { type: UnitType.SUICIDE_BOMBER, label: "Bomber", costSoft: 30, costHard: 30, from: "barracks", hotkey: "4" },
  { type: UnitType.PLASTIC_BULLDOZER, label: "Bulldozer", costSoft: 200, costHard: 100, from: "vehicle_factory", hotkey: "5" },
  { type: UnitType.HOT_PLASTIC_SPRAYER, label: "Sprayer", costSoft: 150, costHard: 150, from: "vehicle_factory", hotkey: "6" },
  { type: UnitType.RECYCLER_DRONE, label: "Recycler", costSoft: 100, costHard: 50, from: "vehicle_factory", hotkey: "7" },
];

export class HUDScene extends Phaser.Scene {
  private receiver?: StateReceiver;
  private sender?: CommandSender;
  private gameScene?: GameScene;

  // Resource bar
  private softText!: Phaser.GameObjects.Text;
  private hardText!: Phaser.GameObjects.Text;
  private unitCountText!: Phaser.GameObjects.Text;

  // Build panel
  private buildPanel!: Phaser.GameObjects.Container;
  private buildButtons: Phaser.GameObjects.Container[] = [];

  // Train panel
  private trainPanel!: Phaser.GameObjects.Container;
  private trainButtons: Phaser.GameObjects.Container[] = [];

  // Selection info
  private selectionPanel!: Phaser.GameObjects.Container;
  private selectionText!: Phaser.GameObjects.Text;

  // Tooltip
  private tooltip!: Phaser.GameObjects.Container;
  private tooltipText!: Phaser.GameObjects.Text;

  // Build mode label
  private buildModeLabel!: Phaser.GameObjects.Text;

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

    // ── Hotkeys ──
    this.setupHotkeys();

    // Handle resize
    this.scale.on("resize", (size: Phaser.Structs.Size) => {
      this.repositionUI(size.width, size.height);
    });
  }

  update(): void {
    if (!this.receiver) return;

    // Resources
    this.softText.setText(`🟡 ${Math.floor(this.receiver.softPlastic)}`);
    this.hardText.setText(`🔴 ${Math.floor(this.receiver.hardPlastic)}`);

    // Unit count
    let myUnits = 0;
    for (const u of this.receiver.units.values()) {
      if (u.ownerId === this.receiver.playerId) myUnits++;
    }
    this.unitCountText.setText(`⚔ ${myUnits}/${BALANCE.MAX_UNITS_PER_PLAYER}`);

    // Update build button affordability
    for (let i = 0; i < BUILDINGS.length; i++) {
      const def = BUILDINGS[i];
      const btn = this.buildButtons[i];
      if (!btn) continue;
      const canAfford =
        this.receiver.softPlastic >= def.costSoft &&
        this.receiver.hardPlastic >= def.costHard;
      btn.setAlpha(canAfford ? 1 : 0.4);
    }

    // Update train button affordability
    for (let i = 0; i < UNITS.length; i++) {
      const def = UNITS[i];
      const btn = this.trainButtons[i];
      if (!btn) continue;
      const canAfford =
        this.receiver.softPlastic >= def.costSoft &&
        this.receiver.hardPlastic >= def.costHard;
      btn.setAlpha(canAfford ? 1 : 0.4);
    }

    // Update selection info
    if (this.gameScene) {
      const sel = this.gameScene.selectedUnitIds;
      if (sel.length > 0) {
        this.selectionPanel.setVisible(true);
        this.selectionText.setText(`Selected: ${sel.length} unit${sel.length > 1 ? "s" : ""}`);
      } else {
        this.selectionPanel.setVisible(false);
      }

      // Build mode label
      if (this.gameScene.buildMode) {
        this.buildModeLabel.setVisible(true);
        this.buildModeLabel.setText(
          `🔨 PLACING: ${this.gameScene.buildMode.replace(/_/g, " ").toUpperCase()} — Click to place, ESC/Right-click to cancel`,
        );
      } else {
        this.buildModeLabel.setVisible(false);
      }
    }
  }

  // ══════════════════════════════════════════════════════════
  // UI Creation
  // ══════════════════════════════════════════════════════════

  private createResourceBar(w: number): void {
    const bar = this.add.container(0, 0);

    // Background
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRect(0, 0, w, 36);
    bg.lineStyle(1, 0x00ff00, 0.3);
    bg.lineBetween(0, 36, w, 36);
    bar.add(bg);

    this.softText = this.add
      .text(16, 8, "🟡 0", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#ffff00",
      })
      .setScrollFactor(0);
    bar.add(this.softText);

    this.hardText = this.add
      .text(140, 8, "🔴 0", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#ff4444",
      })
      .setScrollFactor(0);
    bar.add(this.hardText);

    this.unitCountText = this.add
      .text(280, 8, "⚔ 0/50", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#88aaff",
      })
      .setScrollFactor(0);
    bar.add(this.unitCountText);

    bar.setScrollFactor(0).setDepth(1000);
  }

  private createBuildPanel(h: number): void {
    this.buildPanel = this.add.container(8, h - 230);
    this.buildPanel.setScrollFactor(0).setDepth(1000);

    // Panel background
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRect(0, 0, 180, 225);
    bg.lineStyle(1, 0x00ff00, 0.3);
    bg.strokeRect(0, 0, 180, 225);
    this.buildPanel.add(bg);

    // Title
    const title = this.add
      .text(90, 8, "🏗 BUILD", {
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

  private createBuildButton(x: number, y: number, def: BuildingDef, _idx: number): Phaser.GameObjects.Container {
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

    // Label + cost
    const label = this.add
      .text(36, 2, `[${def.hotkey}] ${def.label}`, {
        fontSize: "11px",
        fontFamily: "monospace",
        color: "#cccccc",
      });
    btn.add(label);

    const cost = this.add
      .text(36, 17, `${def.costSoft}🟡 ${def.costHard > 0 ? def.costHard + "🔴" : ""}`, {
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
        `${def.label}\nCost: ${def.costSoft} Soft${def.costHard > 0 ? `, ${def.costHard} Hard` : ""}\nHotkey: ${def.hotkey}`,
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

    // Panel bg
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRect(0, 0, 180, 293);
    bg.lineStyle(1, 0x00ff00, 0.3);
    bg.strokeRect(0, 0, 180, 293);
    this.trainPanel.add(bg);

    // Title
    const title = this.add
      .text(90, 8, "⚔ TRAIN", {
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

    const label = this.add.text(34, 1, `[${def.hotkey}] ${def.label}`, {
      fontSize: "10px",
      fontFamily: "monospace",
      color: "#cccccc",
    });
    btn.add(label);

    const cost = this.add.text(34, 16, `${def.costSoft}🟡 ${def.costHard > 0 ? def.costHard + "🔴" : ""}`, {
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
        `${def.label} (${def.from === "barracks" ? "Barracks" : "Vehicle Factory"})\nHP: ${stats.hp}  DPS: ${stats.dps}  Speed: ${stats.speed}\nCost: ${def.costSoft} Soft${def.costHard > 0 ? `, ${def.costHard} Hard` : ""}\nHotkey: ${def.hotkey}`,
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
  // Actions
  // ══════════════════════════════════════════════════════════

  private onBuildClick(def: BuildingDef): void {
    if (!this.receiver || !this.gameScene) return;
    if (
      this.receiver.softPlastic < def.costSoft ||
      this.receiver.hardPlastic < def.costHard
    ) return;

    this.gameScene.enterBuildMode(def.type);
  }

  private onTrainClick(def: UnitDef): void {
    if (!this.receiver || !this.sender) return;
    if (
      this.receiver.softPlastic < def.costSoft ||
      this.receiver.hardPlastic < def.costHard
    ) return;

    // Find an owned building of the right type
    const requiredBuilding = def.from === "barracks" ? "barracks" : "vehicle_factory";
    for (const b of this.receiver.buildings.values()) {
      if (b.ownerId === this.receiver.playerId && b.type === requiredBuilding) {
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
    // Train hotkeys
    for (const def of UNITS) {
      this.input.keyboard?.on(`keydown-${def.hotkey}`, () => {
        this.onTrainClick(def);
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
      .text(cx, cy - 70, won ? "🏆 VICTORY!" : "💀 DEFEATED", {
        fontSize: "42px",
        fontFamily: "monospace",
        color: won ? "#00ff00" : "#ff0000",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy - 20, won ? "You are the last one standing." : "Your HQ has been destroyed.", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#888888",
      })
      .setOrigin(0.5);

    const btn = this.add
      .text(cx, cy + 50, "[ BACK TO MENU ]", {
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
}
