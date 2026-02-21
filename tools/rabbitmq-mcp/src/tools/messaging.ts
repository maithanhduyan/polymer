// ═══════════════════════════════════════════════════════════════
// Publish & Consume Tools — Core messaging for Agent event bus
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getChannel } from "../connection.js";

// ── Register tools ──────────────────────────────────────────
export function registerMessageTools(server: McpServer): void {

    // ── Publish Message ─────────────────────────────────────
    server.tool(
        "rabbitmq_publish",
        "Publish a message to a RabbitMQ exchange with a routing key. " +
        "This is how Agents communicate: e.g. Dev Agent publishes to 'qa.review' " +
        "after completing a feature implementation.",
        {
            exchange: z.string().describe(
                "Exchange name (e.g. 'ai_company'). Use '' for default exchange.",
            ),
            routingKey: z.string().describe(
                "Routing key (e.g. 'feature.request', 'qa.review', 'bug.report', 'release.ready')",
            ),
            message: z.string().describe(
                "Message body — JSON string or plain text content",
            ),
            headers: z.record(z.string()).optional().describe(
                "Optional message headers (e.g. {\"from\": \"dev-agent\", \"priority\": \"high\"})",
            ),
            persistent: z.boolean().default(true).describe(
                "Make message persistent (survives broker restart)",
            ),
            contentType: z.enum(["application/json", "text/plain"])
                .default("application/json")
                .describe("Message content type"),
            correlationId: z.string().optional().describe(
                "Correlation ID for request-reply pattern",
            ),
            replyTo: z.string().optional().describe(
                "Reply queue name for request-reply pattern",
            ),
            expiration: z.string().optional().describe(
                "Per-message TTL in milliseconds (e.g. '60000' for 1 min)",
            ),
        },
        async ({ exchange, routingKey, message, headers, persistent, contentType, correlationId, replyTo, expiration }) => {
            const ch = await getChannel();
            const buffer = Buffer.from(message);

            const published = ch.publish(exchange, routingKey, buffer, {
                persistent,
                contentType,
                headers: headers ?? undefined,
                correlationId: correlationId ?? undefined,
                replyTo: replyTo ?? undefined,
                expiration: expiration ?? undefined,
                timestamp: Math.floor(Date.now() / 1000),
            });

            if (!published) {
                return {
                    content: [{
                        type: "text",
                        text: `⚠️ Message queued (channel backpressure). exchange="${exchange}" key="${routingKey}"`,
                    }],
                };
            }

            return {
                content: [{
                    type: "text",
                    text: `📤 Published to exchange="${exchange}" key="${routingKey}" (${buffer.length} bytes, persistent=${persistent})`,
                }],
            };
        },
    );

    // ── Publish to Queue (direct) ───────────────────────────
    server.tool(
        "rabbitmq_send_to_queue",
        "Send a message directly to a named queue (using default exchange). " +
        "Simpler than publish when you know the exact target queue.",
        {
            queue: z.string().describe("Target queue name"),
            message: z.string().describe("Message body"),
            persistent: z.boolean().default(true).describe("Persist message"),
            headers: z.record(z.string()).optional().describe("Optional message headers"),
        },
        async ({ queue, message, persistent, headers }) => {
            const ch = await getChannel();
            const buffer = Buffer.from(message);

            const sent = ch.sendToQueue(queue, buffer, {
                persistent,
                contentType: "application/json",
                headers: headers ?? undefined,
                timestamp: Math.floor(Date.now() / 1000),
            });

            return {
                content: [{
                    type: "text",
                    text: sent
                        ? `📤 Sent to queue="${queue}" (${buffer.length} bytes)`
                        : `⚠️ Message queued (backpressure) for queue="${queue}"`,
                }],
            };
        },
    );

    // ── Consume Messages (get N messages) ───────────────────
    server.tool(
        "rabbitmq_consume",
        "Consume (read) messages from a queue. Returns up to N messages. " +
        "Messages are acknowledged after reading. Use this to check what " +
        "messages an Agent has received.",
        {
            queue: z.string().describe("Queue name to consume from"),
            count: z.number().min(1).max(100).default(10).describe(
                "Maximum number of messages to read (1-100)",
            ),
            autoAck: z.boolean().default(true).describe(
                "Auto-acknowledge messages (remove from queue after reading)",
            ),
        },
        async ({ queue, count, autoAck }) => {
            const ch = await getChannel();
            const messages: Array<{ body: string; routingKey: string; headers: unknown; timestamp?: number }> = [];

            for (let i = 0; i < count; i++) {
                const msg = await ch.get(queue, { noAck: autoAck });
                if (msg === false) break; // no more messages

                messages.push({
                    body: msg.content.toString("utf-8"),
                    routingKey: msg.fields.routingKey,
                    headers: msg.properties.headers ?? {},
                    timestamp: msg.properties.timestamp,
                });

                // If not auto-ack, ack manually after reading
                if (!autoAck) {
                    ch.ack(msg);
                }
            }

            if (messages.length === 0) {
                return {
                    content: [{
                        type: "text",
                        text: `📭 Queue "${queue}" is empty — no messages to consume.`,
                    }],
                };
            }

            const formatted = messages.map((m, idx) => {
                const ts = m.timestamp ? new Date(m.timestamp * 1000).toISOString() : "N/A";
                return `── Message ${idx + 1} ──\nRouting Key: ${m.routingKey}\nTimestamp: ${ts}\nHeaders: ${JSON.stringify(m.headers)}\nBody:\n${m.body}`;
            });

            return {
                content: [{
                    type: "text",
                    text: `📬 Consumed ${messages.length} message(s) from "${queue}":\n\n${formatted.join("\n\n")}`,
                }],
            };
        },
    );

    // ── Peek Messages (non-destructive) ─────────────────────
    server.tool(
        "rabbitmq_peek",
        "Peek at messages in a queue WITHOUT removing them. " +
        "Uses requeue to put messages back. Useful for inspecting queue state.",
        {
            queue: z.string().describe("Queue name to peek"),
            count: z.number().min(1).max(50).default(5).describe(
                "Number of messages to peek (1-50)",
            ),
        },
        async ({ queue, count }) => {
            const ch = await getChannel();
            const messages: Array<{ body: string; routingKey: string; exchange: string }> = [];
            const pendingMsgs: Array<import("amqplib").GetMessage> = [];

            for (let i = 0; i < count; i++) {
                const msg = await ch.get(queue, { noAck: false });
                if (msg === false) break;

                pendingMsgs.push(msg);
                messages.push({
                    body: msg.content.toString("utf-8"),
                    routingKey: msg.fields.routingKey,
                    exchange: msg.fields.exchange,
                });
            }

            // Requeue all messages at the end to avoid requeue loop
            for (const msg of pendingMsgs) {
                ch.nack(msg, false, true);
            }

            if (messages.length === 0) {
                return {
                    content: [{
                        type: "text",
                        text: `👀 Queue "${queue}" is empty.`,
                    }],
                };
            }

            const formatted = messages.map((m, idx) =>
                `── ${idx + 1} ── [${m.exchange}/${m.routingKey}]\n${m.body}`,
            );

            return {
                content: [{
                    type: "text",
                    text: `👀 Peeked ${messages.length} message(s) in "${queue}" (not consumed):\n\n${formatted.join("\n\n")}`,
                }],
            };
        },
    );
}
