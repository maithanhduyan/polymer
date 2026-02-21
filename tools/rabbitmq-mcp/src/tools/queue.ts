// ═══════════════════════════════════════════════════════════════
// Queue Tools — Create, delete, bind, purge queues
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getChannel, managementApiGet } from "../connection.js";

// ── Types ───────────────────────────────────────────────────
interface QueueInfo {
    name: string;
    durable: boolean;
    auto_delete: boolean;
    exclusive: boolean;
    messages: number;
    messages_ready: number;
    messages_unacknowledged: number;
    consumers: number;
    state: string;
    vhost: string;
    arguments: Record<string, unknown>;
}

interface BindingInfo {
    source: string;
    destination: string;
    destination_type: string;
    routing_key: string;
    arguments: Record<string, unknown>;
}

// ── Register tools ──────────────────────────────────────────
export function registerQueueTools(server: McpServer): void {

    // ── Create Queue ────────────────────────────────────────
    server.tool(
        "rabbitmq_create_queue",
        "Declare/create a RabbitMQ queue. Each Agent should have its own queue " +
        "bound to the ai_company exchange with appropriate routing keys.",
        {
            name: z.string().describe("Queue name (e.g. 'agent.dev', 'agent.qa')"),
            durable: z.boolean().default(true)
                .describe("Survive broker restart"),
            autoDelete: z.boolean().default(false)
                .describe("Delete when last consumer disconnects"),
            exclusive: z.boolean().default(false)
                .describe("Only accessible by declaring connection"),
            deadLetterExchange: z.string().optional()
                .describe("Dead letter exchange name"),
            messageTtl: z.number().optional()
                .describe("Message TTL in milliseconds"),
            maxLength: z.number().optional()
                .describe("Maximum number of messages in queue"),
        },
        async ({ name, durable, autoDelete, exclusive, deadLetterExchange, messageTtl, maxLength }) => {
            const ch = await getChannel();
            const args: Record<string, unknown> = {};

            if (deadLetterExchange) args["x-dead-letter-exchange"] = deadLetterExchange;
            if (messageTtl) args["x-message-ttl"] = messageTtl;
            if (maxLength) args["x-max-length"] = maxLength;

            const result = await ch.assertQueue(name, {
                durable,
                autoDelete,
                exclusive,
                arguments: Object.keys(args).length > 0 ? args : undefined,
            });

            return {
                content: [{
                    type: "text",
                    text: `✅ Queue "${name}" created (messages=${result.messageCount}, consumers=${result.consumerCount})`,
                }],
            };
        },
    );

    // ── Bind Queue ──────────────────────────────────────────
    server.tool(
        "rabbitmq_bind_queue",
        "Bind a queue to an exchange with a routing key pattern. " +
        "For topic exchanges, use patterns like 'feature.*', 'qa.#', 'bug.report'.",
        {
            queue: z.string().describe("Queue name"),
            exchange: z.string().describe("Exchange name (e.g. 'ai_company')"),
            routingKey: z.string().describe("Routing key pattern (e.g. 'feature.*', 'qa.#')"),
        },
        async ({ queue, exchange, routingKey }) => {
            const ch = await getChannel();
            await ch.bindQueue(queue, exchange, routingKey);

            return {
                content: [{
                    type: "text",
                    text: `🔗 Queue "${queue}" bound to exchange "${exchange}" with key "${routingKey}"`,
                }],
            };
        },
    );

    // ── Unbind Queue ────────────────────────────────────────
    server.tool(
        "rabbitmq_unbind_queue",
        "Unbind a queue from an exchange.",
        {
            queue: z.string().describe("Queue name"),
            exchange: z.string().describe("Exchange name"),
            routingKey: z.string().describe("Routing key to unbind"),
        },
        async ({ queue, exchange, routingKey }) => {
            const ch = await getChannel();
            await ch.unbindQueue(queue, exchange, routingKey);

            return {
                content: [{
                    type: "text",
                    text: `🔓 Queue "${queue}" unbound from "${exchange}" (key="${routingKey}")`,
                }],
            };
        },
    );

    // ── Delete Queue ────────────────────────────────────────
    server.tool(
        "rabbitmq_delete_queue",
        "Delete a RabbitMQ queue.",
        {
            name: z.string().describe("Queue name to delete"),
            ifUnused: z.boolean().default(false)
                .describe("Only delete if no consumers"),
            ifEmpty: z.boolean().default(false)
                .describe("Only delete if empty"),
        },
        async ({ name, ifUnused, ifEmpty }) => {
            const ch = await getChannel();
            const result = await ch.deleteQueue(name, { ifUnused, ifEmpty });

            return {
                content: [{
                    type: "text",
                    text: `🗑️ Queue "${name}" deleted (${result.messageCount} messages purged).`,
                }],
            };
        },
    );

    // ── Purge Queue ─────────────────────────────────────────
    server.tool(
        "rabbitmq_purge_queue",
        "Remove all messages from a queue without deleting it.",
        {
            name: z.string().describe("Queue name to purge"),
        },
        async ({ name }) => {
            const ch = await getChannel();
            const result = await ch.purgeQueue(name);

            return {
                content: [{
                    type: "text",
                    text: `🧹 Queue "${name}" purged (${result.messageCount} messages removed).`,
                }],
            };
        },
    );

    // ── List Queues ─────────────────────────────────────────
    server.tool(
        "rabbitmq_list_queues",
        "List all queues on the RabbitMQ broker with message counts and consumer info.",
        {},
        async () => {
            const queues = await managementApiGet<QueueInfo[]>("/queues");

            const lines = queues.map((q) =>
                `  • ${q.name} | msgs=${q.messages} (ready=${q.messages_ready}, unack=${q.messages_unacknowledged}) | consumers=${q.consumers} | state=${q.state}`,
            );

            return {
                content: [{
                    type: "text",
                    text: lines.length > 0
                        ? `📋 Queues (${lines.length}):\n${lines.join("\n")}`
                        : "📋 No queues found.",
                }],
            };
        },
    );

    // ── Get Queue Info ──────────────────────────────────────
    server.tool(
        "rabbitmq_get_queue_info",
        "Get detailed information about a specific queue including bindings.",
        {
            name: z.string().describe("Queue name"),
            vhost: z.string().default("%2F").describe("Virtual host (URL-encoded, default '/')"),
        },
        async ({ name, vhost }) => {
            const queue = await managementApiGet<QueueInfo>(`/queues/${vhost}/${encodeURIComponent(name)}`);
            const bindings = await managementApiGet<BindingInfo[]>(`/queues/${vhost}/${encodeURIComponent(name)}/bindings`);

            const bindingLines = bindings
                .filter((b) => b.source !== "") // skip default exchange binding
                .map((b) => `    → ${b.source} [key="${b.routing_key}"]`);

            const info = [
                `📦 Queue: ${queue.name}`,
                `  State: ${queue.state}`,
                `  Messages: ${queue.messages} (ready=${queue.messages_ready}, unack=${queue.messages_unacknowledged})`,
                `  Consumers: ${queue.consumers}`,
                `  Durable: ${queue.durable}`,
                `  Auto-delete: ${queue.auto_delete}`,
                bindingLines.length > 0
                    ? `  Bindings:\n${bindingLines.join("\n")}`
                    : "  Bindings: none",
            ];

            return {
                content: [{
                    type: "text",
                    text: info.join("\n"),
                }],
            };
        },
    );
}
