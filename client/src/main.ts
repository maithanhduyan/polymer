// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Phaser Game Bootstrap
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene.js";
import { LoginScene } from "./scenes/LoginScene.js";
import { MenuScene } from "./scenes/MenuScene.js";
import { GameScene } from "./scenes/GameScene.js";
import { HUDScene } from "./scenes/HUDScene.js";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game-container",
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: "#111111",
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, LoginScene, MenuScene, GameScene, HUDScene],
  input: {
    mouse: {
      preventDefaultWheel: true,
    },
  },
};

// Launch the game
new Phaser.Game(config);

console.log("⚔️ Polymer Wars — Client initialized");
