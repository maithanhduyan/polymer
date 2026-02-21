// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Phaser Game Bootstrap
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene.js";
import { LoginScene } from "./scenes/LoginScene.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { FactionSelectScene } from "./scenes/FactionSelectScene.js";
import { GameScene } from "./scenes/GameScene.js";
import { HUDScene } from "./scenes/HUDScene.js";
import { registerGlowPipelines } from "./rendering/GlowPipeline.js";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL, // Required for custom pipelines
  parent: "game-container",
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: "#111111",
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, LoginScene, MenuScene, FactionSelectScene, GameScene, HUDScene],
  input: {
    mouse: {
      preventDefaultWheel: true,
    },
  },
};

// Launch the game
const game = new Phaser.Game(config);

// Register glow/bloom post-FX pipelines after renderer is ready (Phase 6: Glowing Wasteland)
game.events.once("ready", () => {
  registerGlowPipelines(game);
});

console.log("⚔️ Polymer Wars — Client initialized (Phase 6: Glow Enabled)");
