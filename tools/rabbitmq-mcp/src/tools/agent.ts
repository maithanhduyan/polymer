// ═══════════════════════════════════════════════════════════════
// Agent Workflow Tools — High-level tools for Agent communication
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getChannel } from "../connection.js";

// ── Constants ───────────────────────────────────────────────
const DEFAULT_EXCHANGE = "ai_company";
const AGENT_ROLES = ["product", "architect", "dev", "qa", "devops", "pm"] as const;

// ── Register tools ──────────────────────────────────────────
export function registerAgentTools(server: McpServer): void {

    // ── Setup Agent Infrastructure ──────────────────────────
    server.tool(
        "rabbitmq_setup_agent_infra",
        "One-click setup of the entire Agent event bus infrastructure. " +
        "Creates the 'ai_company' topic exchange, per-agent queues, " +
        "and standard routing key bindings for the Agent workflow: " +
        "feature.* → architect → dev → qa → release.*",
        {
            agents: z.array(z.enum(AGENT_ROLES)).default(["product", "architect", "dev", "qa"])
                .describe("Agent roles to set up"),
            exchange: z.string().default(DEFAULT_EXCHANGE)
                .describe("Exchange name for agent communication"),
        },
        async ({ agents, exchange }) => {
            const ch = await getChannel();
            const log: string[] = [];

            // Create exchange
            await ch.assertExchange(exchange, "topic", { durable: true });
            log.push(`✅ Exchange "${exchange}" (topic, durable)`);

            // Routing map: which agent listens to which keys
            const routingMap: Record<string, string[]> = {
                product: ["release.*", "bug.report", "sprint.*"],
                architect: ["feature.request", "architecture.*"],
                dev: ["architecture.ready", "bug.assigned", "task.*"],
                qa: ["qa.review", "qa.*"],
                devops: ["release.ready", "deploy.*", "infra.*"],
                pm: ["#"], // PM listens to everything
            };

            // Dead letter exchange
            await ch.assertExchange(`${exchange}.dlx`, "topic", { durable: true });
            await ch.assertQueue(`${exchange}.dead-letter`, { durable: true });
            await ch.bindQueue(`${exchange}.dead-letter`, `${exchange}.dlx`, "#");
            log.push(`✅ Dead letter exchange "${exchange}.dlx" + queue`);

            for (const agent of agents) {
                const queueName = `agent.${agent}`;

                // Create queue with DLX
                await ch.assertQueue(queueName, {
                    durable: true,
                    arguments: {
                        "x-dead-letter-exchange": `${exchange}.dlx`,
                    },
                });
                log.push(`✅ Queue "${queueName}"`);

                // Bind routing keys
                const keys = routingMap[agent] ?? [];
                for (const key of keys) {
                    await ch.bindQueue(queueName, exchange, key);
                    log.push(`  🔗 ${queueName} ← ${exchange}/${key}`);
                }
            }

            return {
                content: [{
                    type: "text",
                    text: `🏗️ Agent Infrastructure Setup Complete:\n\n${log.join("\n")}`,
                }],
            };
        },
    );

    // ── Agent Send Event ────────────────────────────────────
    server.tool(
        "rabbitmq_agent_send",
        "Send an event as an Agent. Wraps the message with standard Agent metadata " +
        "(from, timestamp, event_type) and publishes to the ai_company exchange.",
        {
            from: z.enum(AGENT_ROLES).describe("Sending agent role"),
            eventType: z.string().describe(
                "Event routing key (e.g. 'feature.request', 'qa.review', 'bug.report', 'release.ready')",
            ),
            payload: z.string().describe("Event payload (JSON string or text)"),
            priority: z.enum(["low", "normal", "high", "critical"]).default("normal")
                .describe("Message priority level"),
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
                    text: `📤 [${from.toUpperCase()}] → ${eventType} (priority=${priority})\nPayload: ${payload.substring(0, 200)}${payload.length > 200 ? "..." : ""}`,
                }],
            };
        },
    );

    // ── Agent Read Events ───────────────────────────────────
    server.tool(
        "rabbitmq_agent_receive",
        "Read pending events for an Agent from their queue. " +
        "Returns deserialized Agent messages with metadata.",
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
                        text: `📭 [${agent.toUpperCase()}] No pending events.`,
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
                    text: `📬 [${agent.toUpperCase()}] ${events.length} event(s):\n\n${formatted.join("\n\n")}`,
                }],
            };
        },
    );

    // ── Agent Workflow: Full Pipeline ────────────────────────
    server.tool(
        "rabbitmq_agent_workflow_status",
        "Show the current status of the Agent workflow pipeline. " +
        "Checks message counts in each agent queue to visualize the flow: " +
        "Product → Architect → Dev → QA → Release.",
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
                "🔄 Agent Workflow Pipeline Status",
                "═══════════════════════════════════",
                "",
                "  Product ──→ Architect ──→ Dev ──→ QA ──→ Release",
                "",
            ];

            for (const s of statuses) {
                const status = s.messages === -1
                    ? "❌ not setup"
                    : `📬 ${s.messages} msg(s), ${s.consumers} consumer(s)`;
                pipeline.push(`  [${s.agent.toUpperCase().padEnd(9)}] ${status}`);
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
