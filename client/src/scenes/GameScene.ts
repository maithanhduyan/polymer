// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Game Scene (main gameplay)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import {
  BALANCE,
  SuperWeaponType,
  TerrainType,
  type BuildingData,
  type BuildingType,
  type GameStateSnapshot,
  type UnitData,
} from "@polymer/shared";
import type { Socket } from "../networking/Socket.js";
import type { CommandSender } from "../networking/CommandSender.js";
import type { StateReceiver } from "../networking/StateReceiver.js";
import { GAME_CONFIG } from "../config.js";
import { ClientFogOfWar } from "../rendering/FogRenderer.js";
import { Interpolator } from "../networking/Interpolation.js";
import { VFXManager } from "../rendering/VFX.js";
import { sfx } from "../audio/SFXManager.js";

interface SceneData {
  socket: Socket;
  sender: CommandSender;
  receiver: StateReceiver;
  initialState: GameStateSnapshot;
}

const TERRAIN_TEXTURES: Record<string, string> = {
  [TerrainType.WASTELAND]: "tile_wasteland",
  [TerrainType.TOXIC_POOL]: "tile_toxic_pool",
  [TerrainType.RUBBLE]: "tile_rubble",
  [TerrainType.ROAD]: "tile_road",
  [TerrainType.GARBAGE_DUMP]: "tile_garbage_dump",
};

// ── Entity container with health bar ──
interface EntityVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  hpBg: Phaser.GameObjects.Image;
  hpFill: Phaser.GameObjects.Rectangle;
  selectionRing?: Phaser.GameObjects.Image;
}

export class GameScene extends Phaser.Scene {
  private sender!: CommandSender;
  private receiver!: StateReceiver;

  // Entity visuals
  private unitVisuals = new Map<number, EntityVisual>();
  private buildingVisuals = new Map<number, EntityVisual>();

  // Selection
  selectedUnitIds: number[] = [];
  selectedBuildingId: number | null = null;
  private selectionBox: Phaser.GameObjects.Rectangle | null = null;
  private selectionStart: { x: number; y: number } | null = null;

  // Build placement mode (set by HUDScene)
  buildMode: BuildingType | null = null;
  private buildGhost: Phaser.GameObjects.Image | null = null;

  // Super weapon targeting mode (set by HUDScene)
  superWeaponMode: SuperWeaponType | null = null;

  // Camera
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private targetZoom = 1;
  private readonly ZOOM_LERP_SPEED = 0.15;

  // Fog of war
  fog!: ClientFogOfWar;

  // Interpolation
  private interpolator = new Interpolator();

  // Ctrl-Groups (Ctrl+1..9 to assign, 1..9 to recall)
  controlGroups = new Map<number, number[]>();

  // VFX
  private vfx!: VFXManager;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: SceneData): void {
    this.sender = data.sender;
    this.receiver = data.receiver;
  }

  create(data: SceneData): void {
    const state = data.initialState;
    const tileSize = GAME_CONFIG.TILE_SIZE;
    const mapPixels = BALANCE.MAP_SIZE * tileSize;

    // Render tile map
    this.renderMap(state.mapSeed);

    // Fog of war
    this.fog = new ClientFogOfWar(this);

    // Set world bounds
    this.cameras.main.setBounds(0, 0, mapPixels, mapPixels);
    this.physics?.world?.setBounds(0, 0, mapPixels, mapPixels);

    // Camera controls
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // Zoom (Phaser wheel: pointer, gameObjects, deltaX, deltaY, deltaZ)
    this.targetZoom = this.cameras.main.zoom;
    this.input.on("wheel", (pointer: Phaser.Input.Pointer, _objs: unknown[], _dx: number, deltaY: number) => {
      const step = GAME_CONFIG.CAMERA_ZOOM_STEP;
      this.targetZoom = Phaser.Math.Clamp(
        this.targetZoom + (deltaY > 0 ? -step : step),
        GAME_CONFIG.CAMERA_ZOOM_MIN,
        GAME_CONFIG.CAMERA_ZOOM_MAX,
      );
      // Zoom toward the mouse cursor position
      const cam = this.cameras.main;
      const worldX = pointer.worldX;
      const worldY = pointer.worldY;
      const newZoom = this.targetZoom;
      const oldZoom = cam.zoom;
      if (Math.abs(newZoom - oldZoom) > 0.001) {
        // Offset scroll so cursor stays at the same world position
        cam.scrollX += (worldX - cam.midPoint.x) * (1 - oldZoom / newZoom);
        cam.scrollY += (worldY - cam.midPoint.y) * (1 - oldZoom / newZoom);
      }
    });

    // Place initial entities
    for (const unit of state.units) {
      this.createUnitVisual(unit);
      this.interpolator.setImmediate(unit.id, unit.x, unit.y);
    }
    for (const building of state.buildings) {
      this.createBuildingVisual(building);
    }

    // Center camera on own HQ
    const myHQ = state.buildings.find(
      (b) => b.ownerId === this.receiver.playerId && b.type === "hq",
    );
    if (myHQ) {
      this.cameras.main.centerOn(myHQ.x * tileSize, myHQ.y * tileSize);
    }

    // Selection & commands
    this.setupInput();

    // VFX system
    this.vfx = new VFXManager(this);

    // Resume audio context on first interaction
    sfx.resume();

    // Server event callbacks
    this.receiver.onUnitSpawned = (unit) => {
      this.createUnitVisual(unit);
      this.interpolator.setImmediate(unit.id, unit.x, unit.y);
      if (unit.ownerId === this.receiver.playerId) sfx.unitSpawned();
    };
    this.receiver.onUnitDied = (id) => {
      // Explosion VFX at unit position
      const visual = this.unitVisuals.get(id);
      if (visual) {
        this.vfx.explosion(visual.container.x, visual.container.y, 0xff6600, 10);
      }
      sfx.explosion();
      this.removeUnitVisual(id);
      this.interpolator.remove(id);
    };
    this.receiver.onBuildingPlaced = (b) => {
      this.createBuildingVisual(b);
      if (b.ownerId === this.receiver.playerId) sfx.build();
    };
    this.receiver.onBuildingDestroyed = (id) => {
      // Large explosion VFX at building position
      const visual = this.buildingVisuals.get(id);
      if (visual) {
        this.vfx.explosion(visual.container.x, visual.container.y, 0xff3300, 25);
      }
      sfx.explosion();
      this.removeBuildingVisual(id);
    };

    // Super weapon & event VFX callbacks
    this.receiver.onSuperWeaponFired = (weaponType, _playerId, x, y) => {
      const ts = GAME_CONFIG.TILE_SIZE;
      this.vfx.superWeaponImpact(x * ts, y * ts, weaponType);
      this.vfx.cinematicZoom(x * ts, y * ts, 3000);
      sfx.bigExplosion();
    };
    this.receiver.onEventTriggered = (event) => {
      const cam = this.cameras.main;
      this.vfx.gameEvent(event, cam.scrollX, cam.scrollY, cam.width, cam.height);
      sfx.eventWarning();
    };
    this.receiver.onStateDelta = (changes) => {
      for (const change of changes) {
        if (change.entity === "unit" && change.changes.x !== undefined && change.changes.y !== undefined) {
          this.interpolator.updateTarget(change.id, change.changes.x, change.changes.y);
        }
      }
    };
    this.receiver.onGameOver = (winnerId) => {
      const won = winnerId === this.receiver.playerId;
      if (won) sfx.victory(); else sfx.defeat();
      this.scene.launch("HUDScene", { gameOver: true, won });
    };

    // ── Creative Feature Callbacks ──
    this.receiver.onCombatNumber = (_targetId, x, y, damage, isCrit) => {
      this.vfx.floatingNumber(x * GAME_CONFIG.TILE_SIZE, y * GAME_CONFIG.TILE_SIZE, damage, isCrit);
    };
    this.receiver.onVeterancyUpdate = (unitId, rank, _kills) => {
      const visual = this.unitVisuals.get(unitId);
      if (visual) {
        this.vfx.veterancyRankUp(visual.container.x, visual.container.y, rank);
        sfx.levelUp();
      }
    };
    this.receiver.onDayNightUpdate = (phase, progress) => {
      this.vfx.renderDayNight(phase, progress);
    };
    this.receiver.onMapScarCreated = (_scar) => {
      // Scars rendered in update() loop via vfx.renderScars()
    };
    this.receiver.onTacticalPing = (_ping) => {
      // Pings rendered in update() loop via vfx.renderPings()
      sfx.ping();
    };

    // Launch HUD
    this.scene.launch("HUDScene", {
      receiver: this.receiver,
      sender: this.sender,
      gameScene: this,
    });

    // Initial fog update
    this.fog.update(this.receiver.playerId, this.receiver.units, this.receiver.buildings);
  }

  update(_time: number, _delta: number): void {
    // Smooth zoom interpolation
    const cam = this.cameras.main;
    if (Math.abs(cam.zoom - this.targetZoom) > 0.001) {
      cam.zoom = Phaser.Math.Linear(cam.zoom, this.targetZoom, this.ZOOM_LERP_SPEED);
    } else {
      cam.zoom = this.targetZoom;
    }

    // Camera movement (speed adjusts with zoom — zoomed out = faster pan)
    const speed = GAME_CONFIG.CAMERA_SPEED / cam.zoom;
    if (this.cursors.left.isDown || this.wasd.A.isDown) cam.scrollX -= speed;
    if (this.cursors.right.isDown || this.wasd.D.isDown) cam.scrollX += speed;
    if (this.cursors.up.isDown || this.wasd.W.isDown) cam.scrollY -= speed;
    if (this.cursors.down.isDown || this.wasd.S.isDown) cam.scrollY += speed;

    const ts = GAME_CONFIG.TILE_SIZE;

    // Sync unit positions and health bars (using interpolation)
    for (const [id, data] of this.receiver.units) {
      const visual = this.unitVisuals.get(id);
      if (visual) {
        const pos = this.interpolator.getPosition(id);
        if (pos) {
          visual.container.x = pos.x * ts;
          visual.container.y = pos.y * ts;
        } else {
          visual.container.x = data.x * ts;
          visual.container.y = data.y * ts;
        }
        // Update health bar
        const hpRatio = data.hp / data.maxHp;
        visual.hpFill.width = 28 * hpRatio;
        visual.hpFill.fillColor = hpRatio > 0.6 ? 0x00ff00 : hpRatio > 0.3 ? 0xffaa00 : 0xff0000;
        // Show/hide based on fog
        const tileX = Math.round(data.x);
        const tileY = Math.round(data.y);
        const visible = data.ownerId === this.receiver.playerId || this.fog.isVisible(tileX, tileY);
        visual.container.setVisible(visible);
      }
    }

    // Sync building health bars, tint & fog visibility
    for (const [id, data] of this.receiver.buildings) {
      const visual = this.buildingVisuals.get(id);
      if (visual) {
        // Re-tint if owner changed (e.g., processor capture)
        const owner = this.receiver.players.find((p) => p.id === data.ownerId);
        if (owner) visual.sprite.setTint(owner.color);
        const hpRatio = data.hp / data.maxHp;
        visual.hpFill.width = 28 * hpRatio;
        visual.hpFill.fillColor = hpRatio > 0.6 ? 0x00ff00 : hpRatio > 0.3 ? 0xffaa00 : 0xff0000;
        const tileX = Math.round(data.x);
        const tileY = Math.round(data.y);
        const visible = data.ownerId === this.receiver.playerId || this.fog.isExplored(tileX, tileY);
        visual.container.setVisible(visible);
      }
    }

    // Update selection rings with pulsing alpha
    const selPulse = 0.5 + Math.sin(Date.now() / 300) * 0.3;
    for (const [id, visual] of this.unitVisuals) {
      if (visual.selectionRing) {
        const selected = this.selectedUnitIds.includes(id);
        visual.selectionRing.setVisible(selected);
        if (selected) visual.selectionRing.setAlpha(selPulse);
      }
    }

    // Damaged building smoke particles
    if (this.game.getFrame() % 10 === 0) {
      for (const [, data] of this.receiver.buildings) {
        const hpRatio = data.hp / data.maxHp;
        if (hpRatio < 0.5 && data.ownerId === this.receiver.playerId) {
          this.vfx.fire(data.x * ts, data.y * ts - 6, hpRatio < 0.25 ? 0xff4400 : 0x666666);
        }
      }
    }

    // Update build ghost position
    if (this.buildMode && this.buildGhost) {
      const pointer = this.input.activePointer;
      const worldX = pointer.worldX;
      const worldY = pointer.worldY;
      const snapX = Math.floor(worldX / ts) * ts + ts / 2;
      const snapY = Math.floor(worldY / ts) * ts + ts / 2;
      this.buildGhost.x = snapX;
      this.buildGhost.y = snapY;
    }

    // Update fog of war (every 6 frames to save performance)
    if (this.game.getFrame() % 6 === 0) {
      this.fog.update(this.receiver.playerId, this.receiver.units, this.receiver.buildings);
    }

    // Update VFX particles
    this.vfx.update();

    // Ambient floating debris (atmosphere)
    const cam2 = this.cameras.main;
    this.vfx.ambientDebris(cam2.scrollX, cam2.scrollY, cam2.width, cam2.height);

    // Render map scars
    this.vfx.renderScars(this.receiver.scars, ts);

    // Render tactical pings (approximate current tick from last known state)
    // We use a rough estimate since client doesn't precisely track server tick
    const approxTick = Math.floor(Date.now() / 50); // pseudo-tick for visual purposes
    this.vfx.renderPings(this.receiver.activePings, ts, approxTick);

    // Day/night — continuously render based on last known state
    if (this.receiver.dayPhase) {
      this.vfx.renderDayNight(this.receiver.dayPhase, this.receiver.dayNightProgress);
    }
  }

  // ── Build placement ──

  enterBuildMode(buildingType: BuildingType): void {
    this.cancelBuildMode();
    this.buildMode = buildingType;
    this.buildGhost = this.add
      .image(0, 0, buildingType)
      .setOrigin(0.5)
      .setAlpha(0.5)
      .setDepth(800)
      .setTint(0x00ff00);
  }

  cancelBuildMode(): void {
    this.buildMode = null;
    if (this.buildGhost) {
      this.buildGhost.destroy();
      this.buildGhost = null;
    }
  }

  enterSuperWeaponMode(weaponType: SuperWeaponType): void {
    this.cancelBuildMode();
    this.cancelSuperWeaponMode();
    this.superWeaponMode = weaponType;
  }

  cancelSuperWeaponMode(): void {
    this.superWeaponMode = null;
  }

  // ── Map rendering ──

  private renderMap(seed: number): void {
    const ts = GAME_CONFIG.TILE_SIZE;
    const size = BALANCE.MAP_SIZE;

    // Simple seeded random matching the server
    let s = seed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };

    const cx = Math.floor(size / 2);
    const cy = Math.floor(size / 2);

    // Pre-compute terrain grid (matches server Map.ts logic)
    const terrain: TerrainType[][] = Array.from({ length: size }, () =>
      Array(size).fill(TerrainType.WASTELAND),
    );

    // Center garbage dump
    for (let y = cy - 8; y <= cy + 8; y++) {
      for (let x = cx - 8; x <= cx + 8; x++) {
        if (x >= 0 && x < size && y >= 0 && y < size) {
          terrain[y][x] = TerrainType.GARBAGE_DUMP;
        }
      }
    }

    // Scatter toxic pools & rubble
    for (let i = 0; i < Math.floor(size * size * 0.02); i++) {
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const distToCenter = Math.abs(x - cx) + Math.abs(y - cy);
      if (distToCenter < 12) continue;
      if (rand() < 0.3) {
        terrain[y][x] = TerrainType.TOXIC_POOL;
      } else if (rand() < 0.5) {
        terrain[y][x] = TerrainType.RUBBLE;
      }
    }

    // Roads
    for (let x = 0; x < size; x++) {
      if (terrain[cy][x] === TerrainType.WASTELAND) terrain[cy][x] = TerrainType.ROAD;
    }
    for (let y = 0; y < size; y++) {
      if (terrain[y][cx] === TerrainType.WASTELAND) terrain[y][cx] = TerrainType.ROAD;
    }

    // Render tile sprites
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tex = TERRAIN_TEXTURES[terrain[y][x]] || "tile_wasteland";
        this.add.image(x * ts, y * ts, tex).setOrigin(0).setDepth(0);
      }
    }
  }

  // ── Entity visuals (sprite + health bar + selection ring) ──

  private createUnitVisual(unit: UnitData): void {
    const ts = GAME_CONFIG.TILE_SIZE;
    const container = this.add.container(unit.x * ts, unit.y * ts);
    container.setDepth(100);

    // Ground shadow (subtle ellipse)
    const shadow = this.add.ellipse(1, 4, 16, 6, 0x000000, 0.2).setOrigin(0.5);

    const sprite = this.add.image(0, 0, unit.type).setOrigin(0.5);
    const player = this.receiver.players.find((p) => p.id === unit.ownerId);
    if (player) sprite.setTint(player.color);

    // Health bar with sleeker styling
    const hpBg = this.add.image(0, -14, "hp_bar_bg").setOrigin(0.5).setScale(0.8);
    const hpFill = this.add.rectangle(-11, -14, 28, 2, 0x00ff00).setOrigin(0, 0.5);

    // Pulsing selection ring
    const selRing = this.add
      .image(0, 0, "selection_ring")
      .setOrigin(0.5)
      .setVisible(false)
      .setAlpha(0.8);

    container.add([shadow, selRing, sprite, hpBg, hpFill]);

    // Spawn pop-in animation
    container.setScale(0.1);
    this.tweens.add({
      targets: container,
      scaleX: 1,
      scaleY: 1,
      duration: 250,
      ease: "Back.easeOut",
    });
    this.vfx?.spawnPop(unit.x * ts, unit.y * ts);

    this.unitVisuals.set(unit.id, {
      container,
      sprite,
      hpBg,
      hpFill,
      selectionRing: selRing,
    });
  }

  private removeUnitVisual(unitId: number): void {
    const visual = this.unitVisuals.get(unitId);
    if (visual) {
      // Death flash: white flash → expand → fade
      visual.sprite.setTint(0xffffff);
      this.tweens.add({
        targets: visual.container,
        alpha: 0,
        scaleX: 1.8,
        scaleY: 0.4,
        duration: 300,
        ease: "Cubic.easeIn",
        onComplete: () => visual.container.destroy(true),
      });
      this.unitVisuals.delete(unitId);
    }
    this.selectedUnitIds = this.selectedUnitIds.filter((id) => id !== unitId);
  }

  private createBuildingVisual(building: BuildingData): void {
    const ts = GAME_CONFIG.TILE_SIZE;
    const container = this.add.container(building.x * ts, building.y * ts);
    container.setDepth(50);

    // Foundation shadow
    const shadow = this.add.ellipse(2, 6, 30, 10, 0x000000, 0.18).setOrigin(0.5);

    const sprite = this.add.image(0, 0, building.type).setOrigin(0.5);
    const player = this.receiver.players.find((p) => p.id === building.ownerId);
    if (player) sprite.setTint(player.color);

    // Construction animation — pulsing build-up + sparks
    if (building.isConstructing) {
      sprite.setAlpha(0.3);
      this.tweens.add({
        targets: sprite,
        alpha: 1,
        duration: 2500,
        ease: "Sine.easeInOut",
      });
      // Construction spark interval
      const sparkTimer = this.time.addEvent({
        delay: 200,
        repeat: 12,
        callback: () => {
          this.vfx?.constructionSpark(building.x * ts, building.y * ts);
        },
      });
      this.time.delayedCall(2600, () => sparkTimer.destroy());
    } else {
      // Placement pop
      container.setScale(0.5);
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 300,
        ease: "Back.easeOut",
      });
    }

    // Health bar
    const hpBg = this.add.image(0, -20, "hp_bar_bg").setOrigin(0.5);
    const hpFill = this.add.rectangle(-14, -20, 28, 2, 0x00ff00).setOrigin(0, 0.5);

    container.add([shadow, sprite, hpBg, hpFill]);

    this.buildingVisuals.set(building.id, {
      container,
      sprite,
      hpBg,
      hpFill,
    });
  }

  private removeBuildingVisual(buildingId: number): void {
    const visual = this.buildingVisuals.get(buildingId);
    if (visual) {
      // White flash before collapse
      visual.sprite.setTint(0xffffff);
      // Collapse: expand horizontally, crush vertically, then fade
      this.tweens.add({
        targets: visual.container,
        alpha: 0,
        scaleX: 2.2,
        scaleY: 0.15,
        duration: 500,
        ease: "Cubic.easeIn",
        onComplete: () => visual.container.destroy(true),
      });
      this.buildingVisuals.delete(buildingId);
    }
  }

  // ── Move / attack feedback ──

  private showMoveIndicator(worldX: number, worldY: number): void {
    // Primary expanding ring
    const indicator = this.add
      .image(worldX, worldY, "move_target")
      .setOrigin(0.5)
      .setAlpha(0.9)
      .setDepth(200);

    this.tweens.add({
      targets: indicator,
      alpha: 0,
      scaleX: 2.5,
      scaleY: 2.5,
      duration: 500,
      ease: "Cubic.easeOut",
      onComplete: () => indicator.destroy(),
    });

    // Secondary delayed ring for ripple effect
    const ring2 = this.add
      .image(worldX, worldY, "move_target")
      .setOrigin(0.5)
      .setAlpha(0.5)
      .setDepth(200);

    this.tweens.add({
      targets: ring2,
      alpha: 0,
      scaleX: 1.8,
      scaleY: 1.8,
      duration: 400,
      delay: 80,
      ease: "Cubic.easeOut",
      onComplete: () => ring2.destroy(),
    });
  }

  private showAttackIndicator(worldX: number, worldY: number): void {
    // Crosshair pulse
    const indicator = this.add
      .image(worldX, worldY, "attack_target")
      .setOrigin(0.5)
      .setAlpha(0.95)
      .setDepth(200);

    this.tweens.add({
      targets: indicator,
      alpha: 0,
      scaleX: 2.5,
      scaleY: 2.5,
      duration: 450,
      ease: "Cubic.easeOut",
      onComplete: () => indicator.destroy(),
    });

    // Red flash ring
    const flash = this.add
      .image(worldX, worldY, "selection_ring")
      .setOrigin(0.5)
      .setAlpha(0.8)
      .setDepth(199)
      .setTint(0xff0000);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      scaleX: 3,
      scaleY: 3,
      duration: 600,
      ease: "Cubic.easeOut",
      onComplete: () => flash.destroy(),
    });
  }

  /** Find an enemy unit or building at the given world pixel position. Returns entity id or null. */
  private findEnemyAtPosition(worldX: number, worldY: number): number | null {
    const ts = GAME_CONFIG.TILE_SIZE;
    const clickRadius = ts * 0.75;

    // Check enemy units first (higher priority)
    for (const [id, data] of this.receiver.units) {
      if (data.ownerId === this.receiver.playerId) continue;
      const px = data.x * ts;
      const py = data.y * ts;
      if (Math.abs(px - worldX) < clickRadius && Math.abs(py - worldY) < clickRadius) {
        // Only if visible through fog
        const tileX = Math.round(data.x);
        const tileY = Math.round(data.y);
        if (this.fog.isVisible(tileX, tileY)) {
          return id;
        }
      }
    }

    // Check enemy buildings
    for (const [id, data] of this.receiver.buildings) {
      if (data.ownerId === this.receiver.playerId) continue;
      const bx = data.x * ts;
      const by = data.y * ts;
      if (Math.abs(bx - worldX) < ts && Math.abs(by - worldY) < ts) {
        const tileX = Math.round(data.x);
        const tileY = Math.round(data.y);
        if (this.fog.isExplored(tileX, tileY)) {
          return id;
        }
      }
    }

    return null;
  }

  // ── Input setup ──

  private setupInput(): void {
    const ts = GAME_CONFIG.TILE_SIZE;

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      // Build placement
      if (pointer.leftButtonDown() && this.buildMode) {
        const tileX = Math.floor(pointer.worldX / ts);
        const tileY = Math.floor(pointer.worldY / ts);
        this.sender.buildStructure(this.buildMode, tileX, tileY);
        this.cancelBuildMode();
        return;
      }

      // Super weapon targeting
      if (pointer.leftButtonDown() && this.superWeaponMode) {
        const tileX = Math.floor(pointer.worldX / ts);
        const tileY = Math.floor(pointer.worldY / ts);
        this.sender.fireSuperWeapon(this.superWeaponMode, tileX, tileY);
        this.cancelSuperWeaponMode();
        return;
      }

      // Right-click to move/attack
      if (pointer.rightButtonDown()) {
        // Cancel build/super weapon mode on right click
        if (this.buildMode) {
          this.cancelBuildMode();
          return;
        }
        if (this.superWeaponMode) {
          this.cancelSuperWeaponMode();
          return;
        }

        if (this.selectedUnitIds.length > 0) {
          const worldX = pointer.worldX / ts;
          const worldY = pointer.worldY / ts;

          // Check if right-click is on an enemy unit or building → ATTACK
          const enemyId = this.findEnemyAtPosition(pointer.worldX, pointer.worldY);
          if (enemyId !== null) {
            this.sender.attackTarget(this.selectedUnitIds, enemyId);
            this.showAttackIndicator(pointer.worldX, pointer.worldY);
          } else {
            this.sender.moveUnits(this.selectedUnitIds, worldX, worldY);
            this.showMoveIndicator(pointer.worldX, pointer.worldY);
          }
        }
      }

      // Left click start selection box
      if (pointer.leftButtonDown() && !this.buildMode) {
        this.selectionStart = { x: pointer.worldX, y: pointer.worldY };
      }
    });

    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonReleased() && this.selectionStart) {
        const x1 = Math.min(this.selectionStart.x, pointer.worldX);
        const y1 = Math.min(this.selectionStart.y, pointer.worldY);
        const x2 = Math.max(this.selectionStart.x, pointer.worldX);
        const y2 = Math.max(this.selectionStart.y, pointer.worldY);

        // Select units in box
        this.selectedUnitIds = [];
        this.selectedBuildingId = null;
        for (const [id, data] of this.receiver.units) {
          if (data.ownerId !== this.receiver.playerId) continue;
          const px = data.x * ts;
          const py = data.y * ts;
          if (px >= x1 && px <= x2 && py >= y1 && py <= y2) {
            this.selectedUnitIds.push(id);
          }
        }

        // If no units selected, check for building click (single click)
        if (this.selectedUnitIds.length === 0 && Math.abs(x2 - x1) < 16 && Math.abs(y2 - y1) < 16) {
          const clickX = (x1 + x2) / 2;
          const clickY = (y1 + y2) / 2;
          for (const [id, data] of this.receiver.buildings) {
            if (data.ownerId !== this.receiver.playerId) continue;
            const bx = data.x * ts;
            const by = data.y * ts;
            if (Math.abs(bx - clickX) < ts && Math.abs(by - clickY) < ts) {
              this.selectedBuildingId = id;
              break;
            }
          }
        }

        this.selectionStart = null;
        if (this.selectionBox) {
          this.selectionBox.destroy();
          this.selectionBox = null;
        }
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.selectionStart && pointer.isDown) {
        if (this.selectionBox) this.selectionBox.destroy();
        const w = pointer.worldX - this.selectionStart.x;
        const h = pointer.worldY - this.selectionStart.y;
        this.selectionBox = this.add
          .rectangle(
            this.selectionStart.x + w / 2,
            this.selectionStart.y + h / 2,
            Math.abs(w),
            Math.abs(h),
            GAME_CONFIG.SELECTION_COLOR,
            GAME_CONFIG.SELECTION_ALPHA,
          )
          .setStrokeStyle(1, GAME_CONFIG.SELECTION_COLOR)
          .setDepth(999);
      }
    });

    // ESC to cancel build/super weapon mode
    this.input.keyboard?.on("keydown-ESC", () => {
      this.cancelBuildMode();
      this.cancelSuperWeaponMode();
    });

    // U hotkey: Tunnel selected units between player's bunker turrets
    this.input.keyboard?.on("keydown-U", () => {
      if (this.selectedUnitIds.length === 0) return;

      // Find center of selected units
      let sumX = 0, sumY = 0, count = 0;
      for (const id of this.selectedUnitIds) {
        const u = this.receiver.units.get(id);
        if (u && u.ownerId === this.receiver.playerId) {
          sumX += u.x; sumY += u.y; count++;
        }
      }
      if (count === 0) return;
      const cx = sumX / count;
      const cy = sumY / count;

      // Find all owned bunker turrets
      const bunkers: { id: number; x: number; y: number }[] = [];
      for (const b of this.receiver.buildings.values()) {
        if (b.ownerId === this.receiver.playerId && b.type === "bunker_turret") {
          bunkers.push({ id: b.id, x: b.x, y: b.y });
        }
      }
      if (bunkers.length < 2) return;

      // Find nearest bunker to selected units
      bunkers.sort((a, b) => {
        const da = (a.x - cx) ** 2 + (a.y - cy) ** 2;
        const db = (b.x - cx) ** 2 + (b.y - cy) ** 2;
        return da - db;
      });
      const fromBunker = bunkers[0];
      const toBunker = bunkers[1]; // second nearest

      this.sender.tunnelMove(
        this.selectedUnitIds.filter(id => {
          const u = this.receiver.units.get(id);
          return u && u.ownerId === this.receiver.playerId;
        }),
        fromBunker.id,
        toBunker.id,
      );
    });

    // Ctrl-Groups: Ctrl+1..9 to assign, 1..9 to recall
    // Double-tap a group number to center camera on group
    let lastGroupKey = -1;
    let lastGroupTime = 0;
    for (let n = 0; n <= 9; n++) {
      const keyName = n === 0 ? "ZERO" : ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"][n - 1];
      this.input.keyboard?.on(`keydown-${keyName}`, (event: KeyboardEvent) => {
        // In build mode, 1-7 route to HUD train hotkeys — skip ctrl-group
        if (this.buildMode) return;

        if (event.ctrlKey || event.metaKey) {
          // Assign current selection to group
          if (this.selectedUnitIds.length > 0) {
            this.controlGroups.set(n, [...this.selectedUnitIds]);
          }
          event.preventDefault();
        } else {
          // Recall group
          const group = this.controlGroups.get(n);
          if (group && group.length > 0) {
            // Filter out dead units
            const alive = group.filter((id) => this.receiver.units.has(id));
            this.controlGroups.set(n, alive);
            if (alive.length > 0) {
              this.selectedUnitIds = [...alive];

              // Double-tap detection: center camera on group
              const now = performance.now();
              if (lastGroupKey === n && now - lastGroupTime < 350) {
                // Center on average position of group
                let sumX = 0;
                let sumY = 0;
                let count = 0;
                for (const id of alive) {
                  const data = this.receiver.units.get(id);
                  if (data) {
                    sumX += data.x * ts;
                    sumY += data.y * ts;
                    count++;
                  }
                }
                if (count > 0) {
                  this.cameras.main.centerOn(sumX / count, sumY / count);
                }
              }
              lastGroupKey = n;
              lastGroupTime = now;
            }
          }
        }
      });
    }

    // Disable context menu
    this.input.mouse?.disableContextMenu();
  }
}
