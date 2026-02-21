// ═══════════════════════════════════════════════════════════════
// Management Tools — Broker status, overview, health checks
// ═══════════════════════════════════════════════════════════════
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { managementApiGet, getConfig, setConfig, closeConnection } from "../connection.js";

// ── Types ───────────────────────────────────────────────────
interface OverviewInfo {
    management_version: string;
    rabbitmq_version: string;
    erlang_version: string;
    cluster_name: string;
    node: string;
    queue_totals?: {
        messages: number;
        messages_ready: number;
        messages_unacknowledged: number;
    };
    object_totals?: {
        connections: number;
        channels: number;
        exchanges: number;
        queues: number;
        consumers: number;
    };
    message_stats?: {
        publish: number;
        deliver: number;
        ack: number;
    };
}

interface ConnectionInfo {
    name: string;
    state: string;
    channels: number;
    user: string;
    peer_host: string;
    peer_port: number;
    connected_at: number;
}

interface VhostInfo {
    name: string;
    messages: number;
    tracing: boolean;
}

// ── Register tools ──────────────────────────────────────────
export function registerManagementTools(server: McpServer): void {

    // ── Broker Overview ─────────────────────────────────────
    server.tool(
        "rabbitmq_overview",
        "Get RabbitMQ broker overview: version, cluster info, message totals, " +
        "object counts (connections, channels, queues, exchanges, consumers).",
        {},
        async () => {
            const overview = await managementApiGet<OverviewInfo>("/overview");

            const qt = overview.queue_totals;
            const ot = overview.object_totals;
            const ms = overview.message_stats;

            const lines = [
                `🐰 RabbitMQ Broker Overview`,
                `  Version: ${overview.rabbitmq_version} (Erlang ${overview.erlang_version})`,
                `  Cluster: ${overview.cluster_name}`,
                `  Node: ${overview.node}`,
                "",
                `📦 Queue Totals:`,
                `  Messages: ${qt?.messages ?? 0} (ready=${qt?.messages_ready ?? 0}, unack=${qt?.messages_unacknowledged ?? 0})`,
                "",
                `📊 Object Totals:`,
                `  Connections: ${ot?.connections ?? 0}`,
                `  Channels: ${ot?.channels ?? 0}`,
                `  Exchanges: ${ot?.exchanges ?? 0}`,
                `  Queues: ${ot?.queues ?? 0}`,
                `  Consumers: ${ot?.consumers ?? 0}`,
                "",
                `📈 Message Stats:`,
                `  Published: ${ms?.publish ?? 0}`,
                `  Delivered: ${ms?.deliver ?? 0}`,
                `  Acknowledged: ${ms?.ack ?? 0}`,
            ];

            return {
                content: [{ type: "text", text: lines.join("\n") }],
            };
        },
    );

    // ── Health Check ────────────────────────────────────────
    server.tool(
        "rabbitmq_health_check",
        "Check if RabbitMQ is healthy and reachable. Returns broker status and basic metrics.",
        {},
        async () => {
            try {
                const overview = await managementApiGet<OverviewInfo>("/overview");
                return {
                    content: [{
                        type: "text",
                        text: `✅ RabbitMQ is healthy\n  Version: ${overview.rabbitmq_version}\n  Node: ${overview.node}\n  Queues: ${overview.object_totals?.queues ?? 0}\n  Connections: ${overview.object_totals?.connections ?? 0}`,
                    }],
                };
            } catch (error) {
                const msg = error instanceof Error ? error.message : String(error);
                return {
                    content: [{
                        type: "text",
                        text: `❌ RabbitMQ unreachable: ${msg}`,
                    }],
                    isError: true,
                };
            }
        },
    );

    // ── List Connections ────────────────────────────────────
    server.tool(
        "rabbitmq_list_connections",
        "List all active connections to the RabbitMQ broker.",
        {},
        async () => {
            const connections = await managementApiGet<ConnectionInfo[]>("/connections");

            if (connections.length === 0) {
                return {
                    content: [{ type: "text", text: "📋 No active connections." }],
                };
            }

            const lines = connections.map((c) => {
                const since = new Date(c.connected_at).toISOString();
                return `  • ${c.name} | user=${c.user} | state=${c.state} | channels=${c.channels} | from=${c.peer_host}:${c.peer_port} | since=${since}`;
            });

            return {
                content: [{
                    type: "text",
                    text: `📋 Connections (${connections.length}):\n${lines.join("\n")}`,
                }],
            };
        },
    );

    // ── List Virtual Hosts ──────────────────────────────────
    server.tool(
        "rabbitmq_list_vhosts",
        "List all virtual hosts on the broker.",
        {},
        async () => {
            const vhosts = await managementApiGet<VhostInfo[]>("/vhosts");
            const lines = vhosts.map((v) =>
                `  • ${v.name} | messages=${v.messages ?? 0}`,
            );

            return {
                content: [{
                    type: "text",
                    text: `📋 Virtual Hosts (${vhosts.length}):\n${lines.join("\n")}`,
                }],
            };
        },
    );

    // ── Configure Connection ────────────────────────────────
    server.tool(
        "rabbitmq_configure",
        "Update the RabbitMQ connection configuration. " +
        "Resets existing connection so the next operation uses new settings.",
        {
            url: z.string().optional().describe(
                "AMQP URL (e.g. 'amqp://guest:guest@localhost:5672')",
            ),
            managementUrl: z.string().optional().describe(
                "Management API URL (e.g. 'http://localhost:15672')",
            ),
            managementUser: z.string().optional().describe("Management API username"),
            managementPassword: z.string().optional().describe("Management API password"),
        },
        async ({ url, managementUrl, managementUser, managementPassword }) => {
            await closeConnection();

            const updates: Record<string, string> = {};
            if (url) updates.url = url;
            if (managementUrl) updates.managementUrl = managementUrl;
            if (managementUser) updates.managementUser = managementUser;
            if (managementPassword) updates.managementPassword = managementPassword;

            setConfig(updates);
            const cfg = getConfig();

            return {
                content: [{
                    type: "text",
                    text: `⚙️ Configuration updated:\n  AMQP: ${cfg.url}\n  Management: ${cfg.managementUrl}\n  User: ${cfg.managementUser}`,
                }],
            };
        },
    );
}
