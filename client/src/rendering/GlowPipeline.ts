// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Glow Post-Processing Pipeline (Phase 6: Visual Signature)
// ═══════════════════════════════════════════════════════════════
//
// "The Glowing Wasteland" — Blade Runner 2049 meets pixel art
// Selective bloom applied only to glow-tagged sprites for performance.
//
// Quality tiers:
//   LOW  — No bloom, no glow (integrated GPU)
//   MED  — Building bloom only, reduced intensity
//   HIGH — Full bloom, all particles, dynamic lighting
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";

// ── Quality Settings ──

export enum QualityTier {
  LOW = "LOW",
  MED = "MED",
  HIGH = "HIGH",
}

export interface GlowSettings {
  enabled: boolean;
  bloomIntensity: number;
  bloomThreshold: number;
  blurStrength: number;
  glowRadius: number;
}

export const QUALITY_PRESETS: Record<QualityTier, GlowSettings> = {
  [QualityTier.LOW]: {
    enabled: false,
    bloomIntensity: 0,
    bloomThreshold: 1.0,
    blurStrength: 0,
    glowRadius: 0,
  },
  [QualityTier.MED]: {
    enabled: true,
    bloomIntensity: 0.4,
    bloomThreshold: 0.6,
    blurStrength: 4,
    glowRadius: 2,
  },
  [QualityTier.HIGH]: {
    enabled: true,
    bloomIntensity: 0.7,
    bloomThreshold: 0.4,
    blurStrength: 8,
    glowRadius: 4,
  },
};

// ── Vertex Shader (shared) ──

const VERT_SHADER = `
  precision mediump float;

  uniform mat4 uProjectionMatrix;

  attribute vec2 inPosition;
  attribute vec2 inTexCoord;

  varying vec2 outTexCoord;

  void main() {
    gl_Position = uProjectionMatrix * vec4(inPosition, 0.0, 1.0);
    outTexCoord = inTexCoord;
  }
`;

// ── Fragment Shader: Brightness Extract ──

const BRIGHTNESS_EXTRACT_FRAG = `
  precision mediump float;

  uniform sampler2D uMainSampler;
  uniform float uThreshold;

  varying vec2 outTexCoord;

  void main() {
    vec4 color = texture2D(uMainSampler, outTexCoord);
    float brightness = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));

    if (brightness > uThreshold) {
      gl_FragColor = color;
    } else {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
    }
  }
`;

// ── Fragment Shader: Gaussian Blur ──

const GAUSSIAN_BLUR_FRAG = `
  precision mediump float;

  uniform sampler2D uMainSampler;
  uniform vec2 uResolution;
  uniform vec2 uDirection;
  uniform float uStrength;

  varying vec2 outTexCoord;

  void main() {
    vec2 texelSize = vec2(1.0) / uResolution;
    vec4 result = vec4(0.0);

    // 9-tap Gaussian kernel
    float weights[5];
    weights[0] = 0.227027;
    weights[1] = 0.194594;
    weights[2] = 0.121622;
    weights[3] = 0.054054;
    weights[4] = 0.016216;

    result += texture2D(uMainSampler, outTexCoord) * weights[0];

    for (int i = 1; i < 5; i++) {
      vec2 offset = uDirection * texelSize * float(i) * uStrength;
      result += texture2D(uMainSampler, outTexCoord + offset) * weights[i];
      result += texture2D(uMainSampler, outTexCoord - offset) * weights[i];
    }

    gl_FragColor = result;
  }
`;

// ── Fragment Shader: Bloom Composite ──

const BLOOM_COMPOSITE_FRAG = `
  precision mediump float;

  uniform sampler2D uMainSampler;
  uniform sampler2D uBloomSampler;
  uniform float uIntensity;
  uniform vec3 uTintColor;

  varying vec2 outTexCoord;

  void main() {
    vec4 baseColor = texture2D(uMainSampler, outTexCoord);
    vec4 bloomColor = texture2D(uBloomSampler, outTexCoord);

    // Tint bloom with faction glow color
    bloomColor.rgb *= uTintColor;

    // Additive blend
    gl_FragColor = baseColor + bloomColor * uIntensity;
    gl_FragColor.a = baseColor.a;
  }
`;

// ── Fragment Shader: Simple Glow Outline ──

const GLOW_OUTLINE_FRAG = `
  precision mediump float;

  uniform sampler2D uMainSampler;
  uniform vec2 uResolution;
  uniform vec3 uGlowColor;
  uniform float uGlowRadius;
  uniform float uGlowIntensity;

  varying vec2 outTexCoord;

  void main() {
    vec4 color = texture2D(uMainSampler, outTexCoord);
    vec2 texelSize = vec2(1.0) / uResolution;

    if (color.a < 0.1) {
      // Check neighboring pixels for glow outline
      float maxAlpha = 0.0;
      for (float x = -2.0; x <= 2.0; x += 1.0) {
        for (float y = -2.0; y <= 2.0; y += 1.0) {
          if (x == 0.0 && y == 0.0) continue;
          vec2 offset = vec2(x, y) * texelSize * uGlowRadius;
          float neighborAlpha = texture2D(uMainSampler, outTexCoord + offset).a;
          maxAlpha = max(maxAlpha, neighborAlpha);
        }
      }

      if (maxAlpha > 0.1) {
        float dist = length(vec2(0.0)) ; // distance-based falloff
        gl_FragColor = vec4(uGlowColor, maxAlpha * uGlowIntensity * 0.6);
      } else {
        gl_FragColor = vec4(0.0);
      }
    } else {
      gl_FragColor = color;
    }
  }
`;

// ═══════════════════════════════════════════════════════════════
// GlowPipeline — Phaser 3 Post-FX Pipeline
// ═══════════════════════════════════════════════════════════════

export class GlowPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  private settings: GlowSettings;
  private _glowColor: [number, number, number] = [0, 0.96, 1]; // Default: Neon Cyan

  constructor(game: Phaser.Game) {
    super({
      game,
      name: "GlowPipeline",
      fragShader: GLOW_OUTLINE_FRAG,
      vertShader: VERT_SHADER,
    });

    this.settings = { ...QUALITY_PRESETS[QualityTier.HIGH] };
  }

  /** Set quality tier */
  setQuality(tier: QualityTier): void {
    this.settings = { ...QUALITY_PRESETS[tier] };
  }

  /** Set glow color from hex string (e.g., "#00F5FF") */
  setGlowColor(hex: string): void {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    this._glowColor = [r, g, b];
  }

  /** Set glow color from RGB components (0-1 range) */
  setGlowColorRGB(r: number, g: number, b: number): void {
    this._glowColor = [r, g, b];
  }

  onPreRender(): void {
    if (!this.settings.enabled) return;

    this.set1f("uGlowRadius", this.settings.glowRadius);
    this.set1f("uGlowIntensity", this.settings.bloomIntensity);
    this.set3f("uGlowColor", this._glowColor[0], this._glowColor[1], this._glowColor[2]);

    const renderer = this.renderer;
    if (renderer) {
      this.set2f("uResolution", renderer.width, renderer.height);
    }
  }

  /** Check if glow is currently enabled */
  get isEnabled(): boolean {
    return this.settings.enabled;
  }

  /** Current settings */
  get currentSettings(): Readonly<GlowSettings> {
    return this.settings;
  }
}

// ═══════════════════════════════════════════════════════════════
// BloomPipeline — Full-screen Bloom Effect (HIGH quality only)
// ═══════════════════════════════════════════════════════════════

export class BloomPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  private intensity: number = 0.7;
  private threshold: number = 0.4;
  private blurStrength: number = 8;

  constructor(game: Phaser.Game) {
    super({
      game,
      name: "BloomPipeline",
      fragShader: GAUSSIAN_BLUR_FRAG,
      vertShader: VERT_SHADER,
    });
  }

  setIntensity(value: number): void {
    this.intensity = Math.max(0, Math.min(1, value));
  }

  setThreshold(value: number): void {
    this.threshold = Math.max(0, Math.min(1, value));
  }

  setBlurStrength(value: number): void {
    this.blurStrength = Math.max(1, Math.min(16, value));
  }

  onPreRender(): void {
    this.set1f("uStrength", this.blurStrength * this.intensity);
    this.set2f("uDirection", 1.0, 0.0); // Horizontal pass

    const renderer = this.renderer;
    if (renderer) {
      this.set2f("uResolution", renderer.width * this.threshold, renderer.height * this.threshold);
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// Helper: Register Pipelines with Phaser
// ═══════════════════════════════════════════════════════════════

export function registerGlowPipelines(game: Phaser.Game): void {
  const renderer = game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) {
    console.warn("[GlowPipeline] WebGL not available — glow effects disabled");
    return;
  }

  renderer.pipelines.addPostPipeline("GlowPipeline", GlowPipeline);
  renderer.pipelines.addPostPipeline("BloomPipeline", BloomPipeline);

  console.log("[GlowPipeline] Registered glow + bloom pipelines");
}

/**
 * Apply glow effect to a Phaser game object
 * @param gameObject - Sprite, Image, or Container
 * @param glowColor - Hex color string (e.g., "#00F5FF")
 * @param quality - Quality tier override (uses saved setting if not provided)
 */
export function applyGlow(
  gameObject: Phaser.GameObjects.Components.PostPipeline,
  glowColor: string,
  quality?: QualityTier,
): void {
  const pipeline = gameObject.postFX?.addGlow(
    parseInt(glowColor.replace("#", "0x")),
    quality === QualityTier.LOW ? 0 : 4,
    0,
    false,
    quality === QualityTier.LOW ? 0 : 0.1,
    quality === QualityTier.MED ? 12 : 24,
  );

  if (pipeline) {
    (gameObject as any).__glowFX = pipeline;
  }
}

/**
 * Remove glow effect from a game object
 */
export function removeGlow(
  gameObject: Phaser.GameObjects.Components.PostPipeline,
): void {
  const fx = (gameObject as any).__glowFX;
  if (fx) {
    gameObject.postFX?.remove(fx);
    (gameObject as any).__glowFX = null;
  }
}

// ── Exported Shader Sources (for advanced use) ──

export const SHADERS = {
  VERT_SHADER,
  BRIGHTNESS_EXTRACT_FRAG,
  GAUSSIAN_BLUR_FRAG,
  BLOOM_COMPOSITE_FRAG,
  GLOW_OUTLINE_FRAG,
} as const;
