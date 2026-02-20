// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Visual Effects System
// Lightweight particle/tween-based effects for combat, events, etc.
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { SuperWeaponType, GameEventType, type GameEvent } from "@polymer/shared";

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

  destroy(): void {
    this.graphics.destroy();
    this.particles = [];
  }
}
