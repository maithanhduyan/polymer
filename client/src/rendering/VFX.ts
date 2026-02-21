// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Visual Effects System (Enhanced)
// Rich particle/tween-based effects with trails, shockwaves, glow
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import {
  SuperWeaponType,
  GameEventType,
  DayPhase,
  ScarType,
  VeterancyRank,
  PingType,
  type GameEvent,
  type MapScar,
  type TacticalPing,
} from "@polymer/shared";

/** Enhanced particle with trail support and shape variety */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
  /** Optional: particle shape (0=circle, 1=square, 2=line/streak) */
  shape?: number;
  /** Optional: rotation for line particles */
  rotation?: number;
  /** Optional: secondary color for gradient fade */
  fadeColor?: number;
  /** Optional: disable gravity */
  noGravity?: boolean;
  /** Optional: drag coefficient */
  drag?: number;
  /** Optional: scale oscillation */
  pulse?: number;
}

/** Screen-space ring shockwave effect */
interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  lineWidth: number;
  color: number;
  life: number;
  maxLife: number;
}

/** Screen flash effect */
interface ScreenFlash {
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export class VFXManager {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private screenFlashes: ScreenFlash[] = [];
  /** Graphics layer for screen-space effects (fixed to camera) */
  private screenGraphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(500);
    this.screenGraphics = scene.add.graphics().setDepth(950).setScrollFactor(0);
  }

  update(): void {
    this.graphics.clear();
    this.screenGraphics.clear();

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;

      // Gravity (unless disabled)
      if (!p.noGravity) p.vy += 0.02;

      // Drag
      if (p.drag) {
        p.vx *= (1 - p.drag);
        p.vy *= (1 - p.drag);
      }

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      const t = p.life / p.maxLife; // 1→0
      const alpha = Math.max(0, t);
      const size = p.size * (p.pulse ? (t + Math.sin(p.life * 0.3) * 0.2 * p.pulse) : t);

      // Color interpolation toward fade color
      let drawColor = p.color;
      if (p.fadeColor !== undefined && t < 0.5) {
        drawColor = p.fadeColor;
      }

      this.graphics.fillStyle(drawColor, alpha);

      const shape = p.shape ?? 0;
      if (shape === 0) {
        // Circle
        this.graphics.fillCircle(p.x, p.y, Math.max(0.5, size));
      } else if (shape === 1) {
        // Square
        this.graphics.fillRect(p.x - size / 2, p.y - size / 2, Math.max(1, size), Math.max(1, size));
      } else if (shape === 2) {
        // Streak/line (motion trail)
        const len = Math.sqrt(p.vx * p.vx + p.vy * p.vy) * 3;
        this.graphics.lineStyle(Math.max(0.5, size * 0.5), drawColor, alpha);
        this.graphics.lineBetween(p.x, p.y, p.x - p.vx * len, p.y - p.vy * len);
      }
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= 1;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      sw.radius = sw.maxRadius * (1 - t);
      const alpha = t * 0.7;
      const lw = sw.lineWidth * t;
      this.graphics.lineStyle(Math.max(0.5, lw), sw.color, alpha);
      this.graphics.strokeCircle(sw.x, sw.y, sw.radius);
    }

    // Update screen flashes
    for (let i = this.screenFlashes.length - 1; i >= 0; i--) {
      const sf = this.screenFlashes[i];
      sf.life -= 1;
      if (sf.life <= 0) {
        this.screenFlashes.splice(i, 1);
        continue;
      }
      const t = sf.life / sf.maxLife;
      const cam = this.scene.cameras.main;
      this.screenGraphics.fillStyle(sf.color, sf.alpha * t);
      this.screenGraphics.fillRect(0, 0, cam.width, cam.height);
    }
  }

  // ── Core Effects ──

  /** Explosion with shockwave ring + multi-phase particles */
  explosion(x: number, y: number, color = 0xff6600, count = 12): void {
    // Bright inner flash
    for (let i = 0; i < Math.floor(count * 0.3); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 0.8;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 8 + Math.random() * 8,
        maxLife: 16,
        color: 0xffffff,
        size: 2 + Math.random() * 2,
        noGravity: true,
        drag: 0.02,
      });
    }

    // Main debris particles
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 25 + Math.random() * 35,
        maxLife: 60,
        color,
        fadeColor: 0x332200,
        size: 2 + Math.random() * 3,
        shape: Math.random() > 0.6 ? 1 : 0,
        drag: 0.01,
      });
    }

    // Spark streaks
    for (let i = 0; i < Math.floor(count * 0.5); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 12 + Math.random() * 12,
        maxLife: 24,
        color: 0xffff44,
        size: 1.5,
        shape: 2, // streak
        drag: 0.03,
      });
    }

    // Smoke ring (lingering)
    for (let i = 0; i < Math.floor(count * 0.4); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.15 + Math.random() * 0.4;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: -0.2 - Math.random() * 0.3,
        life: 50 + Math.random() * 40,
        maxLife: 90,
        color: 0x444444,
        fadeColor: 0x222222,
        size: 3 + Math.random() * 4,
        noGravity: true,
        drag: 0.005,
      });
    }

    // Shockwave ring
    this.shockwaves.push({
      x, y,
      radius: 0,
      maxRadius: 20 + count * 1.5,
      lineWidth: 2,
      color,
      life: 15,
      maxLife: 15,
    });

    // Screen shake
    this.scene.cameras.main.shake(150, 0.003 * Math.min(count, 30));
  }

  /** Small hit spark — used for combat damage */
  hitSpark(x: number, y: number): void {
    // Bright flash
    this.particles.push({
      x, y, vx: 0, vy: 0,
      life: 4, maxLife: 4,
      color: 0xffffff, size: 3,
      noGravity: true,
    });

    // Spark streaks
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 8 + Math.random() * 8,
        maxLife: 16,
        color: 0xffff44,
        fadeColor: 0xff6600,
        size: 1 + Math.random() * 1.5,
        shape: 2, // streak
        drag: 0.04,
        noGravity: true,
      });
    }
  }

  /** Fire effect — used for buildings on fire / hot plastic sprayer */
  fire(x: number, y: number, intensity = 1): void {
    const count = Math.floor(4 * intensity);
    for (let i = 0; i < count; i++) {
      const isEmber = Math.random() > 0.7;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.6 - Math.random() * 1.2,
        life: 20 + Math.random() * 25,
        maxLife: 45,
        color: isEmber ? 0xffdd00 : (Math.random() > 0.5 ? 0xff4400 : 0xff7700),
        fadeColor: 0x331100,
        size: isEmber ? (1 + Math.random()) : (2 + Math.random() * 2.5),
        noGravity: true,
        shape: isEmber ? 1 : 0,
        drag: 0.01,
        pulse: isEmber ? 0 : 1,
      });
    }
    // Smoke above fire
    if (Math.random() > 0.6) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y - 5,
        vx: (Math.random() - 0.5) * 0.15,
        vy: -0.3 - Math.random() * 0.3,
        life: 40 + Math.random() * 30,
        maxLife: 70,
        color: 0x444444,
        fadeColor: 0x222222,
        size: 3 + Math.random() * 3,
        noGravity: true,
        drag: 0.005,
      });
    }
  }

  /** Acid rain drops — streaking green rain */
  acidRain(viewX: number, viewY: number, viewW: number, _viewH: number): void {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: viewX + Math.random() * viewW,
        y: viewY - 10,
        vx: -0.4,
        vy: 3.5 + Math.random() * 2.5,
        life: 40 + Math.random() * 20,
        maxLife: 60,
        color: 0x88ff00,
        fadeColor: 0x44aa00,
        size: 1.2,
        shape: 2, // streak
        noGravity: true,
      });
    }
    // Splash particles on ground
    if (Math.random() > 0.7) {
      for (let i = 0; i < 3; i++) {
        const sx = viewX + Math.random() * viewW;
        const sy = viewY + 200 + Math.random() * 200;
        this.particles.push({
          x: sx, y: sy,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -0.5 - Math.random() * 0.5,
          life: 8 + Math.random() * 6,
          maxLife: 14,
          color: 0x88ff00,
          size: 1,
          noGravity: true,
        });
      }
    }
  }

  /** Toxic storm — swirling green particles with turbulence */
  toxicStorm(cx: number, cy: number, radius: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      const tangent = angle + Math.PI / 2;
      this.particles.push({
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        vx: Math.cos(tangent) * (0.8 + Math.random() * 0.8),
        vy: Math.sin(tangent) * (0.8 + Math.random() * 0.8),
        life: 50 + Math.random() * 50,
        maxLife: 100,
        color: 0x44ff44,
        fadeColor: 0x227722,
        size: 2 + Math.random() * 4,
        noGravity: true,
        drag: 0.005,
        pulse: 1,
      });
    }
    // Lightning flash (occasional)
    if (Math.random() > 0.85) {
      this.screenFlashes.push({
        color: 0x44ff44,
        alpha: 0.1,
        life: 4,
        maxLife: 4,
      });
    }
  }

  /** Super weapon impact effect — massive multi-phase VFX */
  superWeaponImpact(x: number, y: number, weaponType: SuperWeaponType): void {
    // Screen flash for all super weapons
    this.screenFlashes.push({
      color: 0xffffff,
      alpha: 0.35,
      life: 12,
      maxLife: 12,
    });

    switch (weaponType) {
      case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
        // Massive fiery explosion
        this.explosion(x, y, 0xff3300, 50);
        this.explosion(x, y, 0xff8800, 35);
        // Lava splashes outward
        for (let i = 0; i < 20; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2 + Math.random() * 4;
          this.particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1,
            life: 50 + Math.random() * 40,
            maxLife: 90,
            color: 0xff4400,
            fadeColor: 0x441100,
            size: 3 + Math.random() * 4,
            shape: 1,
            drag: 0.015,
          });
        }
        // Ground fire ring
        this.shockwaves.push({ x, y, radius: 0, maxRadius: 80, lineWidth: 5, color: 0xff4400, life: 30, maxLife: 30 });
        this.shockwaves.push({ x, y, radius: 0, maxRadius: 50, lineWidth: 8, color: 0xff8800, life: 20, maxLife: 20 });
        // Heavy screen shake
        this.scene.cameras.main.shake(500, 0.015);
        break;

      case SuperWeaponType.POLYMER_EMP:
        // Electric burst with lightning streaks
        for (let i = 0; i < 40; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.5 + Math.random() * 4;
          this.particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 15 + Math.random() * 25,
            maxLife: 40,
            color: 0x4488ff,
            fadeColor: 0x2244aa,
            size: 1 + Math.random() * 2,
            shape: 2, // electric streaks
            noGravity: true,
            drag: 0.02,
          });
        }
        // Central flash
        this.particles.push({
          x, y, vx: 0, vy: 0,
          life: 8, maxLife: 8,
          color: 0xffffff, size: 12,
          noGravity: true,
        });
        // EMP rings
        this.shockwaves.push({ x, y, radius: 0, maxRadius: 100, lineWidth: 3, color: 0x4488ff, life: 25, maxLife: 25 });
        this.shockwaves.push({ x, y, radius: 0, maxRadius: 70, lineWidth: 2, color: 0x88bbff, life: 18, maxLife: 18 });
        // Blue flash
        this.screenFlashes.push({ color: 0x4488ff, alpha: 0.2, life: 10, maxLife: 10 });
        this.scene.cameras.main.shake(300, 0.008);
        break;

      case SuperWeaponType.RESOURCE_FREEZE:
        // Ice crystal burst
        for (let i = 0; i < 30; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.5 + Math.random() * 2;
          this.particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.3,
            life: 50 + Math.random() * 50,
            maxLife: 100,
            color: 0x88ccff,
            fadeColor: 0x4488cc,
            size: 2 + Math.random() * 3,
            shape: 1, // crystal-like squares
            noGravity: true,
            drag: 0.008,
            pulse: 1,
          });
        }
        // Frost ring
        this.shockwaves.push({ x, y, radius: 0, maxRadius: 60, lineWidth: 4, color: 0xaaddff, life: 30, maxLife: 30 });
        // Ice flash
        this.screenFlashes.push({ color: 0x88ccff, alpha: 0.15, life: 15, maxLife: 15 });
        this.scene.cameras.main.shake(200, 0.004);
        break;
    }
  }

  /** Game event visual effect */
  gameEvent(event: GameEvent, viewX: number, viewY: number, viewW: number, viewH: number): void {
    switch (event.type) {
      case GameEventType.ACID_RAIN:
        this.acidRain(viewX, viewY, viewW, viewH);
        // Green tint flash
        this.screenFlashes.push({ color: 0x88ff00, alpha: 0.06, life: 20, maxLife: 20 });
        break;
      case GameEventType.EARTHQUAKE:
        this.scene.cameras.main.shake(800, 0.015);
        // Dust particles from ground
        for (let i = 0; i < 20; i++) {
          this.particles.push({
            x: viewX + Math.random() * viewW,
            y: viewY + viewH - Math.random() * 50,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -0.5 - Math.random() * 1,
            life: 40 + Math.random() * 30,
            maxLife: 70,
            color: 0x888877,
            size: 2 + Math.random() * 3,
            noGravity: true,
            drag: 0.01,
          });
        }
        // Brown screen flash
        this.screenFlashes.push({ color: 0x554422, alpha: 0.12, life: 15, maxLife: 15 });
        break;
      case GameEventType.TOXIC_STORM:
        if (event.x !== undefined && event.y !== undefined) {
          this.toxicStorm(event.x, event.y, event.radius ?? 80);
        }
        break;
      case GameEventType.GARBAGE_SHIP:
        if (event.x !== undefined && event.y !== undefined) {
          // Grand arrival sparkle
          this.explosion(event.x, event.y, 0xffff00, 25);
          // Golden shower particles
          for (let i = 0; i < 15; i++) {
            const angle = Math.random() * Math.PI * 2;
            this.particles.push({
              x: event.x, y: event.y,
              vx: Math.cos(angle) * (1 + Math.random() * 2),
              vy: Math.sin(angle) * (1 + Math.random() * 2) - 1,
              life: 40 + Math.random() * 30,
              maxLife: 70,
              color: 0xffdd44,
              fadeColor: 0xaa8800,
              size: 2 + Math.random() * 2,
              shape: 1,
              noGravity: true,
              drag: 0.01,
            });
          }
          this.shockwaves.push({ x: event.x, y: event.y, radius: 0, maxRadius: 40, lineWidth: 2, color: 0xffff44, life: 20, maxLife: 20 });
        }
        break;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // Enhanced Creative Visual Features
  // ═══════════════════════════════════════════════════════════════

  /** Day/Night overlay — atmospheric tinting with dynamic sky feel */
  private dayNightOverlay: Phaser.GameObjects.Graphics | null = null;

  renderDayNight(phase: DayPhase, progress: number): void {
    if (!this.dayNightOverlay) {
      this.dayNightOverlay = this.scene.add.graphics().setDepth(900).setScrollFactor(0);
    }
    this.dayNightOverlay.clear();

    const cam = this.scene.cameras.main;

    switch (phase) {
      case DayPhase.DAY:
        // No overlay — clear day
        break;
      case DayPhase.DAWN: {
        // Warm golden gradient fading out
        const a = 0.18 * (1 - progress);
        this.dayNightOverlay.fillStyle(0xff8800, a * 0.5);
        this.dayNightOverlay.fillRect(0, 0, cam.width, cam.height / 3);
        this.dayNightOverlay.fillStyle(0xffaa33, a);
        this.dayNightOverlay.fillRect(0, cam.height / 3, cam.width, cam.height * 2 / 3);
        break;
      }
      case DayPhase.DUSK: {
        // Purple-orange sunset with gradient bands
        const a = 0.28 * progress;
        // Upper sky: purple
        this.dayNightOverlay.fillStyle(0x331155, a * 0.8);
        this.dayNightOverlay.fillRect(0, 0, cam.width, cam.height * 0.4);
        // Lower: warm orange
        this.dayNightOverlay.fillStyle(0x663322, a * 0.6);
        this.dayNightOverlay.fillRect(0, cam.height * 0.4, cam.width, cam.height * 0.6);
        // Horizon glow line
        this.dayNightOverlay.fillStyle(0xff6633, a * 0.3);
        this.dayNightOverlay.fillRect(0, cam.height * 0.35, cam.width, cam.height * 0.1);
        break;
      }
      case DayPhase.NIGHT: {
        // Deep blue overlay with subtle pulsing + star vignette
        const pulse = Math.sin(Date.now() / 4000) * 0.02;
        const a = 0.38 + pulse;
        this.dayNightOverlay.fillStyle(0x000022, a);
        this.dayNightOverlay.fillRect(0, 0, cam.width, cam.height);
        // Vignette darkening at edges
        this.dayNightOverlay.fillStyle(0x000011, 0.15);
        this.dayNightOverlay.fillRect(0, 0, cam.width * 0.1, cam.height);
        this.dayNightOverlay.fillRect(cam.width * 0.9, 0, cam.width * 0.1, cam.height);
        this.dayNightOverlay.fillRect(0, 0, cam.width, cam.height * 0.1);
        this.dayNightOverlay.fillRect(0, cam.height * 0.9, cam.width, cam.height * 0.1);
        break;
      }
    }
  }

  /** Ambient floating debris particles — richer atmosphere */
  private ambientTimer = 0;

  ambientDebris(viewX: number, viewY: number, viewW: number, viewH: number): void {
    this.ambientTimer++;
    if (this.ambientTimer % 6 !== 0) return;

    // Floating plastic debris (varied colors)
    const debrisColors = [0x777788, 0x667766, 0x887766, 0x666688, 0x998877];
    this.particles.push({
      x: viewX + Math.random() * viewW,
      y: viewY + Math.random() * viewH,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -0.08 - Math.random() * 0.15,
      life: 140 + Math.random() * 80,
      maxLife: 220,
      color: debrisColors[Math.floor(Math.random() * debrisColors.length)],
      size: 0.8 + Math.random() * 1.2,
      noGravity: true,
      shape: Math.random() > 0.5 ? 1 : 0,
      drag: 0.001,
    });

    // Occasional toxic fume (rising, larger)
    if (this.ambientTimer % 30 === 0) {
      this.particles.push({
        x: viewX + Math.random() * viewW,
        y: viewY + viewH,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -0.25 - Math.random() * 0.25,
        life: 100 + Math.random() * 80,
        maxLife: 180,
        color: 0x44ff44,
        fadeColor: 0x226622,
        size: 3.5 + Math.random() * 3.5,
        noGravity: true,
        drag: 0.002,
        pulse: 1,
      });
    }

    // Occasional dust motes (bright, tiny)
    if (this.ambientTimer % 20 === 0) {
      this.particles.push({
        x: viewX + Math.random() * viewW,
        y: viewY + Math.random() * viewH * 0.5,
        vx: 0.02 + Math.random() * 0.05,
        vy: 0.01 + Math.random() * 0.03,
        life: 200 + Math.random() * 100,
        maxLife: 300,
        color: 0xddddaa,
        size: 0.5 + Math.random() * 0.5,
        noGravity: true,
        pulse: 1,
      });
    }
  }

  /** Floating combat number — with bounce and crit effects */
  floatingNumber(x: number, y: number, damage: number, isCrit: boolean): void {
    const text = this.scene.add
      .text(x, y - 10, `-${Math.round(damage)}`, {
        fontFamily: "monospace",
        fontSize: isCrit ? "18px" : "13px",
        color: isCrit ? "#ff3333" : "#ffddaa",
        stroke: "#000000",
        strokeThickness: isCrit ? 3 : 2,
        fontStyle: isCrit ? "bold" : "normal",
      })
      .setDepth(1000)
      .setOrigin(0.5);

    // Bounce-up animation with slight horizontal drift
    const driftX = (Math.random() - 0.5) * 15;
    this.scene.tweens.add({
      targets: text,
      y: y - (isCrit ? 50 : 35),
      x: x + driftX,
      alpha: 0,
      scaleX: isCrit ? 1.6 : 1.1,
      scaleY: isCrit ? 1.6 : 1.1,
      duration: isCrit ? 1100 : 800,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });

    // Crit hit flash
    if (isCrit) {
      this.hitSpark(x, y);
      this.screenFlashes.push({ color: 0xff0000, alpha: 0.06, life: 5, maxLife: 5 });
    }
  }

  /** Veterancy rank-up — spectacular burst with star particles */
  veterancyRankUp(x: number, y: number, rank: VeterancyRank): void {
    const colors: Record<number, number> = {
      [VeterancyRank.VETERAN]: 0xffcc00,
      [VeterancyRank.ELITE]: 0x00ccff,
      [VeterancyRank.LEGENDARY]: 0xff44ff,
    };
    const color = colors[rank] ?? 0xffcc00;
    const count = rank === VeterancyRank.LEGENDARY ? 30 : rank === VeterancyRank.ELITE ? 18 : 12;

    // Rising sparkle ring
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 1.2 + Math.random() * 1.5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        life: 35 + Math.random() * 25,
        maxLife: 60,
        color,
        size: 2 + Math.random() * 2,
        noGravity: true,
        drag: 0.015,
        shape: Math.random() > 0.5 ? 1 : 0,
        pulse: 1,
      });
    }

    // Central flash
    this.particles.push({
      x, y, vx: 0, vy: 0,
      life: 10, maxLife: 10,
      color: 0xffffff, size: 8,
      noGravity: true,
    });

    // Shockwave ring
    this.shockwaves.push({
      x, y, radius: 0,
      maxRadius: 25 + rank * 5,
      lineWidth: 2,
      color,
      life: 15, maxLife: 15,
    });

    // Star pop text
    const starText = rank === VeterancyRank.LEGENDARY ? "★★★" : rank === VeterancyRank.ELITE ? "★★" : "★";
    const text = this.scene.add
      .text(x, y - 15, starText, {
        fontSize: "16px",
        color: "#" + color.toString(16).padStart(6, "0"),
        stroke: "#000000",
        strokeThickness: 3,
        fontStyle: "bold",
      })
      .setDepth(1000)
      .setOrigin(0.5);

    this.scene.tweens.add({
      targets: text,
      y: y - 40,
      alpha: 0,
      scaleX: 1.8,
      scaleY: 1.8,
      duration: 1400,
      ease: "Back.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  /** Render map scars — craters, rubble, corrosion with depth */
  renderScars(scars: MapScar[], tileSize: number): void {
    const scarColors: Record<string, number> = {
      [ScarType.RUBBLE_PILE]: 0x555555,
      [ScarType.BLAST_CRATER]: 0x332200,
      [ScarType.WRECKAGE_FIELD]: 0x444444,
      [ScarType.CORROSION_STAIN]: 0x336600,
    };
    const scarEdgeColors: Record<string, number> = {
      [ScarType.RUBBLE_PILE]: 0x666666,
      [ScarType.BLAST_CRATER]: 0x221100,
      [ScarType.WRECKAGE_FIELD]: 0x555555,
      [ScarType.CORROSION_STAIN]: 0x44aa00,
    };

    for (const scar of scars) {
      const px = scar.x * tileSize;
      const py = scar.y * tileSize;
      const radius = scar.radius * tileSize;
      const color = scarColors[scar.type] ?? 0x555555;
      const edgeColor = scarEdgeColors[scar.type] ?? 0x666666;

      // Shadow underneath
      this.graphics.fillStyle(0x000000, scar.opacity * 0.15);
      this.graphics.fillCircle(px + 1, py + 1, radius * 1.05);

      // Main body
      this.graphics.fillStyle(color, scar.opacity * 0.5);
      this.graphics.fillCircle(px, py, radius);

      // Edge ring
      this.graphics.lineStyle(1, edgeColor, scar.opacity * 0.3);
      this.graphics.strokeCircle(px, py, radius);

      // Inner detail
      if (scar.type === ScarType.BLAST_CRATER) {
        this.graphics.fillStyle(0x111100, scar.opacity * 0.3);
        this.graphics.fillCircle(px, py, radius * 0.5);
        this.graphics.lineStyle(1, 0x221100, scar.opacity * 0.25);
        this.graphics.strokeCircle(px, py, radius * 0.65);
      }
      if (scar.type === ScarType.CORROSION_STAIN) {
        // Toxic glow
        this.graphics.fillStyle(0x44ff44, scar.opacity * 0.08);
        this.graphics.fillCircle(px, py, radius * 1.3);
      }
    }
  }

  /** Render tactical ping indicator — animated with text label */
  renderPings(pings: TacticalPing[], tileSize: number, currentTick: number): void {
    const pingColors: Record<string, number> = {
      [PingType.ALERT]: 0xffff00,
      [PingType.ATTACK]: 0xff0000,
      [PingType.DEFEND]: 0x0088ff,
      [PingType.HELP]: 0xff8800,
      [PingType.ON_MY_WAY]: 0x00ff00,
    };

    for (const ping of pings) {
      if (ping.expiresAtTick <= currentTick) continue;
      const px = ping.x * tileSize;
      const py = ping.y * tileSize;
      const color = pingColors[ping.type] ?? 0xffffff;
      const remaining = Math.min(1, (ping.expiresAtTick - currentTick) / 100);
      const pulse = 0.5 + Math.sin(Date.now() / 150) * 0.5;
      const wave = Math.sin(Date.now() / 300) * 6;

      // Outer pulsing ring (expanding)
      this.graphics.lineStyle(2.5, color, pulse * remaining * 0.7);
      this.graphics.strokeCircle(px, py, 22 + wave);

      // Inner ring
      this.graphics.lineStyle(1.5, color, remaining * 0.8);
      this.graphics.strokeCircle(px, py, 12);

      // Central diamond
      this.graphics.fillStyle(color, 0.4 * remaining);
      this.graphics.fillCircle(px, py, 6);

      // Center bright dot
      this.graphics.fillStyle(color, remaining);
      this.graphics.fillCircle(px, py, 2);

      // Directional arrows (pointing inward)
      const arrowDist = 28 + wave * 0.5;
      for (let a = 0; a < 4; a++) {
        const angle = (Math.PI / 2) * a;
        const ax = px + Math.cos(angle) * arrowDist;
        const ay = py + Math.sin(angle) * arrowDist;
        this.graphics.fillStyle(color, 0.5 * remaining);
        this.graphics.fillCircle(ax, ay, 2);
      }
    }
  }

  /** Camera cinematic — smooth zoom + pan to a target, then back */
  cinematicZoom(x: number, y: number, duration = 2000): void {
    const cam = this.scene.cameras.main;
    const origZoom = cam.zoom;
    const origX = cam.scrollX + cam.width / 2;
    const origY = cam.scrollY + cam.height / 2;

    cam.pan(x, y, duration * 0.4, "Cubic.easeInOut");
    cam.zoomTo(origZoom * 1.5, duration * 0.4, "Cubic.easeInOut");

    // White flash at peak
    this.scene.time.delayedCall(duration * 0.35, () => {
      this.screenFlashes.push({ color: 0xffffff, alpha: 0.15, life: 10, maxLife: 10 });
    });

    this.scene.time.delayedCall(duration * 0.6, () => {
      cam.pan(origX, origY, duration * 0.4, "Cubic.easeInOut");
      cam.zoomTo(origZoom, duration * 0.4, "Cubic.easeInOut");
    });
  }

  /** Unit spawn pop effect — squash & stretch with glow */
  spawnPop(x: number, y: number): void {
    // Radial burst
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * 1.5,
        vy: Math.sin(angle) * 1.5,
        life: 12,
        maxLife: 12,
        color: 0x44aaff,
        size: 2,
        noGravity: true,
        drag: 0.05,
      });
    }
    // Central flash
    this.particles.push({
      x, y, vx: 0, vy: 0,
      life: 6, maxLife: 6,
      color: 0xffffff, size: 5,
      noGravity: true,
    });
    // Small shockwave
    this.shockwaves.push({
      x, y, radius: 0,
      maxRadius: 15,
      lineWidth: 1,
      color: 0x44aaff,
      life: 10, maxLife: 10,
    });
  }

  /** Resource collection sparkle — golden particles rising */
  collectSparkle(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -0.5 - Math.random() * 0.8,
        life: 20 + Math.random() * 15,
        maxLife: 35,
        color: 0xffdd44,
        size: 1 + Math.random() * 1.5,
        noGravity: true,
        shape: 1,
        pulse: 1,
      });
    }
  }

  /** Building construction sparks — welding effect */
  constructionSpark(x: number, y: number): void {
    if (Math.random() > 0.3) return;
    for (let i = 0; i < 3; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.6;
      const speed = 0.5 + Math.random() * 1.5;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 10 + Math.random() * 8,
        maxLife: 18,
        color: 0xffee44,
        fadeColor: 0xff8800,
        size: 1 + Math.random(),
        shape: 2,
        drag: 0.03,
      });
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.screenGraphics.destroy();
    this.dayNightOverlay?.destroy();
    this.particles = [];
    this.shockwaves = [];
    this.screenFlashes = [];
  }
}
