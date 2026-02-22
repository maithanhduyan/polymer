// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Menu Scene (polished lobby)
// ═══════════════════════════════════════════════════════════════

import Phaser from "phaser";
import { GameMode, FACTIONS, type FactionId } from "@polymer/shared";
import { Socket } from "../networking/Socket.js";
import { CommandSender } from "../networking/CommandSender.js";
import { StateReceiver } from "../networking/StateReceiver.js";
import { sfx } from "../audio/SFXManager.js";
import { i18n, t } from "../i18n/index.js";

const enum LobbyState {
  DISCONNECTED,
  CONNECTING,
  CONNECTED,
  IN_ROOM,
  STARTING,
}

export class MenuScene extends Phaser.Scene {
  private socket!: Socket;
  private sender!: CommandSender;
  private receiver!: StateReceiver;

  // @ts-ignore used for state tracking
  private lobbyState = LobbyState.DISCONNECTED;
  private playerName = `Player_${Math.floor(Math.random() * 9999)}`;
  private roomId = "";
  private isHost = false;
  private isReady = false;
  private selectedGameMode = GameMode.FFA;

  // Game mode labels — now i18n-aware
  private getModeLabel(mode: string): string {
    const map: Record<string, () => string> = {
      [GameMode.FFA]: () => t("mode_ffa"),
      [GameMode.TEAM_4V4]: () => t("mode_4v4"),
      [GameMode.TEAM_2V2V2V2]: () => t("mode_2v2v2v2"),
      [GameMode.KING_OF_THE_HILL]: () => t("mode_koth"),
    };
    return map[mode]?.() ?? mode;
  }
  private static readonly MODE_ORDER = [
    GameMode.FFA,
    GameMode.TEAM_4V4,
    GameMode.TEAM_2V2V2V2,
    GameMode.KING_OF_THE_HILL,
  ];

  // UI elements
  private statusText!: Phaser.GameObjects.Text;
  private roomIdText!: Phaser.GameObjects.Text;
  private playerListContainer!: Phaser.GameObjects.Container;
  private nameLabel!: Phaser.GameObjects.Text;

  // Button references so we can show/hide
  private createBtn!: Phaser.GameObjects.Container;
  private joinBtn!: Phaser.GameObjects.Container;
  private spectateBtn!: Phaser.GameObjects.Container;
  private readyBtn!: Phaser.GameObjects.Container;
  private startBtn!: Phaser.GameObjects.Container;
  private leaveBtn!: Phaser.GameObjects.Container;
  private changeNameBtn!: Phaser.GameObjects.Container;
  private gameModeBtn!: Phaser.GameObjects.Container;
  private gameModeLabel!: Phaser.GameObjects.Text;

  // i18n-aware text references
  private titleText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;
  private langBtn!: Phaser.GameObjects.Container;
  private i18nHandler!: () => void;

  // Animated background particles
  private particles: { x: number; y: number; vx: number; vy: number; size: number; alpha: number }[] = [];
  private particleGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: "MenuScene" });
  }

  create(data?: { socket?: Socket; sender?: CommandSender; receiver?: StateReceiver }): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    const cx = w / 2;

    // Reset state
    this.lobbyState = LobbyState.DISCONNECTED;
    this.isReady = false;
    this.isHost = false;
    this.roomId = "";

    // If auth username is available, use it
    if (data?.receiver?.currentAccount) {
      this.playerName = data.receiver.currentAccount.displayName || data.receiver.currentAccount.username;
    }

    // ── Animated background particles ──
    this.particleGraphics = this.add.graphics().setDepth(0);
    this.particles = [];
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: 1 + Math.random() * 2,
        alpha: 0.1 + Math.random() * 0.3,
      });
    }

    // ── Title ──
    this.titleText = this.add
      .text(cx, 55, t("game_title"), {
        fontSize: "52px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(1);

    this.subtitleText = this.add
      .text(cx, 110, t("game_subtitle"), {
        fontSize: "16px",
        fontFamily: "monospace",
        color: "#337733",
      })
      .setOrigin(0.5)
      .setDepth(1);

    // Decorative line
    const line = this.add.graphics().setDepth(1);
    line.lineStyle(1, 0x00ff00, 0.3);
    line.lineBetween(cx - 200, 135, cx + 200, 135);

    // ── Player name display ──
    this.nameLabel = this.add
      .text(cx, 155, `${t("name_label")} ${this.playerName}`, {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#88ff88",
      })
      .setOrigin(0.5)
      .setDepth(1);

    // Change name button
    this.changeNameBtn = this.createMenuButton(cx + 120, 155, t("rename"), 80, () => {
      const name = prompt(t("enter_name_prompt"), this.playerName);
      if (name && name.trim().length > 0) {
        this.playerName = name.trim().substring(0, 20);
        this.nameLabel.setText(`${t("name_label")} ${this.playerName}`);
      }
    });

    // ── Status ──
    this.statusText = this.add
      .text(cx, 190, t("connecting"), {
        fontSize: "13px",
        fontFamily: "monospace",
        color: "#ffff00",
      })
      .setOrigin(0.5)
      .setDepth(1);

    // ── Room ID display (hidden initially) ──
    this.roomIdText = this.add
      .text(cx, 220, "", {
        fontSize: "20px",
        fontFamily: "monospace",
        color: "#44ff44",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(1)
      .setVisible(false);

    // ── Main buttons ──
    this.createBtn = this.createMenuButton(cx - 85, 240, t("create_game"), 150, () => this.createGame());
    this.joinBtn = this.createMenuButton(cx + 85, 240, t("join_game"), 150, () => this.joinGame());

    // ── Game mode selector (shown before create) ──
    this.gameModeLabel = this.add
      .text(cx, 280, `${t("mode_label")} ${this.getModeLabel(this.selectedGameMode)}`, {
        fontSize: "12px",
        fontFamily: "monospace",
        color: "#aaffaa",
      })
      .setOrigin(0.5)
      .setDepth(1);

    this.gameModeBtn = this.createMenuButton(cx, 304, t("change_mode"), 170, () => this.cycleGameMode());

    // ── Spectate button ──
    this.spectateBtn = this.createMenuButton(cx, 340, t("spectate"), 150, () => this.spectateGame());

    // ── In-room buttons (hidden initially) ──
    this.readyBtn = this.createMenuButton(cx - 90, 280, t("ready"), 120, () => this.toggleReady());
    this.readyBtn.setVisible(false);

    this.startBtn = this.createMenuButton(cx + 90, 280, t("start"), 120, () => this.startGame());
    this.startBtn.setVisible(false);

    this.leaveBtn = this.createMenuButton(cx, 320, t("leave_room"), 140, () => this.leaveRoom());
    this.leaveBtn.setVisible(false);

    // ── Language toggle (top-right) ──
    this.langBtn = this.createMenuButton(w - 60, 30, t("language_btn"), 80, () => {
      i18n.toggle();
    });

    // ── Player list ──
    this.playerListContainer = this.add.container(cx - 140, 360).setDepth(1);

    // ── i18n live refresh ──
    this.i18nHandler = () => this.refreshI18n();
    i18n.on("change", this.i18nHandler);
    this.events.on("shutdown", () => i18n.off("change", this.i18nHandler));

    // Connect to server (use existing socket from LoginScene if passed)
    this.connectToServer(data);
  }

  update(): void {
    // Animate background particles
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.particleGraphics.clear();
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;
      this.particleGraphics.fillStyle(0x00ff00, p.alpha);
      this.particleGraphics.fillCircle(p.x, p.y, p.size);
    }
  }

  // ══════════════════════════════════════════════════════════
  // Networking
  // ══════════════════════════════════════════════════════════

  private async connectToServer(data?: { socket?: Socket; sender?: CommandSender; receiver?: StateReceiver }): Promise<void> {
    this.lobbyState = LobbyState.CONNECTING;
    this.statusText.setText(t("connecting_server"));
    this.statusText.setColor("#ffff00");

    // Reuse existing socket from LoginScene if available
    if (data?.socket && data?.sender && data?.receiver) {
      this.socket = data.socket;
      this.sender = data.sender;
      this.receiver = data.receiver;
    } else {
      this.socket = new Socket();
      this.sender = new CommandSender(this.socket);
      this.receiver = new StateReceiver(this.socket);
    }

    this.receiver.onGameStart = (state) => {
      this.lobbyState = LobbyState.STARTING;

      // Stop FactionSelectScene if it's still open
      if (this.scene.isActive("FactionSelectScene") || this.scene.isPaused("FactionSelectScene")) {
        this.scene.stop("FactionSelectScene");
      }

      // Ensure MenuScene is active (may have been paused by FactionSelectScene)
      if (!this.scene.isActive("MenuScene")) {
        this.scene.resume("MenuScene");
      }

      this.statusText.setText(t("game_starting"));
      sfx.resume();
      sfx.gameStart();

      // Brief delay for dramatic effect
      this.time.delayedCall(300, () => {
        this.scene.start("GameScene", {
          socket: this.socket,
          sender: this.sender,
          receiver: this.receiver,
          initialState: state,
        });
      });
    };

    this.receiver.onRoomUpdate = (players) => {
      this.updatePlayerList(players);
    };

    this.receiver.onError = (msg) => {
      this.statusText.setText(`❌ ${msg}`);
      this.statusText.setColor("#ff4444");
    };

    // Room joined callback
    this.socket.onMessage((msg) => {
      if (msg.type === "room_created") {
        const m = msg as { type: string; roomId: string };
        this.roomId = m.roomId;
        this.isHost = true;
        this.enterRoomUI();
      } else if (msg.type === "room_joined") {
        const m = msg as { type: string; roomId: string; playerId: number };
        if (!this.roomId) {
          // Only for JOIN_ROOM flow (not CREATE_ROOM which already set roomId)
          this.roomId = m.roomId;
          this.isHost = false;
          this.enterRoomUI();
        }
      } else if (msg.type === "room_left") {
        this.exitRoomUI();
      }
    });

    try {
      // If socket already connected from LoginScene, skip connect
      if (this.socket.isConnected) {
        this.lobbyState = LobbyState.CONNECTED;
        this.statusText.setText(t("connected_create_join"));
        this.statusText.setColor("#44ff44");
      } else {
        await this.socket.connect();
        this.lobbyState = LobbyState.CONNECTED;
        this.statusText.setText(t("connected_create_join"));
        this.statusText.setColor("#44ff44");
      }

      // Pulse the status briefly
      this.tweens.add({
        targets: this.statusText,
        alpha: { from: 1, to: 0.5 },
        yoyo: true,
        duration: 500,
        repeat: 1,
      });
    } catch {
      this.lobbyState = LobbyState.DISCONNECTED;
      this.statusText.setText(t("failed_connect"));
      this.statusText.setColor("#ff4444");
    }
  }

  // ══════════════════════════════════════════════════════════
  // Lobby actions
  // ══════════════════════════════════════════════════════════

  private createGame(): void {
    if (!this.socket.isConnected) return;
    this.sender.createRoom(this.playerName, this.selectedGameMode);
    this.statusText.setText(t("creating_room"));
    this.statusText.setColor("#ffff00");
  }

  private joinGame(): void {
    if (!this.socket.isConnected) return;
    const roomId = prompt(t("enter_room_id"));
    if (!roomId || roomId.trim().length === 0) return;
    this.sender.joinRoom(roomId.trim().toUpperCase(), this.playerName);
    this.statusText.setText(`${t("joining_room")} ${roomId.toUpperCase()}...`);
    this.statusText.setColor("#ffff00");
  }

  private spectateGame(): void {
    if (!this.socket.isConnected) return;
    const roomId = prompt(t("enter_room_spectate"));
    if (!roomId || roomId.trim().length === 0) return;
    this.sender.spectate(roomId.trim().toUpperCase(), this.playerName);
    this.statusText.setText(`${t("spectating_room")} ${roomId.toUpperCase()}...`);
    this.statusText.setColor("#ffff00");
  }

  private cycleGameMode(): void {
    const modes = MenuScene.MODE_ORDER;
    const idx = modes.indexOf(this.selectedGameMode);
    this.selectedGameMode = modes[(idx + 1) % modes.length];
    this.gameModeLabel.setText(`${t("mode_label")} ${this.getModeLabel(this.selectedGameMode)}`);
  }

  private toggleReady(): void {
    this.isReady = !this.isReady;
    this.sender.setReady(this.isReady);
    this.updateReadyButton();
  }

  private startGame(): void {
    if (!this.isHost) return;
    this.sender.startGame();
    this.statusText.setText(t("game_starting"));
    this.statusText.setColor("#ffff00");
  }

  private leaveRoom(): void {
    this.sender.leaveRoom();
    this.exitRoomUI();
  }

  // ══════════════════════════════════════════════════════════
  // UI state transitions
  // ══════════════════════════════════════════════════════════

  private enterRoomUI(): void {
    this.lobbyState = LobbyState.IN_ROOM;

    // Show room code prominently
    this.roomIdText.setText(`${t("room_label")} ${this.roomId}`).setVisible(true);
    this.statusText.setText(this.isHost ? t("host_start_msg") : t("wait_host_msg"));
    this.statusText.setColor("#44ff44");

    // Toggle button visibility
    this.createBtn.setVisible(false);
    this.joinBtn.setVisible(false);
    this.spectateBtn.setVisible(false);
    this.gameModeBtn.setVisible(false);
    this.gameModeLabel.setVisible(false);
    this.readyBtn.setVisible(true);
    this.startBtn.setVisible(this.isHost);
    this.leaveBtn.setVisible(true);
    this.changeNameBtn.setVisible(false);

    this.updateReadyButton();

    // Launch FactionSelectScene as overlay for faction picking
    this.scene.pause("MenuScene");
    this.scene.launch("FactionSelectScene", {
      socket: this.socket,
      sender: this.sender,
      receiver: this.receiver,
    });
  }

  private exitRoomUI(): void {
    this.lobbyState = LobbyState.CONNECTED;
    this.roomId = "";
    this.isHost = false;
    this.isReady = false;

    // Stop FactionSelectScene if still open
    if (this.scene.isActive("FactionSelectScene")) {
      this.scene.stop("FactionSelectScene");
    }

    this.roomIdText.setVisible(false);
    this.statusText.setText(t("connected_create_join"));
    this.statusText.setColor("#44ff44");

    this.createBtn.setVisible(true);
    this.joinBtn.setVisible(true);
    this.spectateBtn.setVisible(true);
    this.gameModeBtn.setVisible(true);
    this.gameModeLabel.setVisible(true);
    this.readyBtn.setVisible(false);
    this.startBtn.setVisible(false);
    this.leaveBtn.setVisible(false);
    this.changeNameBtn.setVisible(true);

    // Clear player list
    this.playerListContainer.removeAll(true);
  }

  private updateReadyButton(): void {
    const label = this.readyBtn.getAt(1) as Phaser.GameObjects.Text;
    if (this.isReady) {
      label.setText(t("ready")).setColor("#00ff00");
    } else {
      label.setText(t("not_ready")).setColor("#ffff00");
    }
  }

  private updatePlayerList(players: { id: number; name: string; ready: boolean; teamId?: number; factionId?: FactionId }[]): void {
    this.playerListContainer.removeAll(true);

    // Header
    const header = this.add
      .text(140, 0, `${t("players_header")} (${players.length}/8)`, {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#00ff00",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.playerListContainer.add(header);

    // Separator
    const sep = this.add.graphics();
    sep.lineStyle(1, 0x00ff00, 0.3);
    sep.lineBetween(0, 22, 280, 22);
    this.playerListContainer.add(sep);

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const y = 30 + i * 30;

      // Player row background
      const rowBg = this.add.graphics();
      rowBg.fillStyle(i % 2 === 0 ? 0x111111 : 0x0a0a0a, 0.6);
      rowBg.fillRect(0, y, 280, 28);
      this.playerListContainer.add(rowBg);

      // Ready indicator
      const readyIcon = this.add
        .text(8, y + 5, p.ready ? "✓" : "○", {
          fontSize: "14px",
          fontFamily: "monospace",
          color: p.ready ? "#00ff00" : "#555555",
        });
      this.playerListContainer.add(readyIcon);

      // Player name
      const isMe = this.receiver && p.id === this.receiver.playerId;
      const nameText = this.add
        .text(30, y + 5, `${p.name}${isMe ? ` ${t("you")}` : ""}`, {
          fontSize: "13px",
          fontFamily: "monospace",
          color: isMe ? "#88ff88" : "#aaaaaa",
        });
      this.playerListContainer.add(nameText);

      // Faction badge
      if (p.factionId) {
        const faction = FACTIONS[p.factionId];
        if (faction) {
          const factionBadge = this.add
            .text(200, y + 5, faction.name.replace(/^The\s+/, ""), {
              fontSize: "9px",
              fontFamily: "monospace",
              color: faction.colors.glowColor,
            });
          this.playerListContainer.add(factionBadge);
        }
      }

      // Host badge
      if (i === 0) {
        const hostBadge = this.add
          .text(260, y + 5, t("host_badge"), {
            fontSize: "10px",
            fontFamily: "monospace",
            color: "#ffff00",
            backgroundColor: "#333300",
            padding: { x: 4, y: 2 },
          });
        this.playerListContainer.add(hostBadge);
      }
    }
  }

  // ══════════════════════════════════════════════════════════
  // Button factory
  // ══════════════════════════════════════════════════════════

  private createMenuButton(
    x: number,
    y: number,
    label: string,
    width: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y).setDepth(1);
    const h = 34;

    // Background
    const bg = this.add.graphics();
    bg.fillStyle(0x1a2a1a, 0.95);
    bg.fillRect(-width / 2, -h / 2, width, h);
    bg.lineStyle(1, 0x44ff44, 0.6);
    bg.strokeRect(-width / 2, -h / 2, width, h);
    container.add(bg);

    // Label
    const text = this.add
      .text(0, 0, label, {
        fontSize: "14px",
        fontFamily: "monospace",
        color: "#00ff00",
      })
      .setOrigin(0.5);
    container.add(text);

    // Hit zone
    const hitZone = this.add
      .rectangle(0, 0, width, h, 0x000000, 0)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    container.add(hitZone);

    hitZone.on("pointerover", () => {
      bg.clear();
      bg.fillStyle(0x2a3a2a, 0.95);
      bg.fillRect(-width / 2, -h / 2, width, h);
      bg.lineStyle(2, 0x88ff88, 0.9);
      bg.strokeRect(-width / 2, -h / 2, width, h);
      text.setColor("#88ff88");
    });

    hitZone.on("pointerout", () => {
      bg.clear();
      bg.fillStyle(0x1a2a1a, 0.95);
      bg.fillRect(-width / 2, -h / 2, width, h);
      bg.lineStyle(1, 0x44ff44, 0.6);
      bg.strokeRect(-width / 2, -h / 2, width, h);
      text.setColor("#00ff00");
    });

    hitZone.on("pointerdown", onClick);

    return container;
  }

  /** Refresh all visible text when language changes */
  private refreshI18n(): void {
    this.titleText.setText(t("game_title"));
    this.subtitleText.setText(t("game_subtitle"));
    this.nameLabel.setText(`${t("name_label")} ${this.playerName}`);
    this.gameModeLabel.setText(`${t("mode_label")} ${this.getModeLabel(this.selectedGameMode)}`);

    // Update button labels (index 1 is the text child)
    (this.createBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("create_game"));
    (this.joinBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("join_game"));
    (this.spectateBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("spectate"));
    (this.gameModeBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("change_mode"));
    (this.startBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("start"));
    (this.leaveBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("leave_room"));
    (this.changeNameBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("rename"));
    (this.langBtn.getAt(1) as Phaser.GameObjects.Text).setText(t("language_btn"));

    this.updateReadyButton();

    // Update status text based on lobby state
    if (this.lobbyState === LobbyState.CONNECTED) {
      this.statusText.setText(t("connected_create_join"));
    } else if (this.lobbyState === LobbyState.IN_ROOM) {
      this.statusText.setText(this.isHost ? t("host_start_msg") : t("wait_host_msg"));
      this.roomIdText.setText(`${t("room_label")} ${this.roomId}`);
    }
  }
}
