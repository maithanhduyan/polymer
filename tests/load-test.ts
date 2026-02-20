// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Load Test (8 concurrent players stress test)
// ═══════════════════════════════════════════════════════════════
//
// Usage: bun run tests/load-test.ts [serverUrl] [numPlayers]
// Default: ws://localhost:3000/ws with 8 players
// ═══════════════════════════════════════════════════════════════

const SERVER_URL = process.argv[2] || "ws://localhost:3000/ws";
const NUM_PLAYERS = Number(process.argv[3]) || 8;
const TEST_DURATION_MS = 30_000; // 30 seconds
const COMMAND_INTERVAL_MS = 100; // send a command every 100ms per player

interface TestMetrics {
  playerName: string;
  connected: boolean;
  messagesReceived: number;
  messagesSent: number;
  errors: number;
  latencyMs: number[];
  connectTimeMs: number;
}

class SimulatedPlayer {
  private ws: WebSocket | null = null;
  private metrics: TestMetrics;
  private running = false;
  private connectedResolve?: () => void;
  private roomId = "";

  constructor(private name: string, private serverUrl: string) {
    this.metrics = {
      playerName: name,
      connected: false,
      messagesReceived: 0,
      messagesSent: 0,
      errors: 0,
      latencyMs: [],
      connectTimeMs: 0,
    };
  }

  async connect(): Promise<void> {
    const start = performance.now();
    return new Promise<void>((resolve, reject) => {
      this.connectedResolve = resolve;
      try {
        this.ws = new WebSocket(this.serverUrl);

        this.ws.onopen = () => {
          this.metrics.connectTimeMs = performance.now() - start;
          this.metrics.connected = true;
          console.log(`  [${this.name}] Connected in ${this.metrics.connectTimeMs.toFixed(0)}ms`);
          this.connectedResolve?.();
        };

        this.ws.onmessage = (event) => {
          this.metrics.messagesReceived++;
          try {
            const msg = JSON.parse(event.data as string);
            if (msg.type === "room_created" || msg.type === "room_joined") {
              this.roomId = msg.roomId || this.roomId;
            }
          } catch {
            // ignore parse errors
          }
        };

        this.ws.onerror = () => {
          this.metrics.errors++;
        };

        this.ws.onclose = () => {
          this.metrics.connected = false;
          this.running = false;
        };

        // Timeout
        setTimeout(() => {
          if (!this.metrics.connected) {
            reject(new Error(`${this.name}: Connection timeout`));
          }
        }, 5000);
      } catch (err) {
        reject(err);
      }
    });
  }

  send(msg: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      this.metrics.messagesSent++;
    }
  }

  createRoom(): void {
    this.send({ type: "create_room", playerName: this.name, gameMode: "ffa" });
  }

  joinRoom(roomId: string): void {
    this.send({ type: "join_room", roomId, playerName: this.name });
  }

  setReady(): void {
    this.send({ type: "set_ready", ready: true });
  }

  startGame(): void {
    this.send({ type: "start_game" });
  }

  /** Simulate random gameplay commands */
  simulateGameplay(): void {
    this.running = true;
    const commands = [
      () => this.send({ type: "move", unitIds: [1, 2], targetX: Math.random() * 200, targetY: Math.random() * 200 }),
      () => this.send({ type: "attack", unitIds: [1], targetId: Math.floor(Math.random() * 10) }),
      () => this.send({ type: "build", buildingType: "barracks", x: Math.random() * 200, y: Math.random() * 200 }),
      () => this.send({ type: "train", buildingId: 1, unitType: "grunt" }),
      () => this.send({ type: "chat", message: `${this.name} reporting!` }),
    ];

    const interval = setInterval(() => {
      if (!this.running) {
        clearInterval(interval);
        return;
      }
      const cmd = commands[Math.floor(Math.random() * commands.length)];
      const start = performance.now();
      cmd();
      this.metrics.latencyMs.push(performance.now() - start);
    }, COMMAND_INTERVAL_MS);
  }

  stop(): void {
    this.running = false;
    this.ws?.close();
  }

  getMetrics(): TestMetrics {
    return { ...this.metrics };
  }

  getRoomId(): string {
    return this.roomId;
  }
}

// ── Main Test Runner ──

async function runLoadTest(): Promise<void> {
  console.log("═══════════════════════════════════════════════════");
  console.log("  POLYMER WARS — Load Test");
  console.log(`  Server: ${SERVER_URL}`);
  console.log(`  Players: ${NUM_PLAYERS}`);
  console.log(`  Duration: ${TEST_DURATION_MS / 1000}s`);
  console.log("═══════════════════════════════════════════════════\n");

  const players: SimulatedPlayer[] = [];

  // Create players
  for (let i = 0; i < NUM_PLAYERS; i++) {
    players.push(new SimulatedPlayer(`LoadBot_${i + 1}`, SERVER_URL));
  }

  // Phase 1: Connect all players
  console.log("Phase 1: Connecting players...");
  const connectStart = performance.now();
  try {
    await Promise.all(players.map((p) => p.connect()));
  } catch (err) {
    console.error("Failed to connect all players:", err);
    for (const p of players) p.stop();
    process.exit(1);
  }
  const connectDuration = performance.now() - connectStart;
  console.log(`  All ${NUM_PLAYERS} players connected in ${connectDuration.toFixed(0)}ms\n`);

  // Phase 2: Create room and join
  console.log("Phase 2: Creating room and joining...");
  players[0].createRoom();
  await sleep(500);

  const roomId = players[0].getRoomId();
  if (!roomId) {
    console.error("Failed to create room");
    for (const p of players) p.stop();
    process.exit(1);
  }
  console.log(`  Room created: ${roomId}`);

  for (let i = 1; i < NUM_PLAYERS; i++) {
    players[i].joinRoom(roomId);
    await sleep(100);
  }
  await sleep(500);
  console.log(`  All players joined\n`);

  // Phase 3: Ready up and start
  console.log("Phase 3: Starting game...");
  for (const p of players) {
    p.setReady();
  }
  await sleep(300);
  players[0].startGame();
  await sleep(1000);
  console.log("  Game started\n");

  // Phase 4: Simulate gameplay
  console.log(`Phase 4: Simulating gameplay for ${TEST_DURATION_MS / 1000}s...`);
  for (const p of players) {
    p.simulateGameplay();
  }
  await sleep(TEST_DURATION_MS);

  // Phase 5: Collect results
  console.log("\nPhase 5: Collecting results...\n");
  for (const p of players) {
    p.stop();
  }
  await sleep(500);

  // ── Report ──
  console.log("═══════════════════════════════════════════════════");
  console.log("  RESULTS");
  console.log("═══════════════════════════════════════════════════\n");

  let totalSent = 0;
  let totalReceived = 0;
  let totalErrors = 0;
  const allLatencies: number[] = [];

  for (const p of players) {
    const m = p.getMetrics();
    totalSent += m.messagesSent;
    totalReceived += m.messagesReceived;
    totalErrors += m.errors;
    allLatencies.push(...m.latencyMs);
    console.log(`  ${m.playerName}: sent=${m.messagesSent}, recv=${m.messagesReceived}, errors=${m.errors}, connectMs=${m.connectTimeMs.toFixed(0)}`);
  }

  console.log("\n  ── Summary ──");
  console.log(`  Total messages sent:     ${totalSent}`);
  console.log(`  Total messages received:  ${totalReceived}`);
  console.log(`  Total errors:            ${totalErrors}`);
  console.log(`  Messages/sec (send):     ${(totalSent / (TEST_DURATION_MS / 1000)).toFixed(0)}`);
  console.log(`  Messages/sec (recv):     ${(totalReceived / (TEST_DURATION_MS / 1000)).toFixed(0)}`);

  if (allLatencies.length > 0) {
    const sorted = allLatencies.sort((a, b) => a - b);
    const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    const p50 = sorted[Math.floor(sorted.length * 0.5)];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const p99 = sorted[Math.floor(sorted.length * 0.99)];
    console.log(`  Avg send latency:        ${avg.toFixed(2)}ms`);
    console.log(`  P50 send latency:        ${p50.toFixed(2)}ms`);
    console.log(`  P95 send latency:        ${p95.toFixed(2)}ms`);
    console.log(`  P99 send latency:        ${p99.toFixed(2)}ms`);
  }

  const pass = totalErrors === 0 && totalReceived > 0;
  console.log(`\n  Result: ${pass ? "✅ PASS" : "❌ FAIL"}`);
  console.log("═══════════════════════════════════════════════════");

  process.exit(pass ? 0 : 1);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Run
runLoadTest().catch((err) => {
  console.error("Load test failed:", err);
  process.exit(1);
});
