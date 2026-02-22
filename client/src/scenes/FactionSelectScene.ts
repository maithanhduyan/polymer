// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Faction Select Scene (Phase 6: Identity)
// ═══════════════════════════════════════════════════════════════
//
// Displayed in the lobby after joining a room. Players pick a
// faction from the 8 available, each with unique glow color,
// bonuses, and lore. Real-time updates show which factions are
// already taken by other players.
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import {
  FactionId,
  FACTIONS,
  getAllFactionIds,
  type FactionConfig,
} from "@polymer/shared";
import type { CommandSender } from "../networking/CommandSender.js";
import type { Socket } from "../networking/Socket.js";
import type { StateReceiver } from "../networking/StateReceiver.js";
import { sfx } from "../audio/SFXManager.js";
import { i18n, t } from "../i18n/index.js";

interface FactionCardUI {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Rectangle;
  nameText: Phaser.GameObjects.Text;
  taglineText: Phaser.GameObjects.Text;
  glowBorder: Phaser.GameObjects.Rectangle;
  bonusText: Phaser.GameObjects.Text;
  factionId: FactionId;
  isTaken: boolean;
}

export class FactionSelectScene extends Phaser.Scene {
  // @ts-ignore kept for future use
  private socket!: Socket;
  private sender!: CommandSender;
  private receiver!: StateReceiver;
  private cards: FactionCardUI[] = [];
  private selectedFactionId: FactionId | null = null;
  // @ts-ignore used for layout reference
  private titleText!: Phaser.GameObjects.Text;
  // @ts-ignore used for layout reference
  private subtitleText!: Phaser.GameObjects.Text;
  private confirmBtn!: Phaser.GameObjects.Container;
  private takenFactions = new Set<FactionId>();
  // @ts-ignore used for state tracking
  private confirmed = false;
  private i18nHandler!: () => void;

  constructor() {
    super({ key: "FactionSelectScene" });
  }

  init(data: { socket: Socket; sender: CommandSender; receiver: StateReceiver }) {
    this.socket = data.socket;
    this.sender = data.sender;
    this.receiver = data.receiver;
  }

  create(): void {
    const { width, height } = this.cameras.main;

    // Dark overlay background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0a0a, 0.95);

    // Title
    this.titleText = this.add
      .text(width / 2, 30, t("choose_faction"), {
        fontFamily: "monospace",
        fontSize: "24px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.subtitleText = this.add
      .text(width / 2, 58, t("faction_subtitle"), {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#888888",
      })
      .setOrigin(0.5)
      .setDepth(10);

    // Build faction cards in 2 rows of 4 — responsive sizing
    const allFactions = getAllFactionIds();
    const cols = 4;
    const rows = 2;
    const padding = 24;
    const topOffset = 95; // space for title + subtitle
    const bottomOffset = 80; // space for confirm button
    const gap = 12;
    const availW = width - padding * 2;
    const availH = height - topOffset - bottomOffset;
    const cardW = Math.min(200, (availW - (cols - 1) * gap) / cols);
    const cardH = Math.min(180, (availH - (rows - 1) * gap) / rows);
    const startX = width / 2 - ((cols * cardW + (cols - 1) * gap) / 2) + cardW / 2;
    const startY = topOffset + cardH / 2;

    allFactions.forEach((factionId, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gap);
      const cy = startY + row * (cardH + gap);

      const card = this.createFactionCard(factionId, cx, cy, cardW, cardH);
      this.cards.push(card);
    });

    // Confirm button
    this.confirmBtn = this.createConfirmButton(width / 2, height - 45);
    this.confirmBtn.setDepth(10);

    // Listen via StateReceiver callbacks
    this.confirmed = false;

    // i18n handler
    this.i18nHandler = () => {
      this.titleText.setText(t("choose_faction"));
      this.subtitleText.setText(t("faction_subtitle"));
      // Update confirm button text
      const confirmText = this.confirmBtn.getAt(1) as Phaser.GameObjects.Text;
      if (confirmText) confirmText.setText(t("confirm_faction"));
    };
    i18n.on("change", this.i18nHandler);

    this.receiver.onFactionConfirmed = (playerId, factionId) => {
      // If it's us, mark confirmed and close scene
      if (playerId === this.receiver.playerId) {
        this.confirmed = true;
        this.selectedFactionId = factionId;
        // Brief feedback then close
        this.time.delayedCall(400, () => {
          this.scene.stop("FactionSelectScene");
          this.scene.resume("MenuScene");
        });
      }
      // Update taken state regardless
      this.takenFactions.add(factionId);
      this.refreshTakenState();
    };

    this.receiver.onFactionRejected = (reason) => {
      this.showError(reason);
    };

    this.receiver.onFactionList = (factions) => {
      this.takenFactions.clear();
      for (const f of factions) {
        if (f.taken) this.takenFactions.add(f.id);
      }
      this.refreshTakenState();
    };
  }

  private createFactionCard(
    factionId: FactionId,
    cx: number,
    cy: number,
    w: number,
    h: number,
  ): FactionCardUI {
    const faction = FACTIONS[factionId] as FactionConfig;
    const glowColorNum = parseInt(faction.colors.glowColor.replace("#", ""), 16);

    const container = this.add.container(cx, cy);

    // Background
    const bg = this.add.rectangle(0, 0, w, h, 0x1a1a2e, 0.9).setStrokeStyle(2, 0x333333);
    container.add(bg);

    // Glow border (hidden until selected)
    const glowBorder = this.add
      .rectangle(0, 0, w + 4, h + 4, glowColorNum, 0)
      .setStrokeStyle(3, glowColorNum);
    glowBorder.setAlpha(0);
    container.add(glowBorder);

    // Faction name
    const nameText = this.add
      .text(0, -h / 2 + 20, faction.name, {
        fontFamily: "monospace",
        fontSize: "16px",
        color: faction.colors.glowColor,
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    container.add(nameText);

    // Tagline
    const taglineText = this.add
      .text(0, -h / 2 + 42, faction.tagline, {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#aaaaaa",
        wordWrap: { width: w - 20 },
      })
      .setOrigin(0.5, 0);
    container.add(taglineText);

    // Bonus summary
    const bonusLines = this.formatBonuses(faction);
    const bonusText = this.add
      .text(0, 10, bonusLines, {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#66ff66",
        wordWrap: { width: w - 20 },
        align: "center",
      })
      .setOrigin(0.5, 0);
    container.add(bonusText);

    // Difficulty
    const diffMap: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };
    const diffNum = diffMap[faction.difficulty] ?? 2;
    const diffStars = "★".repeat(diffNum) + "☆".repeat(3 - diffNum);
    const diffText = this.add
      .text(0, h / 2 - 22, `${t("difficulty_label")} ${diffStars}`, {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#ffcc00",
      })
      .setOrigin(0.5);
    container.add(diffText);

    // Interactive
    bg.setInteractive({ useHandCursor: true });
    bg.on("pointerover", () => {
      if (!this.takenFactions.has(factionId)) {
        bg.setFillStyle(0x2a2a4e, 0.95);
      }
    });
    bg.on("pointerout", () => {
      if (this.selectedFactionId !== factionId) {
        bg.setFillStyle(0x1a1a2e, 0.9);
      }
    });
    bg.on("pointerdown", () => {
      if (this.takenFactions.has(factionId)) return;
      this.selectFaction(factionId);
      sfx.select();
    });

    return { container, bg, nameText, taglineText, glowBorder, bonusText, factionId, isTaken: false };
  }

  private formatBonuses(faction: FactionConfig): string {
    const b = faction.bonuses;
    const lines: string[] = [];
    if (b.damageMultiplier !== 1) lines.push(`ATK: ${b.damageMultiplier > 1 ? "+" : ""}${Math.round((b.damageMultiplier - 1) * 100)}%`);
    if (b.moveSpeedMultiplier !== 1) lines.push(`SPD: ${b.moveSpeedMultiplier > 1 ? "+" : ""}${Math.round((b.moveSpeedMultiplier - 1) * 100)}%`);
    if (b.hpMultiplier !== 1) lines.push(`HP: ${b.hpMultiplier > 1 ? "+" : ""}${Math.round((b.hpMultiplier - 1) * 100)}%`);
    if (b.productionMultiplier !== 1) lines.push(`RES: ${b.productionMultiplier > 1 ? "+" : ""}${Math.round((b.productionMultiplier - 1) * 100)}%`);
    if (b.buildingCostMultiplier !== 1) lines.push(`BLD: ${b.buildingCostMultiplier < 1 ? "" : "+"}${Math.round((b.buildingCostMultiplier - 1) * 100)}%`);
    if (b.visionMultiplier !== 1) lines.push(`VIS: ${b.visionMultiplier > 1 ? "+" : ""}${Math.round((b.visionMultiplier - 1) * 100)}%`);
    if (b.pollutionMultiplier !== 1) lines.push(`POL: ${b.pollutionMultiplier > 1 ? "+" : ""}${Math.round((b.pollutionMultiplier - 1) * 100)}%`);
    return lines.join(" | ") || t("balanced");
  }

  private selectFaction(factionId: FactionId): void {
    this.selectedFactionId = factionId;

    // Update card visuals
    for (const card of this.cards) {
      if (card.factionId === factionId) {
        card.glowBorder.setAlpha(1);
        card.bg.setFillStyle(0x2a2a4e, 0.95);
        card.bg.setStrokeStyle(2, parseInt(FACTIONS[factionId].colors.glowColor.replace("#", ""), 16));
      } else {
        card.glowBorder.setAlpha(0);
        if (!card.isTaken) {
          card.bg.setFillStyle(0x1a1a2e, 0.9);
          card.bg.setStrokeStyle(2, 0x333333);
        }
      }
    }

    // Enable confirm button
    this.setConfirmEnabled(true);
  }

  private refreshTakenState(): void {
    for (const card of this.cards) {
      const taken = this.takenFactions.has(card.factionId);
      card.isTaken = taken;
      if (taken && card.factionId !== this.selectedFactionId) {
        card.bg.setAlpha(0.4);
        card.nameText.setAlpha(0.4);
        card.bonusText.setAlpha(0.4);
      } else {
        card.bg.setAlpha(1);
        card.nameText.setAlpha(1);
        card.bonusText.setAlpha(1);
      }
    }
  }

  private createConfirmButton(x: number, y: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, 200, 44, 0x333333, 0.8).setStrokeStyle(2, 0x555555);
    const text = this.add
      .text(0, 0, t("confirm_faction"), {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#888888",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    container.add([bg, text]);
    container.setAlpha(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on("pointerdown", () => {
      if (this.selectedFactionId) {
        this.sender.selectFaction(this.selectedFactionId);
        sfx.select();
      }
    });
    return container;
  }

  private setConfirmEnabled(enabled: boolean): void {
    this.confirmBtn.setAlpha(enabled ? 1 : 0.5);
  }

  private showError(msg: string): void {
    const { width, height } = this.cameras.main;
    const errorText = this.add
      .text(width / 2, height - 100, msg, {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#ff4444",
      })
      .setOrigin(0.5);
    this.time.delayedCall(3000, () => errorText.destroy());
  }

  shutdown(): void {
    // Cleanup StateReceiver callbacks
    if (this.receiver) {
      this.receiver.onFactionConfirmed = undefined;
      this.receiver.onFactionRejected = undefined;
      this.receiver.onFactionList = undefined;
    }
    // Cleanup i18n
    i18n.off("change", this.i18nHandler);
  }
}
