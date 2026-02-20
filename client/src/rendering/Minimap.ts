// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Minimap Component
// ═══════════════════════════════════════════════════════════════
//
// Renders a small overview map in the top-right of the HUD.
// Shows explored terrain, unit dots, building squares,
// and the camera viewport rectangle. Click to move camera.
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BALANCE, BuildingType, type UnitData, type BuildingData, type PlayerData } from "@polymer/shared";
import { ClientFogOfWar } from "../rendering/FogRenderer.js";

const MINIMAP_SIZE = 160; // px square
const MAP_TILES = BALANCE.MAP_SIZE; // 200 tiles
const SCALE = MINIMAP_SIZE / MAP_TILES; // ~0.8 px per tile

export class Minimap {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private bgTexture: Phaser.GameObjects.RenderTexture;
  private entityGfx: Phaser.GameObjects.Graphics;
  private viewportRect: Phaser.GameObjects.Graphics;
  private hitZone: Phaser.GameObjects.Rectangle;
  private gameCamera: Phaser.Cameras.Scene2D.Camera;

  /** Fog reference for visibility checks */
  private fog?: ClientFogOfWar;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    gameCamera: Phaser.Cameras.Scene2D.Camera,
  ) {
    this.scene = scene;
    this.gameCamera = gameCamera;

    this.container = scene.add.container(x, y);
    this.container.setScrollFactor(0).setDepth(1050);

    // Border
    const border = scene.add.graphics();
    border.lineStyle(2, 0x00ff00, 0.6);
    border.strokeRect(-2, -2, MINIMAP_SIZE + 4, MINIMAP_SIZE + 4);
    border.fillStyle(0x0a0a0a, 0.9);
    border.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
    this.container.add(border);

    // Background render texture (terrain + fog)
    this.bgTexture = scene.add.renderTexture(0, 0, MINIMAP_SIZE, MINIMAP_SIZE)
      .setOrigin(0);
    this.container.add(this.bgTexture);

    // Entity dot layer
    this.entityGfx = scene.add.graphics();
    this.container.add(this.entityGfx);

    // Camera viewport rectangle
    this.viewportRect = scene.add.graphics();
    this.container.add(this.viewportRect);

    // Invisible hit zone for click interaction
    this.hitZone = scene.add
      .rectangle(MINIMAP_SIZE / 2, MINIMAP_SIZE / 2, MINIMAP_SIZE, MINIMAP_SIZE, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    this.container.add(this.hitZone);

    // Click to move camera
    this.hitZone.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.handleClick(pointer);
    });
    this.hitZone.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) {
        this.handleClick(pointer);
      }
    });
  }

  setFog(fog: ClientFogOfWar): void {
    this.fog = fog;
  }

  /**
   * Refresh the minimap render texture with terrain-like coloring.
   * Call once initially and occasionally (not every frame).
   */
  refreshTerrain(mapSeed: number): void {
    const size = MAP_TILES;

    // Simple seeded random matching the server
    let s = mapSeed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };

    const cx = Math.floor(size / 2);
    const cy = Math.floor(size / 2);

    // Build a small pixel buffer via graphics
    const gfx = this.scene.add.graphics();

    // Default wasteland
    gfx.fillStyle(0x3a3a2a, 1);
    gfx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    // Center garbage dump
    gfx.fillStyle(0x887733, 1);
    const gc = Math.floor(cx * SCALE);
    const gs = Math.floor(17 * SCALE);
    gfx.fillRect(gc - gs / 2, gc - gs / 2, gs, gs);

    // Scatter (approximate)
    for (let i = 0; i < Math.floor(size * size * 0.02); i++) {
      const tx = Math.floor(rand() * size);
      const ty = Math.floor(rand() * size);
      const distToCenter = Math.abs(tx - cx) + Math.abs(ty - cy);
      if (distToCenter < 12) continue;
      if (rand() < 0.3) {
        gfx.fillStyle(0x22aa22, 0.6);
        gfx.fillRect(Math.floor(tx * SCALE), Math.floor(ty * SCALE), Math.max(1, Math.ceil(SCALE)), Math.max(1, Math.ceil(SCALE)));
      } else if (rand() < 0.5) {
        gfx.fillStyle(0x555544, 0.6);
        gfx.fillRect(Math.floor(tx * SCALE), Math.floor(ty * SCALE), Math.max(1, Math.ceil(SCALE)), Math.max(1, Math.ceil(SCALE)));
      }
    }

    // Roads
    gfx.fillStyle(0x555555, 0.7);
    gfx.fillRect(0, Math.floor(cy * SCALE), MINIMAP_SIZE, Math.max(1, Math.ceil(SCALE)));
    gfx.fillRect(Math.floor(cx * SCALE), 0, Math.max(1, Math.ceil(SCALE)), MINIMAP_SIZE);

    this.bgTexture.clear();
    this.bgTexture.draw(gfx, 0, 0);
    gfx.destroy();
  }

  /**
   * Update entity dots and camera viewport rectangle.
   * Called every frame from HUDScene.update().
   */
  update(
    playerId: number,
    units: Map<number, UnitData>,
    buildings: Map<number, BuildingData>,
    players: PlayerData[],
  ): void {
    const gfx = this.entityGfx;
    gfx.clear();

    const playerColors = new Map<number, number>();
    for (const p of players) {
      playerColors.set(p.id, p.color);
    }

    // Draw buildings as small squares
    for (const b of buildings.values()) {
      const visible = b.ownerId === playerId ||
        (this.fog ? this.fog.isExplored(Math.round(b.x), Math.round(b.y)) : true);
      if (!visible) continue;

      const color = playerColors.get(b.ownerId) ?? 0xaaaaaa;
      gfx.fillStyle(color, 1);
      const bx = b.x * SCALE;
      const by = b.y * SCALE;
      const bSize = b.type === BuildingType.HQ ? 4 : 3;
      gfx.fillRect(bx - bSize / 2, by - bSize / 2, bSize, bSize);
    }

    // Draw units as dots
    for (const u of units.values()) {
      const visible = u.ownerId === playerId ||
        (this.fog ? this.fog.isVisible(Math.round(u.x), Math.round(u.y)) : true);
      if (!visible) continue;

      const color = playerColors.get(u.ownerId) ?? 0xaaaaaa;
      gfx.fillStyle(color, 1);
      const ux = u.x * SCALE;
      const uy = u.y * SCALE;
      gfx.fillRect(ux - 1, uy - 1, 2, 2);
    }

    // Draw camera viewport rectangle
    this.viewportRect.clear();
    this.viewportRect.lineStyle(1, 0xffffff, 0.8);

    const cam = this.gameCamera;
    const tileSize = BALANCE.TILE_SIZE;
    const vx = (cam.scrollX / tileSize) * SCALE;
    const vy = (cam.scrollY / tileSize) * SCALE;
    const vw = (cam.width / cam.zoom / tileSize) * SCALE;
    const vh = (cam.height / cam.zoom / tileSize) * SCALE;
    this.viewportRect.strokeRect(vx, vy, vw, vh);
  }

  /** Reposition the minimap container */
  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
  }

  private handleClick(pointer: Phaser.Input.Pointer): void {
    // Convert local pointer position to tile coordinates
    const localX = pointer.x - this.container.x;
    const localY = pointer.y - this.container.y;

    const tileX = localX / SCALE;
    const tileY = localY / SCALE;

    // Center the game camera on this tile
    const tileSize = BALANCE.TILE_SIZE;
    this.gameCamera.centerOn(tileX * tileSize, tileY * tileSize);
  }
}
