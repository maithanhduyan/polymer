// ═══════════════════════════════════════════════════════════════
// RabbitMQ MCP Server — Entry Point
// ═══════════════════════════════════════════════════════════════
// MCP (Model Context Protocol) server that exposes RabbitMQ
// operations as tools for AI Agents. Enables agents to:
//   • Publish/consume messages via event bus
//   • Manage exchanges, queues, and bindings
//   • Monitor broker health and message flow
//   • Use high-level Agent workflow abstractions
//
// Architecture:
//
//   Agent (Copilot) ──stdio──→ MCP Server ──AMQP──→ RabbitMQ
//                                  │
//                                  └──HTTP──→ Management API
//
// Tools provided:
//   ┌─────────────────────────────────────────────────────────┐
//   │ EXCHANGE          │ QUEUE             │ MESSAGING        │
//   │ • create_exchange │ • create_queue    │ • publish        │
//   │ • delete_exchange │ • bind_queue      │ • send_to_queue  │
//   │ • list_exchanges  │ • unbind_queue    │ • consume        │
//   │                   │ • delete_queue    │ • peek           │
//   │                   │ • purge_queue     │                  │
//   │                   │ • list_queues     │                  │
//   │                   │ • get_queue_info  │                  │
//   ├─────────────────────────────────────────────────────────┤
//   │ MANAGEMENT        │ AGENT WORKFLOW                      │
//   │ • overview        │ • setup_agent_infra                 │
//   │ • health_check    │ • agent_send                        │
//   │ • list_connections│ • agent_receive                     │
//   │ • list_vhosts     │ • agent_workflow_status             │
//   │ • configure       │                                     │
//   └─────────────────────────────────────────────────────────┘
// ═══════════════════════════════════════════════════════════════

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { closeConnection } from "./connection.js";
import { registerExchangeTools } from "./tools/exchange.js";
import { registerQueueTools } from "./tools/queue.js";
import { registerMessageTools } from "./tools/messaging.js";
import { registerManagementTools } from "./tools/management.js";
import { registerAgentTools } from "./tools/agent.js";

// ── Create MCP Server ───────────────────────────────────────
const server = new McpServer({
    name: "rabbitmq",
    version: "1.0.0",
    description:
        "RabbitMQ MCP Server — Event bus for AI Agent communication. " +
        "Provides tools to publish/consume messages, manage exchanges & queues, " +
        "and orchestrate multi-agent workflows.",
});

// ── Register all tool groups ────────────────────────────────
registerExchangeTools(server);
registerQueueTools(server);
registerMessageTools(server);
registerManagementTools(server);
registerAgentTools(server);

// ── Graceful shutdown ───────────────────────────────────────
async function shutdown(): Promise<void> {
    console.error("[RabbitMQ MCP] Shutting down...");
    await closeConnection();
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// ── Start server ────────────────────────────────────────────
async function main(): Promise<void> {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("[RabbitMQ MCP] Server started (stdio transport)");
}

main().catch((err) => {
    console.error("[RabbitMQ MCP] Fatal error:", err);
    process.exit(1);
});
