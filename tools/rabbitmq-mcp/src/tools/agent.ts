// ═══════════════════════════════════════════════════════════════
// Polymer Wars — Agent Workflow Tools
// ═══════════════════════════════════════════════════════════════
// Maps to real .github/agents/ roles for the Polymer Wars game.
// Event bus powers async communication between all 10+ agents.
//
// Workflow:
//   SuperAgent ──governance──→ All
//   PM ──task.*──→ BackendDev, FrontendDev, GameDesigner, AssetCreator
//   BusinessAnalyst ──spec.*──→ PM, BackendDev, FrontendDev
//   GameDesigner ──design.*──→ BackendDev, FrontendDev, AssetCreator
//   BackendDev ──backend.*──→ FrontendDev, Tester
//   FrontendDev ──frontend.*──→ Tester, BackendDev
//   Tester ──test.*──→ BackendDev, FrontendDev, PM
//   DevOps ──devops.*──→ All
//   AssetCreator ──asset.*──→ FrontendDev, GameDesigner
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getChannel } from "../connection.js";

// ── Agent Roles (match .github/agents/) ─────────────────────
const AGENT_ROLES = [
    "super-agent",      // Supreme overseer, agent governance
    "autonomous",       // Master orchestrator loop
    "project-manager",  // Planning, coordination, quality gates
    "business-analyst", // Specs, user stories, acceptance criteria
    "game-designer",    // Balance, game mechanics, design docs
    "backend-dev",      // Bun server, game loop, systems
    "frontend-dev",     // Phaser 3 client, scenes, rendering
    "tester",           // Unit/integration/load testing
    "devops",           // Docker, CI/CD, Git, deployment
    "asset-creator",    // Pixel art, sprites, audio
] as const;

const DEFAULT_EXCHANGE = "polymer_wars";

// ── Routing map: agent → routing keys they listen to ────────
const ROUTING_MAP: Record<string, string[]> = {
    "super-agent":      ["#"],  // Overseer sees ALL events
    "autonomous":       ["phase.*", "gate.*", "escalation.*", "decision.*"],
    "project-manager":  ["task.completed", "task.blocked", "test.report", "phase.*",
                         "bug.critical", "spec.ready", "design.approved", "devops.deploy.*",
                         "backend.ready", "frontend.ready", "asset.delivered"],
    "business-analyst": ["task.spec-needed", "design.change", "feature.request",
                         "phase.started"],
    "game-designer":    ["task.balance-review", "test.balance-issue", "feature.request",
                         "asset.delivered", "bug.gameplay", "phase.started"],
    "backend-dev":      ["task.backend.*", "spec.backend-ready", "design.approved",
                         "bug.backend.*", "test.backend-fail", "frontend.api-request",
                         "phase.started"],
    "frontend-dev":     ["task.frontend.*", "spec.frontend-ready", "design.approved",
                         "backend.api-ready", "backend.protocol-change", "bug.frontend.*",
                         "test.frontend-fail", "asset.delivered", "phase.started"],
    "tester":           ["task.test.*", "backend.ready", "frontend.ready",
                         "bug.fixed", "phase.gate-check", "phase.started"],
    "devops":           ["task.devops.*", "phase.deploy", "test.all-pass",
                         "bug.infra.*", "phase.started"],
    "asset-creator":    ["task.asset.*", "design.asset-needed", "frontend.asset-request",
                         "phase.started"],
};

// ── Register tools ──────────────────────────────────────────
export function registerAgentTools(server: McpServer): void {

    // ── Setup Agent Infrastructure ──────────────────────────
    server.tool(
        "rabbitmq_setup_agent_infra",
        "One-click setup of the entire Polymer Wars Agent event bus. " +
        "Creates the 'polymer_wars' topic exchange, per-agent queues matching " +
        ".github/agents/ roles, and routing key bindings for the game dev workflow: " +
        "PM assigns tasks → Devs implement → Tester validates → DevOps deploys. " +
        "SuperAgent oversees everything via wildcard '#'.",
        {
            agents: z.array(z.enum(AGENT_ROLES))
                .default([...AGENT_ROLES])
                .describe("Agent roles to set up (default: all 10 agents)"),
            exchange: z.string().default(DEFAULT_EXCHANGE)
                .describe("Exchange name for agent communication"),
        },
        async ({ agents, exchange }) => {
            const ch = await getChannel();
            const log: string[] = [];

            // Main exchange
            await ch.assertExchange(exchange, "topic", { durable: true });
            log.push(`✅ Exchange "${exchange}" (topic, durable)`);

            // Dead letter exchange for failed messages
            await ch.assertExchange(`${exchange}.dlx`, "topic", { durable: true });
            await ch.assertQueue(`${exchange}.dead-letter`, { durable: true });
            await ch.bindQueue(`${exchange}.dead-letter`, `${exchange}.dlx`, "#");
            log.push(`✅ Dead letter exchange "${exchange}.dlx" + queue`);

            // Broadcast exchange for announcements (fanout)
            await ch.assertExchange(`${exchange}.broadcast`, "fanout", { durable: true });
            log.push(`✅ Broadcast exchange "${exchange}.broadcast" (fanout)`);

            for (const agent of agents) {
                const queueName = `agent.${agent}`;

                // Create durable queue with DLX
                await ch.assertQueue(queueName, {
                    durable: true,
                    arguments: {
                        "x-dead-letter-exchange": `${exchange}.dlx`,
                        "x-message-ttl": 86400000, // 24h TTL
                    },
                });
                log.push(`✅ Queue "${queueName}"`);

                // Bind topic routing keys
                const keys = ROUTING_MAP[agent] ?? [];
                for (const key of keys) {
                    await ch.bindQueue(queueName, exchange, key);
                    log.push(`  🔗 ${queueName} ← ${exchange}/${key}`);
                }

                // Bind to broadcast so announcements reach everyone
                await ch.bindQueue(queueName, `${exchange}.broadcast`, "");
                log.push(`  📢 ${queueName} ← ${exchange}.broadcast`);
            }

            return {
                content: [{
                    type: "text",
                    text: `🏗️ Polymer Wars Agent Infrastructure Setup Complete:\n\n${log.join("\n")}`,
                }],
            };
        },
    );

    // ── Agent Send Event ────────────────────────────────────
    server.tool(
        "rabbitmq_agent_send",
        "Send an event as a Polymer Wars Agent. The message is wrapped with " +
        "standard metadata (from, event_type, priority, timestamp) and published " +
        "to the polymer_wars exchange.\n\n" +
        "Common routing keys:\n" +
        "  task.backend.*, task.frontend.*, task.test.*, task.asset.*\n" +
        "  spec.ready, spec.backend-ready, spec.frontend-ready\n" +
        "  design.change, design.approved, design.asset-needed\n" +
        "  backend.ready, backend.api-ready, backend.protocol-change\n" +
        "  frontend.ready, frontend.api-request, frontend.asset-request\n" +
        "  test.report, test.all-pass, test.backend-fail, test.frontend-fail\n" +
        "  bug.backend.*, bug.frontend.*, bug.gameplay, bug.critical, bug.fixed\n" +
        "  phase.started, phase.gate-check, phase.deploy, phase.completed\n" +
        "  gate.pass, gate.fail\n" +
        "  escalation.*, decision.*",
        {
            from: z.enum(AGENT_ROLES).describe("Sending agent role"),
            eventType: z.string().describe(
                "Event routing key — determines which agents receive the message",
            ),
            payload: z.string().describe("Event payload (JSON string or text)"),
            priority: z.enum(["low", "normal", "high", "critical"]).default("normal")
                .describe("Message priority — critical triggers immediate attention"),
            exchange: z.string().default(DEFAULT_EXCHANGE)
                .describe("Exchange name"),
        },
        async ({ from, eventType, payload, priority, exchange }) => {
            const ch = await getChannel();

            const envelope = JSON.stringify({
                from,
                event_type: eventType,
                priority,
                timestamp: new Date().toISOString(),
                payload: tryParseJSON(payload),
            });

            ch.publish(exchange, eventType, Buffer.from(envelope), {
                persistent: true,
                contentType: "application/json",
                headers: {
                    "x-agent-from": from,
                    "x-event-type": eventType,
                    "x-priority": priority,
                },
                timestamp: Math.floor(Date.now() / 1000),
            });

            return {
                content: [{
                    type: "text",
                    text: `📤 [${from}] → ${eventType} (priority=${priority})\nPayload: ${payload.substring(0, 300)}${payload.length > 300 ? "..." : ""}`,
                }],
            };
        },
    );

    // ── Agent Read Events ───────────────────────────────────
    server.tool(
        "rabbitmq_agent_receive",
        "Read pending events for a Polymer Wars Agent from their queue. " +
        "MUST be called at the start of each work session to check for " +
        "tasks, bug reports, spec deliveries, and coordination messages.",
        {
            agent: z.enum(AGENT_ROLES).describe("Agent role to read messages for"),
            count: z.number().min(1).max(50).default(10)
                .describe("Max messages to read"),
            acknowledge: z.boolean().default(true)
                .describe("Remove messages from queue after reading"),
        },
        async ({ agent, count, acknowledge }) => {
            const ch = await getChannel();
            const queueName = `agent.${agent}`;
            const events: Array<{ from: string; event_type: string; priority: string; timestamp: string; payload: unknown }> = [];
            const pendingMsgs: Array<import("amqplib").GetMessage> = [];

            for (let i = 0; i < count; i++) {
                const msg = await ch.get(queueName, { noAck: false });
                if (msg === false) break;

                pendingMsgs.push(msg);

                try {
                    const parsed = JSON.parse(msg.content.toString("utf-8"));
                    events.push(parsed);
                } catch {
                    events.push({
                        from: "unknown",
                        event_type: msg.fields.routingKey,
                        priority: "normal",
                        timestamp: new Date((msg.properties.timestamp ?? 0) * 1000).toISOString(),
                        payload: msg.content.toString("utf-8"),
                    });
                }
            }

            // Ack or nack all collected messages at the end
            for (const msg of pendingMsgs) {
                if (acknowledge) {
                    ch.ack(msg);
                } else {
                    ch.nack(msg, false, true);
                }
            }

            if (events.length === 0) {
                return {
                    content: [{
                        type: "text",
                        text: `📭 [${agent}] No pending events.`,
                    }],
                };
            }

            const formatted = events.map((e, idx) => {
                const payloadStr = typeof e.payload === "string"
                    ? e.payload
                    : JSON.stringify(e.payload, null, 2);
                return `── Event ${idx + 1} ──\nFrom: ${e.from}\nType: ${e.event_type}\nPriority: ${e.priority}\nTime: ${e.timestamp}\nPayload:\n${payloadStr}`;
            });

            return {
                content: [{
                    type: "text",
                    text: `📬 [${agent}] ${events.length} event(s):\n\n${formatted.join("\n\n")}`,
                }],
            };
        },
    );

    // ── Agent Workflow Status ────────────────────────────────
    server.tool(
        "rabbitmq_agent_workflow_status",
        "Show the current Polymer Wars agent pipeline status. " +
        "Checks message counts in each agent queue to visualize workload and backlogs.",
        {
            exchange: z.string().default(DEFAULT_EXCHANGE).describe("Exchange name"),
        },
        async (_args) => {
            const ch = await getChannel();
            const statuses: Array<{ agent: string; messages: number; consumers: number }> = [];

            for (const role of AGENT_ROLES) {
                try {
                    const info = await ch.checkQueue(`agent.${role}`);
                    statuses.push({
                        agent: role,
                        messages: info.messageCount,
                        consumers: info.consumerCount,
                    });
                } catch {
                    statuses.push({ agent: role, messages: -1, consumers: 0 });
                }
            }

            const pipeline = [
                "🔄 Polymer Wars — Agent Pipeline Status",
                "═══════════════════════════════════════════",
                "",
                "  SuperAgent ──governance──→ All Agents",
                "  PM ──tasks──→ Backend/Frontend/Tester/Asset/DevOps",
                "  BA ──specs──→ PM + Devs",
                "  Designer ──design──→ Devs + Asset",
                "  Devs ──ready──→ Tester",
                "  Tester ──report──→ PM + Devs",
                "  DevOps ──deploy──→ All",
                "",
            ];

            for (const s of statuses) {
                const icon = s.messages === -1
                    ? "❌"
                    : s.messages > 0 ? "📬" : "✅";
                const status = s.messages === -1
                    ? "not setup"
                    : `${s.messages} pending, ${s.consumers} consumer(s)`;
                pipeline.push(`  ${icon} [${s.agent.padEnd(17)}] ${status}`);
            }

            return {
                content: [{ type: "text", text: pipeline.join("\n") }],
            };
        },
    );
}

// ── Helpers ─────────────────────────────────────────────────
function tryParseJSON(str: string): unknown {
    try {
        return JSON.parse(str);
    } catch {
        return str;
    }
}
