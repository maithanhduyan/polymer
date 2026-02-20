// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Boot Scene (asset loading — real pixel-art sprites)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // ── Loading screen ──
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0a0a, 1);
    bg.fillRect(0, 0, width, height);

    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x1a1a1a, 1);
    progressBox.fillRect(width / 2 - 164, height / 2 - 27, 328, 54);
    progressBox.lineStyle(2, 0x00ff00, 0.4);
    progressBox.strokeRect(width / 2 - 164, height / 2 - 27, 328, 54);

    const progressBar = this.add.graphics();

    const loadingText = this.add
      .text(width / 2, height / 2 - 60, "INITIALIZING POLYMER WARS...", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#00ff00",
      })
      .setOrigin(0.5);

    const percentText = this.add
      .text(width / 2, height / 2, "0%", {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.load.on("progress", (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff00, 1);
      progressBar.fillRect(width / 2 - 156, height / 2 - 19, 312 * value, 38);
      percentText.setText(`${Math.floor(value * 100)}%`);
    });

    this.load.on("complete", () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
      bg.destroy();
    });

    // Generate all sprite textures
    this.generateAllTextures();
  }

  create(): void {
    this.scene.start("LoginScene");
  }

  // ═══════════════════════════════════════════════════════════
  // Texture generation — detailed pixel-art style sprites
  // ═══════════════════════════════════════════════════════════

  private generateAllTextures(): void {
    this.generateTerrainTiles();
    this.generateBuildingSprites();
    this.generateUnitSprites();
    this.generateUITextures();
    this.generateFogTexture();
  }

  // ── Terrain Tiles (32×32) ──────────────────────────────────

  private generateTerrainTiles(): void {
    // Wasteland — cracked dry ground
    this.drawTile("tile_wasteland", (g) => {
      g.fillStyle(0x3a3a2a, 1);
      g.fillRect(0, 0, 32, 32);
      g.lineStyle(1, 0x2a2a1a, 0.6);
      g.lineBetween(4, 8, 16, 12);
      g.lineBetween(16, 12, 20, 6);
      g.lineBetween(10, 20, 24, 26);
      g.lineBetween(24, 26, 28, 22);
      g.fillStyle(0x4a4a3a, 1);
      g.fillRect(6, 14, 2, 2);
      g.fillRect(22, 8, 2, 2);
      g.fillRect(14, 24, 2, 2);
      g.fillRect(26, 18, 2, 1);
      g.fillStyle(0x333322, 0.3);
      g.fillRect(0, 0, 16, 16);
    });

    // Toxic Pool — glowing green liquid
    this.drawTile("tile_toxic_pool", (g) => {
      g.fillStyle(0x1a2a1a, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x22aa22, 0.8);
      g.fillCircle(16, 16, 12);
      g.fillStyle(0x33cc33, 0.6);
      g.fillCircle(14, 14, 8);
      g.fillStyle(0x66ff66, 0.4);
      g.fillCircle(12, 12, 4);
      g.fillStyle(0xaaffaa, 0.3);
      g.fillCircle(11, 11, 2);
      g.fillStyle(0x44ff44, 0.7);
      g.fillCircle(20, 18, 2);
      g.fillCircle(18, 22, 1);
      g.fillCircle(22, 12, 1);
      g.fillStyle(0x2a3a2a, 1);
      g.fillRect(2, 2, 3, 3);
      g.fillRect(26, 4, 4, 3);
      g.fillRect(4, 26, 3, 4);
      g.fillRect(27, 26, 3, 3);
    });

    // Rubble — broken concrete chunks
    this.drawTile("tile_rubble", (g) => {
      g.fillStyle(0x555544, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x666655, 1);
      g.fillRect(2, 4, 8, 6);
      g.fillRect(14, 2, 10, 5);
      g.fillRect(6, 14, 12, 8);
      g.fillRect(22, 12, 7, 9);
      g.fillRect(4, 24, 9, 6);
      g.fillRect(18, 22, 8, 7);
      g.fillStyle(0x444433, 0.7);
      g.fillRect(2, 8, 8, 2);
      g.fillRect(14, 5, 10, 2);
      g.fillRect(6, 20, 12, 2);
      g.fillStyle(0x777766, 0.5);
      g.fillRect(12, 10, 1, 1);
      g.fillRect(26, 6, 1, 1);
      g.fillRect(3, 22, 1, 1);
    });

    // Road — worn asphalt with lane marking
    this.drawTile("tile_road", (g) => {
      g.fillStyle(0x555555, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x4a4a4a, 0.5);
      g.fillRect(0, 0, 32, 4);
      g.fillRect(0, 28, 32, 4);
      g.fillStyle(0x888866, 0.6);
      g.fillRect(14, 2, 4, 8);
      g.fillRect(14, 18, 4, 8);
      g.lineStyle(1, 0x444444, 0.6);
      g.lineBetween(8, 0, 12, 16);
      g.lineBetween(24, 10, 22, 32);
      g.fillStyle(0x3a3a3a, 0.3);
      g.fillRect(6, 0, 2, 32);
      g.fillRect(24, 0, 2, 32);
    });

    // Garbage Dump — piles of colorful trash
    this.drawTile("tile_garbage_dump", (g) => {
      g.fillStyle(0x887733, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0xaa4444, 0.7);
      g.fillRect(4, 6, 6, 4);
      g.fillStyle(0x4444aa, 0.7);
      g.fillRect(14, 2, 5, 5);
      g.fillStyle(0x44aa44, 0.7);
      g.fillRect(22, 8, 7, 4);
      g.fillStyle(0xaaaa44, 0.7);
      g.fillRect(8, 16, 8, 5);
      g.fillStyle(0xaa44aa, 0.6);
      g.fillRect(2, 24, 6, 5);
      g.fillStyle(0x44aaaa, 0.6);
      g.fillRect(20, 20, 8, 6);
      g.fillStyle(0xcc8844, 0.6);
      g.fillRect(12, 26, 6, 4);
      g.fillStyle(0xffffff, 0.15);
      g.fillRect(5, 6, 2, 2);
      g.fillRect(15, 2, 2, 2);
      g.fillRect(23, 8, 2, 2);
      g.fillRect(9, 16, 2, 2);
    });
  }

  // ── Building Sprites ───────────────────────────────────────

  private generateBuildingSprites(): void {
    // HQ — large fortified base (32×32)
    this.drawSprite("hq", 32, 32, (g) => {
      g.fillStyle(0x333355, 1);
      g.fillRect(2, 4, 28, 26);
      g.fillStyle(0x4444aa, 1);
      g.fillRect(4, 6, 24, 22);
      g.fillStyle(0x5555bb, 1);
      g.fillRect(2, 2, 6, 8);
      g.fillRect(24, 2, 6, 8);
      g.fillStyle(0x6666cc, 1);
      g.fillRect(3, 0, 4, 3);
      g.fillRect(25, 0, 4, 3);
      g.fillStyle(0xffff44, 0.8);
      g.fillRect(10, 10, 3, 3);
      g.fillRect(19, 10, 3, 3);
      g.fillRect(14, 10, 4, 3);
      g.fillStyle(0x222244, 1);
      g.fillRect(13, 22, 6, 8);
      g.fillStyle(0xffff44, 0.5);
      g.fillRect(14, 23, 4, 5);
      g.fillStyle(0xff4444, 1);
      g.fillRect(15, 0, 6, 4);
      g.lineStyle(1, 0xffffff, 0.6);
      g.lineBetween(14, 0, 14, 6);
      g.lineStyle(1, 0x222244, 0.8);
      g.strokeRect(2, 2, 28, 28);
    });

    // Resource Processor (24×24)
    this.drawSprite("resource_processor", 24, 24, (g) => {
      g.fillStyle(0x337733, 1);
      g.fillRect(2, 8, 20, 14);
      g.fillStyle(0x555555, 1);
      g.fillRect(4, 0, 4, 10);
      g.fillRect(16, 2, 4, 8);
      g.fillStyle(0x888888, 0.4);
      g.fillCircle(6, -2, 3);
      g.fillCircle(18, 0, 2);
      g.fillStyle(0x66ff66, 0.6);
      g.fillRect(8, 10, 8, 4);
      g.fillStyle(0x444444, 1);
      g.fillRect(2, 20, 20, 3);
      g.fillStyle(0x666666, 1);
      g.fillRect(4, 20, 3, 3);
      g.fillRect(10, 20, 3, 3);
      g.fillRect(16, 20, 3, 3);
      g.fillStyle(0x44ff44, 0.3);
      g.fillRect(6, 14, 12, 2);
      g.lineStyle(1, 0x225522, 0.8);
      g.strokeRect(2, 8, 20, 14);
    });

    // Barracks (28×28)
    this.drawSprite("barracks", 28, 28, (g) => {
      g.fillStyle(0x8b4444, 1);
      g.fillRect(2, 6, 24, 20);
      g.fillStyle(0xaa5555, 1);
      g.fillTriangle(0, 8, 14, 0, 28, 8);
      g.fillStyle(0x773333, 1);
      g.fillRect(2, 6, 24, 2);
      g.fillStyle(0x552222, 1);
      g.fillRect(11, 18, 6, 10);
      g.fillStyle(0xffcc44, 0.6);
      g.fillRect(4, 12, 4, 4);
      g.fillRect(20, 12, 4, 4);
      g.lineStyle(1, 0x663333, 0.8);
      g.lineBetween(6, 12, 6, 16);
      g.lineBetween(4, 14, 8, 14);
      g.lineBetween(22, 12, 22, 16);
      g.lineBetween(20, 14, 24, 14);
      g.fillStyle(0xffff00, 0.6);
      g.fillRect(13, 10, 2, 2);
      g.lineStyle(1, 0x663333, 0.6);
      g.strokeRect(2, 6, 24, 20);
    });

    // Vehicle Factory (32×28)
    this.drawSprite("vehicle_factory", 32, 28, (g) => {
      g.fillStyle(0x888844, 1);
      g.fillRect(0, 6, 32, 22);
      g.fillStyle(0xaaaa55, 1);
      g.fillTriangle(0, 8, 8, 0, 16, 8);
      g.fillTriangle(16, 8, 24, 0, 32, 8);
      g.fillStyle(0x666633, 1);
      g.fillRect(2, 14, 12, 14);
      g.fillRect(18, 14, 12, 14);
      g.lineStyle(1, 0x555522, 0.8);
      for (let y = 16; y < 28; y += 3) {
        g.lineBetween(2, y, 14, y);
        g.lineBetween(18, y, 30, y);
      }
      for (let x = 0; x < 32; x += 4) {
        g.fillStyle(x % 8 === 0 ? 0xffaa00 : 0x222222, 0.8);
        g.fillRect(x, 12, 4, 2);
      }
      g.lineStyle(1, 0x666633, 0.6);
      g.strokeRect(0, 6, 32, 22);
    });

    // Tower Turret (16×24)
    this.drawSprite("tower_turret", 16, 24, (g) => {
      g.fillStyle(0x777777, 1);
      g.fillRect(4, 16, 10, 8);
      g.fillStyle(0x888888, 1);
      g.fillRect(5, 4, 8, 14);
      g.fillStyle(0x999999, 1);
      g.fillRect(2, 2, 14, 4);
      g.fillStyle(0x555555, 1);
      g.fillRect(0, 3, 4, 2);
      g.fillRect(14, 3, 4, 2);
      g.fillStyle(0xffff88, 0.5);
      g.fillCircle(9, 4, 2);
      g.lineStyle(1, 0x666666, 0.4);
      g.lineBetween(5, 8, 13, 8);
      g.lineBetween(5, 12, 13, 12);
      g.lineBetween(9, 4, 9, 16);
      g.lineStyle(1, 0x666666, 0.6);
      g.strokeRect(4, 2, 10, 22);
    });

    // Bunker Turret (20×12)
    this.drawSprite("bunker_turret", 20, 12, (g) => {
      g.fillStyle(0x887766, 1);
      g.fillRect(0, 6, 20, 6);
      g.fillStyle(0x666655, 1);
      g.fillRect(2, 2, 16, 8);
      g.fillStyle(0x222222, 1);
      g.fillRect(4, 4, 12, 2);
      g.fillStyle(0x444444, 1);
      g.fillRect(0, 4, 6, 2);
      g.lineStyle(1, 0x776655, 0.6);
      g.lineBetween(0, 8, 20, 8);
      g.lineBetween(0, 10, 20, 10);
      g.fillStyle(0x998877, 0.5);
      g.fillRect(2, 6, 4, 3);
      g.fillRect(8, 6, 4, 3);
      g.fillRect(14, 6, 4, 3);
      g.lineStyle(1, 0x555544, 0.6);
      g.strokeRect(0, 2, 20, 10);
    });
  }

  // ── Unit Sprites ───────────────────────────────────────────

  private generateUnitSprites(): void {
    // Scavenger (12×12)
    this.drawSprite("scavenger", 12, 12, (g) => {
      g.fillStyle(0xccaa44, 1);
      g.fillRect(4, 4, 4, 6);
      g.fillStyle(0xddbb55, 1);
      g.fillCircle(6, 3, 3);
      g.fillStyle(0x886622, 1);
      g.fillRect(8, 4, 3, 5);
      g.fillRect(4, 10, 2, 2);
      g.fillRect(6, 10, 2, 2);
      g.fillRect(2, 5, 2, 4);
      g.fillStyle(0x000000, 1);
      g.fillRect(5, 2, 1, 1);
    });

    // Grunt (10×10)
    this.drawSprite("grunt", 10, 10, (g) => {
      g.fillStyle(0xcc4444, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0x666666, 1);
      g.fillCircle(5, 2, 2);
      g.fillStyle(0x555555, 1);
      g.fillRect(3, 0, 4, 2);
      g.fillStyle(0x333333, 1);
      g.fillRect(7, 3, 3, 1);
      g.fillRect(8, 4, 2, 1);
      g.fillStyle(0x884422, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
      g.fillStyle(0xff0000, 0.8);
      g.fillRect(5, 2, 1, 1);
    });

    // Sharpshooter (10×10)
    this.drawSprite("sharpshooter", 10, 10, (g) => {
      g.fillStyle(0x44aa44, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0x338833, 0.6);
      g.fillRect(3, 5, 2, 3);
      g.fillStyle(0x448844, 1);
      g.fillCircle(5, 2, 2);
      g.fillRect(3, 0, 5, 2);
      g.fillStyle(0x333333, 1);
      g.fillRect(7, 2, 3, 1);
      g.fillRect(7, 3, 1, 3);
      g.fillStyle(0x6666ff, 0.8);
      g.fillRect(9, 1, 1, 1);
      g.fillStyle(0x336633, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
    });

    // Suicide Bomber (10×10)
    this.drawSprite("suicide_bomber", 10, 10, (g) => {
      g.fillStyle(0xff8800, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0xcc0000, 1);
      g.fillRect(2, 4, 2, 4);
      g.fillRect(6, 4, 2, 4);
      g.fillStyle(0x222222, 1);
      g.fillCircle(5, 2, 2);
      g.fillStyle(0xff4400, 1);
      g.fillRect(4, 2, 1, 1);
      g.fillRect(6, 2, 1, 1);
      g.lineStyle(1, 0xffaa00, 1);
      g.lineBetween(5, 0, 7, 0);
      g.fillStyle(0xffff00, 0.8);
      g.fillRect(7, 0, 2, 1);
      g.fillStyle(0x884400, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
    });

    // Plastic Bulldozer (20×20)
    this.drawSprite("plastic_bulldozer", 20, 20, (g) => {
      g.fillStyle(0x333333, 1);
      g.fillRect(1, 14, 18, 5);
      g.lineStyle(1, 0x444444, 0.6);
      for (let x = 2; x < 18; x += 3) {
        g.lineBetween(x, 14, x, 19);
      }
      g.fillStyle(0x884444, 1);
      g.fillRect(2, 6, 16, 9);
      g.fillStyle(0x996655, 1);
      g.fillRect(10, 2, 8, 8);
      g.fillStyle(0x88ccff, 0.7);
      g.fillRect(12, 3, 5, 4);
      g.fillStyle(0xaaaa44, 1);
      g.fillRect(0, 4, 4, 12);
      g.fillStyle(0xcccc55, 0.6);
      g.fillRect(0, 4, 2, 12);
      g.fillStyle(0x555555, 1);
      g.fillRect(16, 0, 2, 4);
      g.fillStyle(0x888888, 0.4);
      g.fillCircle(17, 0, 2);
      g.lineStyle(1, 0x663333, 0.6);
      g.strokeRect(2, 6, 16, 9);
    });

    // Hot Plastic Sprayer (16×16)
    this.drawSprite("hot_plastic_sprayer", 16, 16, (g) => {
      g.fillStyle(0x333333, 1);
      g.fillRect(1, 12, 14, 4);
      g.fillStyle(0xcc4400, 1);
      g.fillRect(2, 4, 12, 9);
      g.fillStyle(0xff6600, 0.8);
      g.fillRect(3, 5, 6, 7);
      g.fillStyle(0x666666, 1);
      g.fillRect(0, 6, 4, 3);
      g.fillStyle(0xff4400, 0.6);
      g.fillTriangle(0, 6, 0, 9, 0, 7);
      g.fillStyle(0xaa5533, 1);
      g.fillRect(10, 2, 4, 6);
      g.fillStyle(0x88ccff, 0.5);
      g.fillRect(11, 3, 2, 3);
      g.fillStyle(0xffaa00, 0.6);
      g.fillRect(2, 11, 12, 2);
      g.lineStyle(1, 0x993300, 0.6);
      g.strokeRect(2, 4, 12, 9);
    });

    // Recycler Drone (12×12)
    this.drawSprite("recycler_drone", 12, 12, (g) => {
      g.fillStyle(0x6688aa, 0.4);
      g.fillCircle(6, 4, 5);
      g.fillStyle(0x44aaff, 1);
      g.fillRect(3, 3, 6, 5);
      g.fillStyle(0x00ffff, 0.8);
      g.fillCircle(6, 5, 2);
      g.fillStyle(0xffffff, 0.6);
      g.fillCircle(5, 4, 1);
      g.fillStyle(0x3388cc, 1);
      g.fillRect(1, 7, 3, 2);
      g.fillRect(8, 7, 3, 2);
      g.fillStyle(0x226699, 1);
      g.fillRect(0, 8, 2, 3);
      g.fillRect(10, 8, 2, 3);
      g.lineStyle(1, 0xaaccdd, 0.5);
      g.lineBetween(1, 2, 11, 2);
      g.lineBetween(6, 0, 6, 4);
      g.fillStyle(0x44aaff, 0.3);
      g.fillCircle(6, 10, 2);
    });
  }

  // ── UI Textures ────────────────────────────────────────────

  private generateUITextures(): void {
    // Selection ring
    this.drawSprite("selection_ring", 16, 16, (g) => {
      g.lineStyle(1, 0x00ff00, 0.9);
      g.strokeCircle(8, 8, 7);
      g.lineStyle(1, 0x88ff88, 0.4);
      g.strokeCircle(8, 8, 8);
    });

    // Move target indicator
    this.drawSprite("move_target", 12, 12, (g) => {
      g.lineStyle(2, 0x00ff00, 0.8);
      g.lineBetween(6, 0, 6, 4);
      g.lineBetween(6, 8, 6, 12);
      g.lineBetween(0, 6, 4, 6);
      g.lineBetween(8, 6, 12, 6);
      g.strokeCircle(6, 6, 4);
    });

    // Attack target indicator
    this.drawSprite("attack_target", 12, 12, (g) => {
      g.lineStyle(2, 0xff0000, 0.8);
      g.lineBetween(2, 2, 10, 10);
      g.lineBetween(10, 2, 2, 10);
      g.strokeCircle(6, 6, 5);
    });

    // Health bar background
    this.drawSprite("hp_bar_bg", 32, 4, (g) => {
      g.fillStyle(0x000000, 0.8);
      g.fillRect(0, 0, 32, 4);
      g.lineStyle(1, 0x333333, 0.6);
      g.strokeRect(0, 0, 32, 4);
    });

    // Health bar fill
    this.drawSprite("hp_bar_fill", 30, 2, (g) => {
      g.fillStyle(0x00ff00, 1);
      g.fillRect(0, 0, 30, 2);
    });

    // Build panel icon frame
    this.drawSprite("icon_frame", 48, 48, (g) => {
      g.fillStyle(0x1a1a2a, 0.9);
      g.fillRect(0, 0, 48, 48);
      g.lineStyle(2, 0x44ff44, 0.6);
      g.strokeRect(1, 1, 46, 46);
    });

    // Icon frame (selected / hovered)
    this.drawSprite("icon_frame_active", 48, 48, (g) => {
      g.fillStyle(0x223322, 0.9);
      g.fillRect(0, 0, 48, 48);
      g.lineStyle(2, 0x88ff88, 1);
      g.strokeRect(1, 1, 46, 46);
      g.fillStyle(0x88ff88, 0.6);
      g.fillRect(0, 0, 6, 2);
      g.fillRect(0, 0, 2, 6);
      g.fillRect(42, 0, 6, 2);
      g.fillRect(46, 0, 2, 6);
      g.fillRect(0, 46, 6, 2);
      g.fillRect(0, 42, 2, 6);
      g.fillRect(42, 46, 6, 2);
      g.fillRect(46, 42, 2, 6);
    });

    // Minimap frame
    this.drawSprite("minimap_frame", 160, 160, (g) => {
      g.fillStyle(0x0a0a0a, 0.85);
      g.fillRect(0, 0, 160, 160);
      g.lineStyle(2, 0x00ff00, 0.5);
      g.strokeRect(1, 1, 158, 158);
    });

    // Button backgrounds
    this.drawSprite("btn_bg", 120, 36, (g) => {
      g.fillStyle(0x1a2a1a, 0.95);
      g.fillRect(0, 0, 120, 36);
      g.lineStyle(1, 0x44ff44, 0.6);
      g.strokeRect(0, 0, 120, 36);
    });

    this.drawSprite("btn_bg_hover", 120, 36, (g) => {
      g.fillStyle(0x2a3a2a, 0.95);
      g.fillRect(0, 0, 120, 36);
      g.lineStyle(2, 0x88ff88, 0.9);
      g.strokeRect(0, 0, 120, 36);
    });

    this.drawSprite("btn_bg_disabled", 120, 36, (g) => {
      g.fillStyle(0x1a1a1a, 0.7);
      g.fillRect(0, 0, 120, 36);
      g.lineStyle(1, 0x333333, 0.4);
      g.strokeRect(0, 0, 120, 36);
    });
  }

  // ── Fog of War Texture ─────────────────────────────────────

  private generateFogTexture(): void {
    this.drawTile("fog_full", (g) => {
      g.fillStyle(0x000000, 1);
      g.fillRect(0, 0, 32, 32);
    });

    this.drawTile("fog_explored", (g) => {
      g.fillStyle(0x000000, 0.6);
      g.fillRect(0, 0, 32, 32);
    });

    this.drawTile("fog_half_top", (g) => {
      g.fillStyle(0x000000, 0.7);
      g.fillRect(0, 0, 32, 16);
      g.fillStyle(0x000000, 0.3);
      g.fillRect(0, 16, 32, 8);
      g.fillStyle(0x000000, 0.1);
      g.fillRect(0, 24, 32, 8);
    });
  }

  // ── Helper Methods ─────────────────────────────────────────

  private drawTile(key: string, draw: (g: Phaser.GameObjects.Graphics) => void): void {
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, 32, 32);
    g.destroy();
  }

  private drawSprite(
    key: string,
    w: number,
    h: number,
    draw: (g: Phaser.GameObjects.Graphics) => void,
  ): void {
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }
}
