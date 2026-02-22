// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Boot Scene (asset loading — real pixel-art sprites)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { t } from "../i18n/index.js";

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
      .text(width / 2, height / 2 - 60, t("initializing"), {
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

  // ── Terrain Tiles (32×32) — Enhanced pixel-art with depth ──

  private generateTerrainTiles(): void {
    // Wasteland — cracked dry ground with depth and variation
    this.drawTile("tile_wasteland", (g) => {
      // Base gradient (darker bottom, lighter top for depth)
      g.fillStyle(0x3d3d2c, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x434332, 1);
      g.fillRect(0, 0, 32, 14);
      g.fillStyle(0x363624, 1);
      g.fillRect(0, 22, 32, 10);

      // Surface texture - scattered pebbles
      g.fillStyle(0x4a4a38, 1);
      g.fillRect(3, 5, 2, 1); g.fillRect(10, 3, 1, 1); g.fillRect(18, 7, 2, 1);
      g.fillRect(25, 2, 1, 2); g.fillRect(7, 15, 1, 1); g.fillRect(28, 14, 2, 1);
      g.fillRect(5, 22, 1, 1); g.fillRect(14, 26, 2, 1); g.fillRect(22, 24, 1, 1);

      // Cracks with shadow (dark line + lighter line offset for 3D)
      g.lineStyle(1, 0x272718, 0.8);
      g.lineBetween(3, 9, 12, 13); g.lineBetween(12, 13, 18, 8);
      g.lineBetween(8, 21, 20, 27); g.lineBetween(20, 27, 26, 23);
      g.lineBetween(22, 11, 29, 16);
      g.lineStyle(1, 0x50503e, 0.35);
      g.lineBetween(4, 10, 13, 14); g.lineBetween(13, 14, 19, 9);
      g.lineBetween(9, 22, 21, 28);

      // Tiny highlight dust specks
      g.fillStyle(0x5a5a48, 0.5);
      g.fillRect(1, 1, 1, 1); g.fillRect(15, 10, 1, 1); g.fillRect(29, 4, 1, 1);
      g.fillRect(8, 28, 1, 1); g.fillRect(24, 19, 1, 1);

      // Subtle dithered shadow patches
      g.fillStyle(0x2e2e20, 0.2);
      for (let dy = 0; dy < 8; dy++) {
        for (let dx = 0; dx < 8; dx++) {
          if ((dx + dy) % 3 === 0) g.fillRect(dx * 2 + 14, dy * 2 + 4, 1, 1);
        }
      }
    });

    // Toxic Pool — glowing green liquid with caustic reflections
    this.drawTile("tile_toxic_pool", (g) => {
      // Dark soil border
      g.fillStyle(0x1c2c1a, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x222e1e, 1);
      g.fillRect(1, 1, 30, 30);

      // Liquid layers (deep → surface)
      g.fillStyle(0x187018, 0.9);
      g.fillCircle(16, 16, 13);
      g.fillStyle(0x1f8e1f, 0.85);
      g.fillCircle(15, 15, 11);
      g.fillStyle(0x28aa28, 0.7);
      g.fillCircle(14, 14, 9);
      g.fillStyle(0x38cc38, 0.5);
      g.fillCircle(13, 13, 6);

      // Specular highlights (surface reflection)
      g.fillStyle(0x66ff66, 0.45);
      g.fillCircle(11, 11, 3);
      g.fillStyle(0xaaffaa, 0.35);
      g.fillCircle(10, 10, 1.5);
      g.fillStyle(0xeeffee, 0.25);
      g.fillRect(9, 9, 1, 1);

      // Bubble spots
      g.fillStyle(0x55ff55, 0.6);
      g.fillCircle(20, 18, 1.5);
      g.fillCircle(18, 22, 1);
      g.fillCircle(22, 13, 1);
      g.fillStyle(0x88ff88, 0.4);
      g.fillCircle(20, 17, 0.5);

      // Glow rim around pool edge
      g.lineStyle(1, 0x44ff44, 0.25);
      g.strokeCircle(16, 16, 13);
      g.lineStyle(1, 0x33cc33, 0.15);
      g.strokeCircle(16, 16, 14);

      // Rock/dirt corners
      g.fillStyle(0x2a3a28, 1);
      g.fillRect(0, 0, 4, 4); g.fillRect(28, 0, 4, 4);
      g.fillRect(0, 28, 4, 4); g.fillRect(28, 28, 4, 4);
      g.fillStyle(0x344234, 0.7);
      g.fillRect(1, 4, 2, 2); g.fillRect(27, 3, 3, 2);
      g.fillRect(2, 27, 3, 2); g.fillRect(28, 26, 2, 3);
    });

    // Rubble — broken concrete with shadows and depth
    this.drawTile("tile_rubble", (g) => {
      // Base ground
      g.fillStyle(0x4a4a3c, 1);
      g.fillRect(0, 0, 32, 32);

      // Large rubble chunks with highlight/shadow for 3D
      // Chunk 1
      g.fillStyle(0x5e5e50, 1); g.fillRect(2, 5, 9, 6);
      g.fillStyle(0x6a6a5c, 1); g.fillRect(2, 5, 9, 2); // top highlight
      g.fillStyle(0x404036, 1); g.fillRect(2, 9, 9, 2); // bottom shadow
      // Chunk 2
      g.fillStyle(0x606054, 1); g.fillRect(14, 2, 11, 6);
      g.fillStyle(0x6e6e60, 1); g.fillRect(14, 2, 11, 2);
      g.fillStyle(0x444438, 1); g.fillRect(14, 6, 11, 2);
      // Chunk 3
      g.fillStyle(0x585848, 1); g.fillRect(6, 15, 12, 8);
      g.fillStyle(0x66665a, 1); g.fillRect(6, 15, 12, 2);
      g.fillStyle(0x3e3e34, 1); g.fillRect(6, 21, 12, 2);
      // Chunk 4
      g.fillStyle(0x5c5c4e, 1); g.fillRect(22, 12, 8, 9);
      g.fillStyle(0x6c6c5e, 1); g.fillRect(22, 12, 8, 2);
      g.fillStyle(0x424236, 1); g.fillRect(22, 19, 8, 2);
      // Chunk 5
      g.fillStyle(0x545444, 1); g.fillRect(3, 24, 10, 6);
      g.fillStyle(0x626254, 1); g.fillRect(3, 24, 10, 2);
      // Chunk 6
      g.fillStyle(0x5a5a4c, 1); g.fillRect(18, 23, 9, 7);
      g.fillStyle(0x686858, 1); g.fillRect(18, 23, 9, 2);

      // Rebar / steel bits
      g.fillStyle(0x886644, 0.6);
      g.fillRect(13, 10, 1, 5); g.fillRect(27, 8, 1, 4);
      g.fillRect(8, 23, 1, 3);

      // Dust particles
      g.fillStyle(0x7a7a6a, 0.4);
      g.fillRect(12, 11, 1, 1); g.fillRect(26, 7, 1, 1); g.fillRect(3, 22, 1, 1);
      g.fillRect(20, 14, 1, 1); g.fillRect(30, 28, 1, 1);
    });

    // Road — worn asphalt with detail and paint markings
    this.drawTile("tile_road", (g) => {
      // Base asphalt with subtle variation
      g.fillStyle(0x505050, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x4c4c4c, 0.6);
      g.fillRect(0, 0, 16, 32);
      g.fillStyle(0x545454, 0.4);
      g.fillRect(16, 0, 16, 32);

      // Curb edges (lighter)
      g.fillStyle(0x666666, 1);
      g.fillRect(0, 0, 32, 3);
      g.fillRect(0, 29, 32, 3);
      g.fillStyle(0x5c5c5c, 0.7);
      g.fillRect(0, 3, 32, 1);
      g.fillRect(0, 28, 32, 1);

      // Center lane markings (faded yellow dashes)
      g.fillStyle(0x9a9866, 0.65);
      g.fillRect(14, 2, 4, 7);
      g.fillRect(14, 14, 4, 4);
      g.fillRect(14, 23, 4, 7);

      // Cracks / wear
      g.lineStyle(1, 0x3a3a3a, 0.5);
      g.lineBetween(6, 0, 9, 16); g.lineBetween(9, 16, 7, 32);
      g.lineBetween(24, 6, 22, 20); g.lineBetween(22, 20, 25, 32);

      // Pothole patches (darker)
      g.fillStyle(0x3c3c3c, 0.4);
      g.fillCircle(8, 12, 2); g.fillCircle(24, 22, 2.5);

      // Oil stain
      g.fillStyle(0x2a2a30, 0.25);
      g.fillCircle(20, 10, 3);

      // Gravel bits
      g.fillStyle(0x606060, 0.5);
      g.fillRect(2, 8, 1, 1); g.fillRect(10, 24, 1, 1); g.fillRect(28, 6, 1, 1);
      g.fillRect(5, 18, 1, 1); g.fillRect(26, 28, 1, 1);
    });

    // Garbage Dump — piles of colorful plastic trash with depth
    this.drawTile("tile_garbage_dump", (g) => {
      // Base dirty ground
      g.fillStyle(0x7a6830, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x8a7838, 0.6);
      g.fillRect(0, 0, 32, 16);

      // Trash piles with highlight/shadow (3D look)
      // Red plastic pile
      g.fillStyle(0x993838, 1); g.fillRect(3, 5, 7, 5);
      g.fillStyle(0xbb4a4a, 0.8); g.fillRect(3, 5, 7, 2);
      g.fillStyle(0x772828, 0.6); g.fillRect(3, 8, 7, 2);

      // Blue plastic pile
      g.fillStyle(0x384499, 1); g.fillRect(14, 2, 6, 5);
      g.fillStyle(0x4a56bb, 0.8); g.fillRect(14, 2, 6, 2);

      // Green plastic pile
      g.fillStyle(0x389938, 1); g.fillRect(22, 7, 8, 5);
      g.fillStyle(0x4abb4a, 0.8); g.fillRect(22, 7, 8, 2);

      // Yellow pile
      g.fillStyle(0x999938, 1); g.fillRect(7, 15, 9, 5);
      g.fillStyle(0xbbbb4a, 0.8); g.fillRect(7, 15, 9, 2);

      // Purple pile
      g.fillStyle(0x993899, 0.85); g.fillRect(1, 23, 7, 5);
      g.fillStyle(0xbb4abb, 0.7); g.fillRect(1, 23, 7, 2);

      // Cyan pile
      g.fillStyle(0x389999, 0.85); g.fillRect(19, 19, 9, 7);
      g.fillStyle(0x4abbbb, 0.7); g.fillRect(19, 19, 9, 2);

      // Orange pile
      g.fillStyle(0xbb7733, 0.8); g.fillRect(11, 25, 7, 5);
      g.fillStyle(0xcc8844, 0.6); g.fillRect(11, 25, 7, 2);

      // Glint / shine spots on plastic
      g.fillStyle(0xffffff, 0.2);
      g.fillRect(5, 5, 1, 1); g.fillRect(16, 2, 1, 1); g.fillRect(24, 7, 1, 1);
      g.fillRect(9, 15, 1, 1); g.fillRect(3, 23, 1, 1); g.fillRect(21, 19, 1, 1);
      g.fillRect(13, 25, 1, 1);

      // Shadow under piles
      g.fillStyle(0x3a3020, 0.35);
      g.fillRect(3, 10, 7, 1); g.fillRect(14, 7, 6, 1);
      g.fillRect(22, 12, 8, 1); g.fillRect(7, 20, 9, 1);
    });
  }

  // ── Building Sprites — Enhanced with lighting, depth, and detail ──

  private generateBuildingSprites(): void {
    // HQ — large fortified command base (32×32)
    this.drawSprite("hq", 32, 32, (g) => {
      // Foundation shadow
      g.fillStyle(0x111122, 0.5);
      g.fillRect(1, 28, 30, 4);

      // Main structure body
      g.fillStyle(0x2e2e55, 1);
      g.fillRect(2, 4, 28, 26);
      g.fillStyle(0x3a3a77, 1);
      g.fillRect(4, 6, 24, 22);

      // Corner towers with tops lit
      g.fillStyle(0x4a4a99, 1);
      g.fillRect(2, 2, 7, 9); g.fillRect(23, 2, 7, 9);
      g.fillStyle(0x5a5aaa, 1);
      g.fillRect(2, 2, 7, 3); g.fillRect(23, 2, 7, 3); // lit top
      g.fillStyle(0x222244, 1);
      g.fillRect(2, 9, 7, 2); g.fillRect(23, 9, 7, 2); // shadow

      // Antenna spires
      g.fillStyle(0x6666bb, 1);
      g.fillRect(4, 0, 3, 4); g.fillRect(25, 0, 3, 4);
      g.fillStyle(0xff4444, 0.9);
      g.fillRect(5, 0, 1, 1); g.fillRect(26, 0, 1, 1); // red light

      // Windows (glowing)
      g.fillStyle(0xffdd44, 0.85);
      g.fillRect(9, 10, 3, 3); g.fillRect(20, 10, 3, 3); g.fillRect(14, 10, 4, 3);
      // Window glow halo
      g.fillStyle(0xffdd44, 0.15);
      g.fillRect(8, 9, 5, 5); g.fillRect(19, 9, 5, 5); g.fillRect(13, 9, 6, 5);

      // Main door
      g.fillStyle(0x191933, 1);
      g.fillRect(12, 21, 8, 9);
      g.fillStyle(0xffcc44, 0.45);
      g.fillRect(13, 22, 6, 6);
      // Door frame highlight
      g.lineStyle(1, 0x5555aa, 0.7);
      g.strokeRect(12, 21, 8, 9);

      // Command flag / emblem
      g.fillStyle(0xff4444, 1);
      g.fillRect(14, 0, 6, 4);
      g.fillStyle(0xffeecc, 0.7);
      g.fillRect(16, 1, 2, 2); // star center

      // Panel lines for detail
      g.lineStyle(1, 0x444477, 0.4);
      g.lineBetween(4, 16, 28, 16);
      g.lineBetween(16, 6, 16, 28);

      // Outer border with tech glow
      g.lineStyle(1, 0x5566bb, 0.7);
      g.strokeRect(2, 2, 28, 28);
      // Corner glow accents
      g.fillStyle(0x6688ff, 0.35);
      g.fillRect(2, 2, 3, 1); g.fillRect(2, 2, 1, 3);
      g.fillRect(27, 2, 3, 1); g.fillRect(29, 2, 1, 3);
      g.fillRect(2, 29, 3, 1); g.fillRect(2, 27, 1, 3);
      g.fillRect(27, 29, 3, 1); g.fillRect(29, 27, 1, 3);
    });

    // Resource Processor (24×24) — industrial refinery
    this.drawSprite("resource_processor", 24, 24, (g) => {
      // Shadow
      g.fillStyle(0x112211, 0.4);
      g.fillRect(1, 22, 22, 2);

      // Main body
      g.fillStyle(0x2d5c2d, 1);
      g.fillRect(2, 8, 20, 14);
      g.fillStyle(0x3a7a3a, 1);
      g.fillRect(3, 9, 18, 5); // upper half lighter
      g.fillStyle(0x244d24, 1);
      g.fillRect(3, 18, 18, 4); // lower half darker

      // Smokestacks with smoke gradient
      g.fillStyle(0x555555, 1);
      g.fillRect(4, 0, 4, 10);
      g.fillStyle(0x666666, 1);
      g.fillRect(4, 0, 4, 3); // stack top highlight
      g.fillStyle(0x444444, 1);
      g.fillRect(16, 2, 4, 8);
      g.fillStyle(0x555555, 1);
      g.fillRect(16, 2, 4, 3);
      // Smoke wisps
      g.fillStyle(0x888888, 0.35);
      g.fillCircle(6, -2, 3);
      g.fillStyle(0x777777, 0.25);
      g.fillCircle(7, -4, 2);
      g.fillCircle(18, 0, 2.5);
      g.fillStyle(0x666666, 0.15);
      g.fillCircle(18, -2, 2);

      // Processing indicator (green glow)
      g.fillStyle(0x44ff44, 0.65);
      g.fillRect(8, 10, 8, 4);
      g.fillStyle(0x66ff66, 0.3);
      g.fillRect(7, 9, 10, 6); // glow spread

      // Conveyor belt detail
      g.fillStyle(0x44ff44, 0.25);
      g.fillRect(6, 15, 12, 2);
      g.lineStyle(1, 0x338833, 0.5);
      g.lineBetween(6, 16, 18, 16);

      // Base platform
      g.fillStyle(0x3a3a3a, 1);
      g.fillRect(2, 20, 20, 3);
      g.fillStyle(0x555555, 1);
      g.fillRect(4, 20, 3, 3); g.fillRect(10, 20, 3, 3); g.fillRect(16, 20, 3, 3);

      // Border
      g.lineStyle(1, 0x1e4a1e, 0.7);
      g.strokeRect(2, 8, 20, 14);
    });

    // Barracks (28×28) — military training building
    this.drawSprite("barracks", 28, 28, (g) => {
      // Shadow
      g.fillStyle(0x220e0e, 0.4);
      g.fillRect(1, 26, 26, 2);

      // Main building
      g.fillStyle(0x7a3838, 1);
      g.fillRect(2, 6, 24, 20);
      g.fillStyle(0x8e4545, 1);
      g.fillRect(3, 7, 22, 8); // upper lighter

      // Roof (triangle with shading)
      g.fillStyle(0x9a4848, 1);
      g.fillTriangle(0, 8, 14, 0, 28, 8);
      g.fillStyle(0xaa5858, 1);
      g.fillTriangle(0, 8, 14, 0, 14, 8); // left side lit
      g.fillStyle(0x7a3333, 1);
      g.fillTriangle(14, 0, 28, 8, 14, 8); // right side shadow

      // Eave shadow
      g.fillStyle(0x662828, 1);
      g.fillRect(2, 6, 24, 2);

      // Door
      g.fillStyle(0x441818, 1);
      g.fillRect(11, 18, 6, 10);
      g.fillStyle(0x553030, 0.6);
      g.fillRect(12, 19, 4, 7);

      // Windows (warm glow)
      g.fillStyle(0xffcc44, 0.65);
      g.fillRect(4, 12, 4, 4); g.fillRect(20, 12, 4, 4);
      g.fillStyle(0xffcc44, 0.15);
      g.fillRect(3, 11, 6, 6); g.fillRect(19, 11, 6, 6);
      // Window crosses
      g.lineStyle(1, 0x5a2828, 0.7);
      g.lineBetween(6, 12, 6, 16); g.lineBetween(4, 14, 8, 14);
      g.lineBetween(22, 12, 22, 16); g.lineBetween(20, 14, 24, 14);

      // Military star emblem
      g.fillStyle(0xffff00, 0.55);
      g.fillRect(13, 9, 2, 2);

      // Border
      g.lineStyle(1, 0x552222, 0.6);
      g.strokeRect(2, 6, 24, 20);
    });

    // Vehicle Factory (32×28) — industrial hangar
    this.drawSprite("vehicle_factory", 32, 28, (g) => {
      // Shadow
      g.fillStyle(0x222210, 0.4);
      g.fillRect(0, 26, 32, 2);

      // Main hangar body
      g.fillStyle(0x787840, 1);
      g.fillRect(0, 6, 32, 22);
      g.fillStyle(0x8a8a50, 1);
      g.fillRect(1, 7, 30, 8); // upper part lighter

      // Saw-tooth roof
      g.fillStyle(0x9a9a58, 1);
      g.fillTriangle(0, 8, 8, 0, 16, 8);
      g.fillTriangle(16, 8, 24, 0, 32, 8);
      g.fillStyle(0x7a7a3a, 1);
      g.fillTriangle(8, 0, 16, 8, 8, 8);
      g.fillTriangle(24, 0, 32, 8, 24, 8);

      // Garage doors (two bays)
      g.fillStyle(0x555533, 1);
      g.fillRect(2, 14, 12, 14);
      g.fillRect(18, 14, 12, 14);

      // Garage door slats
      g.lineStyle(1, 0x444422, 0.7);
      for (let y = 16; y < 28; y += 3) {
        g.lineBetween(2, y, 14, y);
        g.lineBetween(18, y, 30, y);
      }

      // Warning stripe (bottom)
      for (let x = 0; x < 32; x += 4) {
        g.fillStyle(x % 8 === 0 ? 0xffaa00 : 0x222222, 0.85);
        g.fillRect(x, 12, 4, 2);
      }

      // Skylights on roof
      g.fillStyle(0x88ccff, 0.3);
      g.fillRect(3, 4, 4, 2); g.fillRect(19, 4, 4, 2);

      // Interior glow
      g.fillStyle(0xffaa44, 0.15);
      g.fillRect(3, 15, 10, 12); g.fillRect(19, 15, 10, 12);

      // Border
      g.lineStyle(1, 0x555522, 0.5);
      g.strokeRect(0, 6, 32, 22);
    });

    // Tower Turret (16×24) — tall defensive tower
    this.drawSprite("tower_turret", 16, 24, (g) => {
      // Shadow
      g.fillStyle(0x111111, 0.3);
      g.fillRect(3, 22, 12, 2);

      // Base platform
      g.fillStyle(0x666666, 1);
      g.fillRect(3, 16, 12, 8);
      g.fillStyle(0x777777, 1);
      g.fillRect(3, 16, 12, 2);

      // Tower shaft
      g.fillStyle(0x7a7a7a, 1);
      g.fillRect(5, 4, 8, 14);
      g.fillStyle(0x888888, 1);
      g.fillRect(5, 4, 4, 14); // left side lit
      g.fillStyle(0x666666, 1);
      g.fillRect(9, 4, 4, 14); // right side shadow

      // Turret head
      g.fillStyle(0x909090, 1);
      g.fillRect(2, 2, 14, 4);
      g.fillStyle(0xa0a0a0, 1);
      g.fillRect(2, 2, 14, 1); // top edge
      // Gun barrels
      g.fillStyle(0x444444, 1);
      g.fillRect(0, 3, 4, 2); g.fillRect(14, 3, 4, 2);
      g.fillStyle(0x333333, 1);
      g.fillRect(0, 4, 2, 1); g.fillRect(16, 4, 2, 1); // barrel tips

      // Targeting light (glowing)
      g.fillStyle(0xffff88, 0.8);
      g.fillCircle(9, 4, 2);
      g.fillStyle(0xffffcc, 0.3);
      g.fillCircle(9, 4, 3.5);

      // Panel lines
      g.lineStyle(1, 0x555555, 0.3);
      g.lineBetween(5, 8, 13, 8); g.lineBetween(5, 12, 13, 12);
      g.lineBetween(9, 4, 9, 16);

      // Border
      g.lineStyle(1, 0x555555, 0.5);
      g.strokeRect(3, 2, 12, 22);
    });

    // Bunker Turret (20×12) — low profile underground emplacement
    this.drawSprite("bunker_turret", 20, 12, (g) => {
      // Earth/dirt around bunker
      g.fillStyle(0x787060, 1);
      g.fillRect(0, 6, 20, 6);
      g.fillStyle(0x8a8270, 0.6);
      g.fillRect(0, 6, 20, 2);

      // Concrete bunker body
      g.fillStyle(0x5a5a4c, 1);
      g.fillRect(2, 2, 16, 8);
      g.fillStyle(0x6a6a5c, 1);
      g.fillRect(2, 2, 16, 3); // upper lit

      // Gun slit (dark)
      g.fillStyle(0x111111, 1);
      g.fillRect(4, 4, 12, 2);
      // Muzzle flash area
      g.fillStyle(0x444444, 1);
      g.fillRect(0, 4, 4, 2); // left barrel
      g.fillStyle(0x333333, 1);
      g.fillRect(0, 4, 2, 2);

      // Armor plating detail
      g.lineStyle(1, 0x4a4a3c, 0.5);
      g.lineBetween(0, 8, 20, 8);
      g.lineBetween(0, 10, 20, 10);

      // Camouflage patches
      g.fillStyle(0x909070, 0.4);
      g.fillRect(2, 6, 4, 3); g.fillRect(8, 6, 4, 3); g.fillRect(14, 6, 4, 3);

      // Tunnel entrance indicator
      g.fillStyle(0x335577, 0.4);
      g.fillRect(8, 8, 4, 2);

      // Border
      g.lineStyle(1, 0x444438, 0.5);
      g.strokeRect(0, 2, 20, 10);
    });
  }

  // ── Unit Sprites — Enhanced with character, shading, detail ──

  private generateUnitSprites(): void {
    // Scavenger (12×12) — resourceful collector with backpack
    this.drawSprite("scavenger", 12, 12, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(6, 11, 3);

      // Body (torso)
      g.fillStyle(0xbb9933, 1);
      g.fillRect(4, 4, 4, 6);
      g.fillStyle(0xccaa44, 1);
      g.fillRect(4, 4, 4, 2); // upper torso lighter

      // Head
      g.fillStyle(0xddbb55, 1);
      g.fillCircle(6, 3, 3);
      g.fillStyle(0xeecca5, 0.6);
      g.fillRect(5, 1, 2, 2); // face highlight
      // Helmet/goggle
      g.fillStyle(0x886622, 1);
      g.fillRect(4, 1, 4, 1);
      g.fillStyle(0x444444, 0.8);
      g.fillRect(5, 2, 1, 1); // goggle

      // Backpack
      g.fillStyle(0x886622, 1);
      g.fillRect(8, 3, 3, 5);
      g.fillStyle(0x997733, 1);
      g.fillRect(8, 3, 3, 2);
      g.fillStyle(0x665511, 0.6);
      g.fillRect(8, 7, 3, 1);

      // Tool arm
      g.fillStyle(0x997723, 1);
      g.fillRect(2, 5, 2, 4);
      g.fillStyle(0x666666, 0.8);
      g.fillRect(1, 8, 2, 1); // tool end

      // Legs
      g.fillStyle(0x886622, 1);
      g.fillRect(4, 10, 2, 2);
      g.fillRect(6, 10, 2, 2);
      g.fillStyle(0x775515, 0.7);
      g.fillRect(4, 11, 2, 1); g.fillRect(6, 11, 2, 1); // boot shadow
    });

    // Grunt (10×10) — armored infantry with visible weapon
    this.drawSprite("grunt", 10, 10, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(5, 9, 2.5);

      // Body armor
      g.fillStyle(0xbb3838, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0xcc4848, 1);
      g.fillRect(3, 3, 4, 2); // chest plate highlight
      g.fillStyle(0x992828, 1);
      g.fillRect(3, 6, 4, 2); // lower body shadow

      // Helmet
      g.fillStyle(0x555555, 1);
      g.fillCircle(5, 2, 2.5);
      g.fillStyle(0x666666, 1);
      g.fillRect(3, 0, 4, 2); // helmet top
      g.fillStyle(0x777777, 0.7);
      g.fillRect(3, 0, 4, 1); // helmet shine

      // Visor
      g.fillStyle(0xff2222, 0.8);
      g.fillRect(5, 2, 1, 1);

      // Rifle
      g.fillStyle(0x333333, 1);
      g.fillRect(7, 3, 3, 1);
      g.fillRect(8, 4, 2, 1);
      g.fillStyle(0x444444, 0.8);
      g.fillRect(9, 2, 1, 1); // muzzle

      // Legs
      g.fillStyle(0x884422, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
    });

    // Sharpshooter (10×10) — camo sniper with scope
    this.drawSprite("sharpshooter", 10, 10, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(5, 9, 2.5);

      // Body (camo)
      g.fillStyle(0x3a8a3a, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0x4aaa4a, 1);
      g.fillRect(3, 3, 2, 2); // camo pattern light
      g.fillStyle(0x2a6a2a, 0.8);
      g.fillRect(5, 5, 2, 3); // camo pattern dark

      // Ghillie hood
      g.fillStyle(0x448844, 1);
      g.fillCircle(5, 2, 2.5);
      g.fillStyle(0x55aa55, 0.8);
      g.fillRect(3, 0, 5, 2);
      g.fillStyle(0x336633, 0.6);
      g.fillRect(3, 1, 1, 2); g.fillRect(7, 1, 1, 2);

      // Sniper rifle (long)
      g.fillStyle(0x2a2a2a, 1);
      g.fillRect(7, 2, 3, 1);
      g.fillRect(7, 3, 1, 3);
      // Scope (glowing blue)
      g.fillStyle(0x4466ff, 0.9);
      g.fillRect(9, 1, 1, 1);
      g.fillStyle(0x6688ff, 0.3);
      g.fillRect(8, 0, 2, 2); // scope glow

      // Legs
      g.fillStyle(0x336633, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
    });

    // Suicide Bomber (10×10) — volatile with glowing explosives
    this.drawSprite("suicide_bomber", 10, 10, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(5, 9, 2.5);

      // Body (wrapped in explosives)
      g.fillStyle(0xee7700, 1);
      g.fillRect(3, 3, 4, 5);
      g.fillStyle(0xff8811, 1);
      g.fillRect(3, 3, 4, 2);
      // Explosive packs on sides
      g.fillStyle(0xcc0000, 1);
      g.fillRect(2, 4, 2, 4);
      g.fillRect(6, 4, 2, 4);
      g.fillStyle(0xff2200, 0.6);
      g.fillRect(2, 4, 1, 2); g.fillRect(7, 4, 1, 2);

      // Head (masked)
      g.fillStyle(0x1a1a1a, 1);
      g.fillCircle(5, 2, 2);
      // Glowing eyes
      g.fillStyle(0xff4400, 1);
      g.fillRect(4, 2, 1, 1);
      g.fillRect(6, 2, 1, 1);

      // Fuse (animated look)
      g.lineStyle(1, 0xffaa00, 1);
      g.lineBetween(5, 0, 7, 0);
      // Spark
      g.fillStyle(0xffff00, 0.9);
      g.fillRect(7, 0, 2, 1);
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(8, 0, 1, 1);

      // Legs
      g.fillStyle(0x884400, 1);
      g.fillRect(3, 8, 2, 2);
      g.fillRect(5, 8, 2, 2);
    });

    // Plastic Bulldozer (20×20) — heavy armored vehicle
    this.drawSprite("plastic_bulldozer", 20, 20, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.25);
      g.fillRect(0, 18, 20, 2);

      // Treads with detail
      g.fillStyle(0x2a2a2a, 1);
      g.fillRect(1, 14, 18, 5);
      g.fillStyle(0x333333, 1);
      g.fillRect(1, 14, 18, 1); // tread top edge
      // Tread links
      g.lineStyle(1, 0x3a3a3a, 0.6);
      for (let x = 2; x < 18; x += 3) {
        g.lineBetween(x, 14, x, 19);
      }
      // Mud/dirt on treads
      g.fillStyle(0x554433, 0.3);
      g.fillRect(3, 17, 4, 2); g.fillRect(12, 16, 3, 2);

      // Hull
      g.fillStyle(0x7a3838, 1);
      g.fillRect(2, 6, 16, 9);
      g.fillStyle(0x8a4848, 1);
      g.fillRect(2, 6, 16, 3); // upper hull highlight
      g.fillStyle(0x6a2828, 1);
      g.fillRect(2, 12, 16, 3); // lower hull shadow

      // Cabin
      g.fillStyle(0x8a5555, 1);
      g.fillRect(10, 2, 8, 8);
      g.fillStyle(0x9a6565, 1);
      g.fillRect(10, 2, 8, 3); // cabin top
      // Windshield
      g.fillStyle(0x88ccff, 0.7);
      g.fillRect(12, 3, 5, 4);
      g.fillStyle(0xaaddff, 0.3);
      g.fillRect(12, 3, 2, 2); // glass reflection

      // Bulldozer blade
      g.fillStyle(0xaaaa44, 1);
      g.fillRect(0, 4, 4, 12);
      g.fillStyle(0xcccc55, 0.7);
      g.fillRect(0, 4, 2, 12); // blade edge highlight
      g.fillStyle(0x888833, 0.8);
      g.fillRect(2, 4, 2, 12); // blade shadow

      // Exhaust
      g.fillStyle(0x444444, 1);
      g.fillRect(16, 0, 2, 4);
      g.fillStyle(0x777777, 0.35);
      g.fillCircle(17, 0, 2);
      g.fillStyle(0x666666, 0.2);
      g.fillCircle(17, -2, 1.5);

      // Armor bolts
      g.fillStyle(0x555555, 0.6);
      g.fillRect(4, 7, 1, 1); g.fillRect(8, 7, 1, 1);
      g.fillRect(4, 12, 1, 1); g.fillRect(8, 12, 1, 1);

      // Hull border
      g.lineStyle(1, 0x552222, 0.5);
      g.strokeRect(2, 6, 16, 9);
    });

    // Hot Plastic Sprayer (16×16) — flamethrower vehicle
    this.drawSprite("hot_plastic_sprayer", 16, 16, (g) => {
      // Shadow
      g.fillStyle(0x000000, 0.25);
      g.fillRect(0, 14, 16, 2);

      // Treads
      g.fillStyle(0x2a2a2a, 1);
      g.fillRect(1, 12, 14, 4);
      g.fillStyle(0x333333, 0.7);
      for (let x = 2; x < 14; x += 3) {
        g.fillRect(x, 12, 1, 4);
      }

      // Hull
      g.fillStyle(0xbb3800, 1);
      g.fillRect(2, 4, 12, 9);
      g.fillStyle(0xcc4800, 1);
      g.fillRect(2, 4, 12, 3); // upper hull
      g.fillStyle(0x992800, 1);
      g.fillRect(2, 10, 12, 3); // lower hull

      // Fuel tank (glowing orange)
      g.fillStyle(0xff6600, 0.85);
      g.fillRect(3, 5, 6, 7);
      g.fillStyle(0xff8833, 0.4);
      g.fillRect(2, 4, 8, 9); // glow spread
      // Tank gauge lines
      g.lineStyle(1, 0xcc4400, 0.5);
      g.lineBetween(4, 6, 8, 6); g.lineBetween(4, 9, 8, 9);

      // Nozzle arm
      g.fillStyle(0x555555, 1);
      g.fillRect(0, 6, 4, 3);
      // Nozzle tip with heat glow
      g.fillStyle(0xff4400, 0.7);
      g.fillRect(0, 7, 1, 1);
      g.fillStyle(0xff8800, 0.3);
      g.fillCircle(0, 7, 2);

      // Cabin
      g.fillStyle(0x995533, 1);
      g.fillRect(10, 2, 4, 6);
      g.fillStyle(0x88ccff, 0.5);
      g.fillRect(11, 3, 2, 3); // windshield

      // Warning stripe
      g.fillStyle(0xffaa00, 0.55);
      g.fillRect(2, 11, 12, 2);

      // Border
      g.lineStyle(1, 0x882200, 0.5);
      g.strokeRect(2, 4, 12, 9);
    });

    // Recycler Drone (12×12) — flying support drone
    this.drawSprite("recycler_drone", 12, 12, (g) => {
      // Hover shadow (offset below)
      g.fillStyle(0x000000, 0.15);
      g.fillCircle(6, 11, 3);

      // Propeller blur
      g.fillStyle(0x6688aa, 0.25);
      g.fillCircle(6, 4, 5.5);

      // Main body
      g.fillStyle(0x3a99cc, 1);
      g.fillRect(3, 3, 6, 5);
      g.fillStyle(0x44bbee, 1);
      g.fillRect(3, 3, 6, 2); // top highlight

      // Central eye/sensor (glowing)
      g.fillStyle(0x00ffff, 0.9);
      g.fillCircle(6, 5, 2);
      g.fillStyle(0x00ffff, 0.25);
      g.fillCircle(6, 5, 3.5); // glow
      g.fillStyle(0xffffff, 0.6);
      g.fillCircle(5, 4, 0.8); // specular

      // Wings/arms
      g.fillStyle(0x2277aa, 1);
      g.fillRect(1, 7, 3, 2);
      g.fillRect(8, 7, 3, 2);
      g.fillStyle(0x3388bb, 0.8);
      g.fillRect(1, 7, 3, 1); g.fillRect(8, 7, 3, 1);

      // Propulsion glow (bottom)
      g.fillStyle(0x44aaff, 0.5);
      g.fillCircle(6, 10, 2);
      g.fillStyle(0x66ccff, 0.2);
      g.fillCircle(6, 10, 3);

      // Rotor struts
      g.lineStyle(1, 0x88bbdd, 0.4);
      g.lineBetween(2, 2, 10, 2);
      g.lineBetween(6, 0, 6, 4);

      // Thruster pods
      g.fillStyle(0x1a5577, 1);
      g.fillRect(0, 8, 2, 3);
      g.fillRect(10, 8, 2, 3);
      g.fillStyle(0x44aaff, 0.35);
      g.fillRect(0, 10, 2, 1); g.fillRect(10, 10, 2, 1); // thruster glow
    });
  }

  // ── UI Textures — Polished with glow accents and depth ──

  private generateUITextures(): void {
    // Selection ring — glowing double ring
    this.drawSprite("selection_ring", 16, 16, (g) => {
      // Outer glow
      g.lineStyle(1, 0x00ff00, 0.2);
      g.strokeCircle(8, 8, 8);
      // Main ring
      g.lineStyle(1.5, 0x00ff00, 0.9);
      g.strokeCircle(8, 8, 7);
      // Inner subtle ring
      g.lineStyle(0.5, 0x88ff88, 0.35);
      g.strokeCircle(8, 8, 5.5);
      // Corner ticks
      g.lineStyle(1, 0x00ff00, 0.7);
      g.lineBetween(8, 0, 8, 2); g.lineBetween(8, 14, 8, 16);
      g.lineBetween(0, 8, 2, 8); g.lineBetween(14, 8, 16, 8);
    });

    // Move target indicator — crosshair with glow
    this.drawSprite("move_target", 12, 12, (g) => {
      // Glow aura
      g.fillStyle(0x00ff00, 0.1);
      g.fillCircle(6, 6, 6);
      // Crosshair lines
      g.lineStyle(2, 0x00ff00, 0.85);
      g.lineBetween(6, 0, 6, 3);
      g.lineBetween(6, 9, 6, 12);
      g.lineBetween(0, 6, 3, 6);
      g.lineBetween(9, 6, 12, 6);
      // Center dot
      g.fillStyle(0x00ff00, 0.9);
      g.fillCircle(6, 6, 1);
      // Outer ring
      g.lineStyle(1, 0x44ff44, 0.5);
      g.strokeCircle(6, 6, 5);
    });

    // Attack target indicator — X with glow
    this.drawSprite("attack_target", 12, 12, (g) => {
      // Glow aura
      g.fillStyle(0xff0000, 0.1);
      g.fillCircle(6, 6, 6);
      // X marks
      g.lineStyle(2, 0xff0000, 0.9);
      g.lineBetween(2, 2, 10, 10);
      g.lineBetween(10, 2, 2, 10);
      // Outer ring
      g.lineStyle(1, 0xff4444, 0.6);
      g.strokeCircle(6, 6, 5);
      // Center pulse dot
      g.fillStyle(0xff0000, 0.7);
      g.fillCircle(6, 6, 1);
    });

    // Health bar background — sleek dark with border glow
    this.drawSprite("hp_bar_bg", 32, 4, (g) => {
      g.fillStyle(0x000000, 0.85);
      g.fillRect(0, 0, 32, 4);
      g.fillStyle(0x111111, 0.6);
      g.fillRect(0, 0, 32, 1); // subtle top edge
      g.lineStyle(0.5, 0x444444, 0.5);
      g.strokeRect(0, 0, 32, 4);
    });

    // Health bar fill
    this.drawSprite("hp_bar_fill", 30, 2, (g) => {
      g.fillStyle(0x00ff00, 1);
      g.fillRect(0, 0, 30, 2);
      g.fillStyle(0x88ff88, 0.35);
      g.fillRect(0, 0, 30, 1); // shine on top
    });

    // Build panel icon frame — tech aesthetic
    this.drawSprite("icon_frame", 48, 48, (g) => {
      // Background with gradient feel
      g.fillStyle(0x0e0e1e, 0.92);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x141428, 0.5);
      g.fillRect(0, 0, 48, 24);

      // Border
      g.lineStyle(1, 0x338844, 0.6);
      g.strokeRect(1, 1, 46, 46);

      // Corner brackets (tech feel)
      g.lineStyle(1, 0x44aa55, 0.5);
      // TL
      g.lineBetween(1, 1, 8, 1); g.lineBetween(1, 1, 1, 8);
      // TR
      g.lineBetween(40, 1, 47, 1); g.lineBetween(47, 1, 47, 8);
      // BL
      g.lineBetween(1, 40, 1, 47); g.lineBetween(1, 47, 8, 47);
      // BR
      g.lineBetween(47, 40, 47, 47); g.lineBetween(40, 47, 47, 47);
    });

    // Icon frame (selected / hovered) — glowing edges
    this.drawSprite("icon_frame_active", 48, 48, (g) => {
      // Lighter background
      g.fillStyle(0x162216, 0.95);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x1e2e1e, 0.5);
      g.fillRect(0, 0, 48, 24);

      // Glowing border
      g.lineStyle(2, 0x66ff66, 0.85);
      g.strokeRect(1, 1, 46, 46);

      // Inner glow line
      g.lineStyle(1, 0x44ff44, 0.2);
      g.strokeRect(3, 3, 42, 42);

      // Corner brackets (prominent)
      g.fillStyle(0x88ff88, 0.75);
      // TL
      g.fillRect(0, 0, 8, 2); g.fillRect(0, 0, 2, 8);
      // TR
      g.fillRect(40, 0, 8, 2); g.fillRect(46, 0, 2, 8);
      // BL
      g.fillRect(0, 46, 8, 2); g.fillRect(0, 40, 2, 8);
      // BR
      g.fillRect(40, 46, 8, 2); g.fillRect(46, 40, 2, 8);

      // Glow accent dots in corners
      g.fillStyle(0x44ff44, 0.3);
      g.fillCircle(4, 4, 3); g.fillCircle(44, 4, 3);
      g.fillCircle(4, 44, 3); g.fillCircle(44, 44, 3);
    });

    // Minimap frame — sleek with double border
    this.drawSprite("minimap_frame", 160, 160, (g) => {
      // Background
      g.fillStyle(0x080810, 0.9);
      g.fillRect(0, 0, 160, 160);
      // Outer border
      g.lineStyle(2, 0x338844, 0.6);
      g.strokeRect(1, 1, 158, 158);
      // Inner border
      g.lineStyle(1, 0x224433, 0.3);
      g.strokeRect(3, 3, 154, 154);
      // Corner glow dots
      g.fillStyle(0x44ff44, 0.4);
      g.fillCircle(4, 4, 2); g.fillCircle(156, 4, 2);
      g.fillCircle(4, 156, 2); g.fillCircle(156, 156, 2);
    });

    // Button backgrounds — sleek with depth
    this.drawSprite("btn_bg", 120, 36, (g) => {
      g.fillStyle(0x0e1e0e, 0.95);
      g.fillRect(0, 0, 120, 36);
      g.fillStyle(0x162816, 0.4);
      g.fillRect(0, 0, 120, 18); // subtle gradient top half
      g.lineStyle(1, 0x338844, 0.6);
      g.strokeRect(0, 0, 120, 36);
      // Bottom edge highlight
      g.fillStyle(0x44ff44, 0.08);
      g.fillRect(2, 33, 116, 2);
    });

    this.drawSprite("btn_bg_hover", 120, 36, (g) => {
      g.fillStyle(0x1a2e1a, 0.97);
      g.fillRect(0, 0, 120, 36);
      g.fillStyle(0x223a22, 0.5);
      g.fillRect(0, 0, 120, 18);
      g.lineStyle(2, 0x66ff66, 0.85);
      g.strokeRect(0, 0, 120, 36);
      // Inner glow
      g.lineStyle(1, 0x44ff44, 0.15);
      g.strokeRect(2, 2, 116, 32);
      // Bottom glow
      g.fillStyle(0x44ff44, 0.15);
      g.fillRect(2, 32, 116, 3);
    });

    this.drawSprite("btn_bg_disabled", 120, 36, (g) => {
      g.fillStyle(0x0e0e0e, 0.75);
      g.fillRect(0, 0, 120, 36);
      g.lineStyle(1, 0x282828, 0.4);
      g.strokeRect(0, 0, 120, 36);
    });
  }

  // ── Fog of War Texture — Smoother gradients ──

  private generateFogTexture(): void {
    this.drawTile("fog_full", (g) => {
      g.fillStyle(0x000000, 1);
      g.fillRect(0, 0, 32, 32);
    });

    this.drawTile("fog_explored", (g) => {
      // Softer explored fog with noise-like dither
      g.fillStyle(0x000000, 0.55);
      g.fillRect(0, 0, 32, 32);
      // Dithered edge pattern for softer look
      g.fillStyle(0x000000, 0.15);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          if ((x + y) % 4 === 0) g.fillRect(x, y, 1, 1);
        }
      }
    });

    this.drawTile("fog_half_top", (g) => {
      // Smoother gradient transition
      g.fillStyle(0x000000, 0.65);
      g.fillRect(0, 0, 32, 10);
      g.fillStyle(0x000000, 0.45);
      g.fillRect(0, 10, 32, 6);
      g.fillStyle(0x000000, 0.25);
      g.fillRect(0, 16, 32, 6);
      g.fillStyle(0x000000, 0.12);
      g.fillRect(0, 22, 32, 5);
      g.fillStyle(0x000000, 0.05);
      g.fillRect(0, 27, 32, 5);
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
