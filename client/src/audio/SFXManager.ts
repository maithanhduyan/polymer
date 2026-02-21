// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Sound Effects Manager
// Uses Web Audio API procedural generation (no external audio files needed)
// ═══════════════════════════════════════════════════════════════

export class SFXManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.3;

  constructor() {
    // AudioContext must be created after user interaction
    try {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      console.warn("[SFX] Web Audio API not available");
    }
  }

  /** Resume AudioContext (must be called after user gesture) */
  resume(): void {
    if (this.ctx?.state === "suspended") {
      this.ctx.resume();
    }
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
    return this.muted;
  }

  // ── Sound effects ──

  /** Short click/select sound */
  select(): void {
    this.playTone(800, 0.05, "square", 0.15);
  }

  /** Unit command acknowledged */
  command(): void {
    this.playTone(600, 0.08, "sine", 0.1);
    this.playTone(900, 0.06, "sine", 0.1, 0.05);
  }

  /** Building placement */
  build(): void {
    this.playTone(200, 0.15, "triangle", 0.2);
    this.playTone(300, 0.1, "triangle", 0.15, 0.08);
  }

  /** Unit trained / spawned */
  unitSpawned(): void {
    this.playTone(400, 0.1, "sine", 0.12);
    this.playTone(600, 0.08, "sine", 0.1, 0.06);
  }

  /** Explosion (unit death / building destroyed) */
  explosion(): void {
    this.playNoise(0.2, 0.3);
    this.playTone(80, 0.3, "sawtooth", 0.2);
  }

  /** Large explosion (super weapon) */
  bigExplosion(): void {
    this.playNoise(0.4, 0.5);
    this.playTone(60, 0.5, "sawtooth", 0.3);
    this.playTone(40, 0.6, "sawtooth", 0.2, 0.1);
  }

  /** Error / cannot afford */
  error(): void {
    this.playTone(200, 0.15, "square", 0.1);
    this.playTone(150, 0.15, "square", 0.1, 0.1);
  }

  /** Game start */
  gameStart(): void {
    this.playTone(400, 0.15, "sine", 0.15);
    this.playTone(500, 0.15, "sine", 0.15, 0.12);
    this.playTone(700, 0.15, "sine", 0.15, 0.24);
    this.playTone(900, 0.2, "sine", 0.2, 0.36);
  }

  /** Victory jingle */
  victory(): void {
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    for (let i = 0; i < notes.length; i++) {
      this.playTone(notes[i], 0.25, "sine", 0.2, i * 0.15);
    }
  }

  /** Defeat sound */
  defeat(): void {
    this.playTone(300, 0.3, "sawtooth", 0.15);
    this.playTone(200, 0.4, "sawtooth", 0.15, 0.15);
    this.playTone(100, 0.5, "sawtooth", 0.2, 0.35);
  }

  /** Event warning (acid rain, earthquake, etc.) */
  eventWarning(): void {
    this.playTone(800, 0.1, "square", 0.15);
    this.playTone(600, 0.1, "square", 0.15, 0.12);
    this.playTone(800, 0.1, "square", 0.15, 0.24);
  }

  /** Chat message received */
  chatMessage(): void {
    this.playTone(1200, 0.03, "sine", 0.08);
  }

  // ── Low-level audio primitives ──

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration + 0.01);
  }

  private playNoise(duration: number, volume: number, delay = 0): void {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.max(0, 1 - i / bufferSize);
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
    source.connect(gain);
    gain.connect(this.masterGain);
    source.start(this.ctx.currentTime + delay);
  }

  destroy(): void {
    this.ctx?.close();
    this.ctx = null;
  }

  /** Veterancy rank-up — ascending sparkle tones */
  levelUp(): void {
    this.playTone(600, 0.1, "sine", 0.12, 0);
    this.playTone(800, 0.1, "sine", 0.12, 0.1);
    this.playTone(1000, 0.15, "sine", 0.15, 0.2);
    this.playTone(1200, 0.2, "sine", 0.08, 0.3);
  }

  /** Tactical ping — short alert beep */
  ping(): void {
    this.playTone(880, 0.08, "square", 0.08, 0);
    this.playTone(1100, 0.08, "square", 0.06, 0.08);
  }
}

/** Singleton for global sound access */
export const sfx = new SFXManager();
