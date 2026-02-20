// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Login Scene (authentication UI)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { Socket } from "../networking/Socket.js";
import { CommandSender } from "../networking/CommandSender.js";
import { StateReceiver } from "../networking/StateReceiver.js";

const enum AuthState {
  CONNECTING,
  LOGIN_FORM,
  REGISTER_FORM,
  AUTHENTICATING,
  AUTHENTICATED,
}

export class LoginScene extends Phaser.Scene {
  private socket!: Socket;
  private sender!: CommandSender;
  private receiver!: StateReceiver;

  private authState = AuthState.CONNECTING;
  private statusText!: Phaser.GameObjects.Text;
  private formContainer!: Phaser.GameObjects.Container;
  private usernameInput = "";
  private passwordInput = "";
  private displayNameInput = "";

  // UI refs
  private loginBtn!: Phaser.GameObjects.Container;
  private registerBtn!: Phaser.GameObjects.Container;
  private guestBtn!: Phaser.GameObjects.Container;
  private switchLabel!: Phaser.GameObjects.Text;
  private formTitle!: Phaser.GameObjects.Text;
  private usernameText!: Phaser.GameObjects.Text;
  private passwordText!: Phaser.GameObjects.Text;
  private displayNameText!: Phaser.GameObjects.Text;
  private displayNameLabel!: Phaser.GameObjects.Text;

  // Background particles
  private particles: { x: number; y: number; vx: number; vy: number; size: number; alpha: number }[] = [];
  private particleGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: "LoginScene" });
  }

  create(): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    const cx = w / 2;

    // Reset
    this.authState = AuthState.CONNECTING;
    this.usernameInput = "";
    this.passwordInput = "";
    this.displayNameInput = "";

    // ── Animated background ──
    this.particleGraphics = this.add.graphics().setDepth(0);
    this.particles = [];
    for (let i = 0; i < 40; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: 1 + Math.random() * 2,
        alpha: 0.05 + Math.random() * 0.15,
      });
    }

    // ── Title ──
    this.add
      .text(cx, 60, "POLYMER WARS", {
        fontSize: "48px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(1);

    this.add
      .text(cx, 110, "⚔  The Plastic War  ⚔", {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#337733",
      })
      .setOrigin(0.5)
      .setDepth(1);

    // ── Status ──
    this.statusText = this.add
      .text(cx, 145, "Connecting...", {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#ffff00",
      })
      .setOrigin(0.5)
      .setDepth(1);

    // ── Form container ──
    this.formContainer = this.add.container(0, 0).setDepth(1);

    this.formTitle = this.add
      .text(cx, 180, "LOGIN", {
        fontSize: "20px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.formContainer.add(this.formTitle);

    // Username field
    const uLabel = this.add.text(cx - 130, 215, "Username:", {
      fontSize: "12px", fontFamily: "monospace", color: "#aaffaa",
    });
    this.usernameText = this.add.text(cx - 130, 233, "▌", {
      fontSize: "14px", fontFamily: "monospace", color: "#ffffff",
      backgroundColor: "#1a1a1a", padding: { x: 8, y: 4 },
      fixedWidth: 260,
    });
    this.formContainer.add([uLabel, this.usernameText]);

    // Password field
    const pLabel = this.add.text(cx - 130, 265, "Password:", {
      fontSize: "12px", fontFamily: "monospace", color: "#aaffaa",
    });
    this.passwordText = this.add.text(cx - 130, 283, "▌", {
      fontSize: "14px", fontFamily: "monospace", color: "#ffffff",
      backgroundColor: "#1a1a1a", padding: { x: 8, y: 4 },
      fixedWidth: 260,
    });
    this.formContainer.add([pLabel, this.passwordText]);

    // Display name field (register only)
    this.displayNameLabel = this.add.text(cx - 130, 315, "Display Name:", {
      fontSize: "12px", fontFamily: "monospace", color: "#aaffaa",
    }).setVisible(false);
    this.displayNameText = this.add.text(cx - 130, 333, "▌", {
      fontSize: "14px", fontFamily: "monospace", color: "#ffffff",
      backgroundColor: "#1a1a1a", padding: { x: 8, y: 4 },
      fixedWidth: 260,
    }).setVisible(false);
    this.formContainer.add([this.displayNameLabel, this.displayNameText]);

    // ── Buttons ──
    this.loginBtn = this.createButton(cx, 370, "LOGIN", 120, () => this.doLogin());
    this.registerBtn = this.createButton(cx, 370, "REGISTER", 120, () => this.doRegister());
    this.registerBtn.setVisible(false);

    this.switchLabel = this.add.text(cx, 410, "No account? Register →", {
      fontSize: "11px", fontFamily: "monospace", color: "#88ff88",
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.switchLabel.on("pointerdown", () => this.toggleForm());

    this.guestBtn = this.createButton(cx, 450, "PLAY AS GUEST", 160, () => this.playAsGuest());

    this.formContainer.add([
      this.loginBtn, this.registerBtn, this.switchLabel, this.guestBtn,
    ]);

    this.formContainer.setVisible(false);

    // ── Keyboard input ──
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => this.handleKeyInput(event));

    // ── Connect ──
    this.connectToServer();
  }

  update(): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.particleGraphics.clear();
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      this.particleGraphics.fillStyle(0x00ff00, p.alpha);
      this.particleGraphics.fillCircle(p.x, p.y, p.size);
    }
  }

  // ══════════════════════════════════════
  // Networking
  // ══════════════════════════════════════

  private async connectToServer(): Promise<void> {
    this.socket = new Socket();
    this.sender = new CommandSender(this.socket);
    this.receiver = new StateReceiver(this.socket);

    this.receiver.onAuthSuccess = (_token, account) => {
      this.authState = AuthState.AUTHENTICATED;
      this.statusText.setText(`✓ Welcome, ${account.displayName}!`);
      this.statusText.setColor("#44ff44");
      // Short delay to show welcome, then proceed to menu
      this.time.delayedCall(500, () => this.goToMenu());
    };

    this.receiver.onAuthError = (message) => {
      this.authState = AuthState.LOGIN_FORM;
      this.statusText.setText(`❌ ${message}`);
      this.statusText.setColor("#ff4444");
      this.loginBtn.setVisible(this.authState === AuthState.LOGIN_FORM);
    };

    try {
      await this.socket.connect();
      this.statusText.setText("✓ Connected");
      this.statusText.setColor("#44ff44");

      // Try to restore session from localStorage
      const savedToken = this.getSavedToken();
      if (savedToken) {
        this.authState = AuthState.AUTHENTICATING;
        this.statusText.setText("⏳ Restoring session...");
        this.statusText.setColor("#ffff00");
        this.sender.authToken(savedToken);

        // If auth fails, show form after a brief timeout
        this.time.delayedCall(2000, () => {
          if (this.authState === AuthState.AUTHENTICATING) {
            this.showForm();
          }
        });
      } else {
        this.showForm();
      }
    } catch {
      this.statusText.setText("❌ Cannot connect to server");
      this.statusText.setColor("#ff4444");
      // Retry button
      this.createButton(this.cameras.main.width / 2, 300, "RETRY", 100, () => {
        this.scene.restart();
      });
    }
  }

  // ══════════════════════════════════════
  // Form Logic
  // ══════════════════════════════════════

  private showForm(): void {
    this.authState = AuthState.LOGIN_FORM;
    this.formContainer.setVisible(true);
    this.statusText.setText("Login or register to play");
    this.statusText.setColor("#88ff88");
  }

  private toggleForm(): void {
    if (this.authState === AuthState.LOGIN_FORM) {
      this.authState = AuthState.REGISTER_FORM;
      this.formTitle.setText("REGISTER");
      this.loginBtn.setVisible(false);
      this.registerBtn.setVisible(true);
      this.displayNameLabel.setVisible(true);
      this.displayNameText.setVisible(true);
      this.switchLabel.setText("Have an account? Login →");
      this.guestBtn.setY(490);
    } else {
      this.authState = AuthState.LOGIN_FORM;
      this.formTitle.setText("LOGIN");
      this.loginBtn.setVisible(true);
      this.registerBtn.setVisible(false);
      this.displayNameLabel.setVisible(false);
      this.displayNameText.setVisible(false);
      this.switchLabel.setText("No account? Register →");
      this.guestBtn.setY(450);
    }
  }

  private doLogin(): void {
    if (!this.usernameInput || !this.passwordInput) {
      this.statusText.setText("❌ Please fill in all fields");
      this.statusText.setColor("#ff4444");
      return;
    }
    this.authState = AuthState.AUTHENTICATING;
    this.statusText.setText("⏳ Logging in...");
    this.statusText.setColor("#ffff00");
    this.sender.login(this.usernameInput, this.passwordInput);
  }

  private doRegister(): void {
    if (!this.usernameInput || !this.passwordInput) {
      this.statusText.setText("❌ Please fill in all fields");
      this.statusText.setColor("#ff4444");
      return;
    }
    this.authState = AuthState.AUTHENTICATING;
    this.statusText.setText("⏳ Creating account...");
    this.statusText.setColor("#ffff00");
    this.sender.register(
      this.usernameInput,
      this.passwordInput,
      this.displayNameInput || this.usernameInput,
    );
  }

  private playAsGuest(): void {
    this.goToMenu();
  }

  private goToMenu(): void {
    this.scene.start("MenuScene", {
      socket: this.socket,
      sender: this.sender,
      receiver: this.receiver,
    });
  }

  // ══════════════════════════════════════
  // Keyboard Input Handling
  // ══════════════════════════════════════

  private activeField: "username" | "password" | "displayName" = "username";

  private handleKeyInput(event: KeyboardEvent): void {
    if (this.authState !== AuthState.LOGIN_FORM && this.authState !== AuthState.REGISTER_FORM) return;

    if (event.key === "Tab") {
      event.preventDefault();
      // Cycle focus
      if (this.activeField === "username") this.activeField = "password";
      else if (this.activeField === "password" && this.authState === AuthState.REGISTER_FORM) this.activeField = "displayName";
      else this.activeField = "username";
      this.updateFieldDisplay();
      return;
    }

    if (event.key === "Enter") {
      if (this.authState === AuthState.LOGIN_FORM) this.doLogin();
      else this.doRegister();
      return;
    }

    // Get reference to active input
    const key = event.key;
    if (key === "Backspace") {
      if (this.activeField === "username") this.usernameInput = this.usernameInput.slice(0, -1);
      else if (this.activeField === "password") this.passwordInput = this.passwordInput.slice(0, -1);
      else this.displayNameInput = this.displayNameInput.slice(0, -1);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey) {
      if (this.activeField === "username" && this.usernameInput.length < 20) {
        this.usernameInput += key;
      } else if (this.activeField === "password" && this.passwordInput.length < 50) {
        this.passwordInput += key;
      } else if (this.activeField === "displayName" && this.displayNameInput.length < 20) {
        this.displayNameInput += key;
      }
    }
    this.updateFieldDisplay();
  }

  private updateFieldDisplay(): void {
    const cursor = "▌";
    this.usernameText.setText(
      this.usernameInput + (this.activeField === "username" ? cursor : ""),
    );
    this.passwordText.setText(
      "•".repeat(this.passwordInput.length) + (this.activeField === "password" ? cursor : ""),
    );
    this.displayNameText.setText(
      this.displayNameInput + (this.activeField === "displayName" ? cursor : ""),
    );
  }

  // ══════════════════════════════════════
  // UI Helpers
  // ══════════════════════════════════════

  private createButton(x: number, y: number, label: string, width: number, onClick: () => void): Phaser.GameObjects.Container {
    const container = this.add.container(x, y).setDepth(2);

    const bg = this.add.graphics();
    bg.fillStyle(0x003300, 1);
    bg.fillRoundedRect(-width / 2, -16, width, 32, 4);
    bg.lineStyle(1, 0x00ff00, 0.6);
    bg.strokeRoundedRect(-width / 2, -16, width, 32, 4);

    const text = this.add
      .text(0, 0, label, {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#00ff00",
      })
      .setOrigin(0.5);

    container.add([bg, text]);
    container.setSize(width, 32);
    container.setInteractive({ useHandCursor: true });

    container.on("pointerover", () => {
      bg.clear();
      bg.fillStyle(0x004400, 1);
      bg.fillRoundedRect(-width / 2, -16, width, 32, 4);
      bg.lineStyle(2, 0x00ff00, 1);
      bg.strokeRoundedRect(-width / 2, -16, width, 32, 4);
    });

    container.on("pointerout", () => {
      bg.clear();
      bg.fillStyle(0x003300, 1);
      bg.fillRoundedRect(-width / 2, -16, width, 32, 4);
      bg.lineStyle(1, 0x00ff00, 0.6);
      bg.strokeRoundedRect(-width / 2, -16, width, 32, 4);
    });

    container.on("pointerdown", onClick);
    return container;
  }

  private getSavedToken(): string | null {
    try {
      return localStorage.getItem("polymer_auth_token");
    } catch {
      return null;
    }
  }
}
