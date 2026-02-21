// ═══════════════════════════════════════════════════════════════
// Exchange Tools — Create, delete, list exchanges
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getChannel, managementApiGet } from "../connection.js";

// ── Types ───────────────────────────────────────────────────
interface ExchangeInfo {
    name: string;
    type: string;
    durable: boolean;
    auto_delete: boolean;
    arguments: Record<string, unknown>;
    vhost: string;
    message_stats?: {
        publish_in?: number;
        publish_out?: number;
    };
}

// ── Register tools ──────────────────────────────────────────
export function registerExchangeTools(server: McpServer): void {

    // ── Create Exchange ─────────────────────────────────────
    server.tool(
        "rabbitmq_create_exchange",
        "Declare/create a RabbitMQ exchange. Supports topic, direct, fanout, headers types. " +
        "Use topic exchange for agent routing (e.g. ai_company).",
        {
            name: z.string().describe("Exchange name (e.g. 'ai_company')"),
            type: z.enum(["topic", "direct", "fanout", "headers"])
                .default("topic")
                .describe("Exchange type"),
            durable: z.boolean().default(true)
                .describe("Survive broker restart"),
            autoDelete: z.boolean().default(false)
                .describe("Delete when last queue unbound"),
        },
        async ({ name, type, durable, autoDelete }) => {
            const ch = await getChannel();
            await ch.assertExchange(name, type, {
                durable,
                autoDelete,
            });

            return {
                content: [{
                    type: "text",
                    text: `✅ Exchange "${name}" created (type=${type}, durable=${durable}, autoDelete=${autoDelete})`,
                }],
            };
        },
    );

    // ── Delete Exchange ─────────────────────────────────────
    server.tool(
        "rabbitmq_delete_exchange",
        "Delete a RabbitMQ exchange.",
        {
            name: z.string().describe("Exchange name to delete"),
            ifUnused: z.boolean().default(false)
                .describe("Only delete if no bindings exist"),
        },
        async ({ name, ifUnused }) => {
            const ch = await getChannel();
            await ch.deleteExchange(name, { ifUnused });

            return {
                content: [{
                    type: "text",
                    text: `🗑️ Exchange "${name}" deleted.`,
                }],
            };
        },
    );

    // ── List Exchanges ──────────────────────────────────────
    server.tool(
        "rabbitmq_list_exchanges",
        "List all exchanges on the RabbitMQ broker via Management API. " +
        "Shows name, type, durable, auto_delete, and message stats.",
        {},
        async () => {
            const exchanges = await managementApiGet<ExchangeInfo[]>("/exchanges");
            const filtered = exchanges.filter((e) => e.name !== ""); // skip default

            const lines = filtered.map((e) => {
                const stats = e.message_stats
                    ? ` | in=${e.message_stats.publish_in ?? 0} out=${e.message_stats.publish_out ?? 0}`
                    : "";
                return `  • ${e.name} (type=${e.type}, durable=${e.durable}${stats})`;
            });

            return {
                content: [{
                    type: "text",
                    text: lines.length > 0
                        ? `📋 Exchanges (${lines.length}):\n${lines.join("\n")}`
                        : "📋 No user exchanges found.",
                }],
            };
        },
    );
}
