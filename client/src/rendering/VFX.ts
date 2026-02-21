// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Visual Effects System
// Lightweight particle/tween-based effects for combat, events, etc.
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

/** Simple sprite-less particle */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export class VFXManager {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private particles: Particle[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(500);
  }

  update(): void {
    this.graphics.clear();

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      p.vy += 0.02; // slight gravity

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      const alpha = Math.max(0, p.life / p.maxLife);
      this.graphics.fillStyle(p.color, alpha);
      this.graphics.fillCircle(p.x, p.y, p.size * alpha);
    }
  }

  /** Explosion at world position — used for unit death, building destruction */
  explosion(x: number, y: number, color = 0xff6600, count = 12): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30 + Math.random() * 30,
        maxLife: 60,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  /** Small hit spark — used for combat damage */
  hitSpark(x: number, y: number): void {
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 10 + Math.random() * 10,
        maxLife: 20,
        color: 0xffff00,
        size: 1 + Math.random() * 2,
      });
    }
  }

  /** Fire effect — used for buildings on fire / hot plastic sprayer */
  fire(x: number, y: number, intensity = 1): void {
    const count = Math.floor(3 * intensity);
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -0.5 - Math.random() * 1,
        life: 20 + Math.random() * 20,
        maxLife: 40,
        color: Math.random() > 0.5 ? 0xff4400 : 0xff8800,
        size: 2 + Math.random() * 2,
      });
    }
  }

  /** Acid rain drops — visual effect during acid rain event */
  acidRain(viewX: number, viewY: number, viewW: number, _viewH: number): void {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: viewX + Math.random() * viewW,
        y: viewY - 10,
        vx: -0.3,
        vy: 3 + Math.random() * 2,
        life: 40 + Math.random() * 20,
        maxLife: 60,
        color: 0x88ff00,
        size: 1,
      });
    }
  }

  /** Toxic storm — swirling green particles */
  toxicStorm(cx: number, cy: number, radius: number): void {
    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      this.particles.push({
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        vx: Math.cos(angle + Math.PI / 2) * 1,
        vy: Math.sin(angle + Math.PI / 2) * 1,
        life: 40 + Math.random() * 40,
        maxLife: 80,
        color: 0x44ff44,
        size: 2 + Math.random() * 3,
      });
    }
  }

  /** Super weapon impact effect */
  superWeaponImpact(x: number, y: number, weaponType: SuperWeaponType): void {
    switch (weaponType) {
      case SuperWeaponType.MOLTEN_PLASTIC_BOMB:
        // Big orange/red explosion
        this.explosion(x, y, 0xff3300, 40);
        this.explosion(x, y, 0xff8800, 30);
        break;
      case SuperWeaponType.POLYMER_EMP:
        // Electric blue burst
        for (let i = 0; i < 30; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1 + Math.random() * 3;
          this.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 20 + Math.random() * 30,
            maxLife: 50,
            color: 0x4488ff,
            size: 1 + Math.random() * 2,
          });
        }
        break;
      case SuperWeaponType.RESOURCE_FREEZE:
        // Ice blue crystals
        for (let i = 0; i < 20; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.3 + Math.random() * 1.5;
          this.particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            life: 40 + Math.random() * 40,
            maxLife: 80,
            color: 0x88ccff,
            size: 2 + Math.random() * 3,
          });
        }
        break;
    }
  }

  /** Game event visual effect */
  gameEvent(event: GameEvent, viewX: number, viewY: number, viewW: number, viewH: number): void {
    switch (event.type) {
      case GameEventType.ACID_RAIN:
        this.acidRain(viewX, viewY, viewW, viewH);
        break;
      case GameEventType.EARTHQUAKE:
        // Screen shake handled by camera
        this.scene.cameras.main.shake(500, 0.01);
        break;
      case GameEventType.TOXIC_STORM:
        if (event.x !== undefined && event.y !== undefined) {
          this.toxicStorm(event.x, event.y, event.radius ?? 80);
        }
        break;
      case GameEventType.GARBAGE_SHIP:
        // Sparkle at center
        if (event.x !== undefined && event.y !== undefined) {
          this.explosion(event.x, event.y, 0xffff00, 20);
        }
        break;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // NEW — Creative Visual Features
  // ═══════════════════════════════════════════════════════════════

  /** Day/Night overlay — draws a semi-transparent tint over the entire camera viewport */
  private dayNightOverlay: Phaser.GameObjects.Graphics | null = null;

  renderDayNight(phase: DayPhase, progress: number): void {
    if (!this.dayNightOverlay) {
      this.dayNightOverlay = this.scene.add.graphics().setDepth(900).setScrollFactor(0);
    }
    this.dayNightOverlay.clear();

    let alpha = 0;
    let tintColor = 0x000033; // night blue

    switch (phase) {
      case DayPhase.DAY:
        alpha = 0; // no overlay during day
        break;
      case DayPhase.DAWN:
        // Warm golden tint fading out
        tintColor = 0xff8800;
        alpha = 0.15 * (1 - progress);
        break;
      case DayPhase.DUSK:
        // Purple-orange sunset tint fading in
        tintColor = 0x442266;
        alpha = 0.25 * progress;
        break;
      case DayPhase.NIGHT:
        // Dark blue overlay, slight pulsing
        tintColor = 0x000033;
        alpha = 0.35 + Math.sin(Date.now() / 3000) * 0.03;
        break;
    }

    if (alpha > 0) {
      const cam = this.scene.cameras.main;
      this.dayNightOverlay.fillStyle(tintColor, alpha);
      this.dayNightOverlay.fillRect(0, 0, cam.width, cam.height);
    }
  }

  /** Ambient floating debris particles — call every frame for atmosphere */
  private ambientTimer = 0;

  ambientDebris(viewX: number, viewY: number, viewW: number, viewH: number): void {
    this.ambientTimer++;
    if (this.ambientTimer % 8 !== 0) return; // spawn every 8 frames

    // Floating plastic debris
    this.particles.push({
      x: viewX + Math.random() * viewW,
      y: viewY + Math.random() * viewH,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -0.1 - Math.random() * 0.2,
      life: 120 + Math.random() * 60,
      maxLife: 180,
      color: Math.random() > 0.5 ? 0x888888 : 0x666699,
      size: 1 + Math.random() * 1.5,
    });

    // Occasional toxic fume
    if (this.ambientTimer % 40 === 0) {
      this.particles.push({
        x: viewX + Math.random() * viewW,
        y: viewY + viewH,
        vx: (Math.random() - 0.5) * 0.1,
        vy: -0.3 - Math.random() * 0.3,
        life: 80 + Math.random() * 60,
        maxLife: 140,
        color: 0x44ff44,
        size: 3 + Math.random() * 3,
      });
    }
  }

  /** Floating combat number — displays damage dealt above a target */
  floatingNumber(x: number, y: number, damage: number, isCrit: boolean): void {
    const text = this.scene.add
      .text(x, y - 10, `-${Math.round(damage)}`, {
        fontFamily: "monospace",
        fontSize: isCrit ? "16px" : "12px",
        color: isCrit ? "#ff4444" : "#ffddaa",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setDepth(1000)
      .setOrigin(0.5);

    this.scene.tweens.add({
      targets: text,
      y: y - 40,
      alpha: 0,
      scaleX: isCrit ? 1.5 : 1,
      scaleY: isCrit ? 1.5 : 1,
      duration: 900,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  /** Veterancy rank-up burst — sparkle effect when unit ranks up */
  veterancyRankUp(x: number, y: number, rank: VeterancyRank): void {
    const colors: Record<number, number> = {
      [VeterancyRank.VETERAN]: 0xffcc00,
      [VeterancyRank.ELITE]: 0x00ccff,
      [VeterancyRank.LEGENDARY]: 0xff44ff,
    };
    const color = colors[rank] ?? 0xffcc00;
    const count = rank === VeterancyRank.LEGENDARY ? 25 : rank === VeterancyRank.ELITE ? 15 : 10;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 1 + Math.random() * 1.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        life: 40 + Math.random() * 20,
        maxLife: 60,
        color,
        size: 2 + Math.random() * 2,
      });
    }

    // Star pop text
    const starText = rank === VeterancyRank.LEGENDARY ? "★★★" : rank === VeterancyRank.ELITE ? "★★" : "★";
    const text = this.scene.add
      .text(x, y - 15, starText, {
        fontSize: "14px",
        color: "#" + color.toString(16).padStart(6, "0"),
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setDepth(1000)
      .setOrigin(0.5);

    this.scene.tweens.add({
      targets: text,
      y: y - 35,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 1200,
      ease: "Back.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  /** Render map scars — craters, rubble, corrosion stains */
  renderScars(scars: MapScar[], tileSize: number): void {
    const scarColors: Record<string, number> = {
      [ScarType.RUBBLE_PILE]: 0x555555,
      [ScarType.BLAST_CRATER]: 0x332200,
      [ScarType.WRECKAGE_FIELD]: 0x444444,
      [ScarType.CORROSION_STAIN]: 0x336600,
    };

    for (const scar of scars) {
      const px = scar.x * tileSize;
      const py = scar.y * tileSize;
      const radius = scar.radius * tileSize;
      const color = scarColors[scar.type] ?? 0x555555;

      this.graphics.fillStyle(color, scar.opacity * 0.5);
      this.graphics.fillCircle(px, py, radius);

      // Inner detail ring
      if (scar.type === ScarType.BLAST_CRATER) {
        this.graphics.lineStyle(1, 0x221100, scar.opacity * 0.3);
        this.graphics.strokeCircle(px, py, radius * 0.6);
      }
    }
  }

  /** Render tactical ping indicator */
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
      const remaining = (ping.expiresAtTick - currentTick) / 100;
      const pulse = 0.6 + Math.sin(Date.now() / 200) * 0.4;

      // Pulsing outer ring
      this.graphics.lineStyle(2, color, pulse * remaining);
      this.graphics.strokeCircle(px, py, 20 + Math.sin(Date.now() / 300) * 5);

      // Inner circle
      this.graphics.fillStyle(color, 0.3 * remaining);
      this.graphics.fillCircle(px, py, 10);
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

    this.scene.time.delayedCall(duration * 0.6, () => {
      cam.pan(origX, origY, duration * 0.4, "Cubic.easeInOut");
      cam.zoomTo(origZoom, duration * 0.4, "Cubic.easeInOut");
    });
  }

  /** Unit spawn pop effect — squash & stretch */
  spawnPop(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * 1.2,
        vy: Math.sin(angle) * 1.2,
        life: 15,
        maxLife: 15,
        color: 0x44aaff,
        size: 2,
      });
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.dayNightOverlay?.destroy();
    this.particles = [];
  }
}
