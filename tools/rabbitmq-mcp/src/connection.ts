// ═══════════════════════════════════════════════════════════════
// RabbitMQ Connection Manager — Singleton AMQP connection
// ═══════════════════════════════════════════════════════════════
import amqplib from "amqplib";

export interface RabbitMQConfig {
    url: string;
    managementUrl: string;
    managementUser: string;
    managementPassword: string;
}

const DEFAULT_CONFIG: RabbitMQConfig = {
    url: process.env.RABBITMQ_URL ?? "amqp://guest:guest@localhost:5672",
    managementUrl: process.env.RABBITMQ_MANAGEMENT_URL ?? "http://localhost:15672",
    managementUser: process.env.RABBITMQ_USER ?? "guest",
    managementPassword: process.env.RABBITMQ_PASSWORD ?? "guest",
};

let connection: Awaited<ReturnType<typeof amqplib.connect>> | null = null;
let channel: Awaited<ReturnType<Awaited<ReturnType<typeof amqplib.connect>>["createChannel"]>> | null = null;
let config: RabbitMQConfig = DEFAULT_CONFIG;

// ── Get/set config ──────────────────────────────────────────
export function getConfig(): RabbitMQConfig {
    return config;
}

export function setConfig(newConfig: Partial<RabbitMQConfig>): void {
    config = { ...config, ...newConfig };
    // Reset connection when config changes
    connection = null;
    channel = null;
}

// ── Connection management ───────────────────────────────────
export async function getConnection() {
    if (!connection) {
        const conn = await amqplib.connect(config.url);
        connection = conn;
        conn.on("error", (err: Error) => {
            console.error("[RabbitMQ] Connection error:", err.message);
            connection = null;
            channel = null;
        });
        conn.on("close", () => {
            connection = null;
            channel = null;
        });
    }
    return connection;
}

export async function getChannel() {
    if (!channel) {
        const conn = await getConnection();
        const ch = await conn.createChannel();
        channel = ch;
        ch.on("error", (err: Error) => {
            console.error("[RabbitMQ] Channel error:", err.message);
            channel = null;
        });
        ch.on("close", () => {
            channel = null;
        });
    }
    return channel;
}

export async function closeConnection(): Promise<void> {
    if (channel) {
        try { await channel.close(); } catch { /* ignore */ }
        channel = null;
    }
    if (connection) {
        try { await connection.close(); } catch { /* ignore */ }
        connection = null;
    }
}

// ── Management API helpers ──────────────────────────────────
export async function managementApiGet<T = unknown>(path: string): Promise<T> {
    const { managementUrl, managementUser, managementPassword } = config;
    const url = `${managementUrl}/api${path}`;
    const auth = Buffer.from(`${managementUser}:${managementPassword}`).toString("base64");

    const res = await fetch(url, {
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
    });

    if (!res.ok) {
        throw new Error(`Management API ${res.status}: ${await res.text()}`);
    }

    return res.json() as Promise<T>;
}

export async function managementApiDelete(path: string): Promise<void> {
    const { managementUrl, managementUser, managementPassword } = config;
    const url = `${managementUrl}/api${path}`;
    const auth = Buffer.from(`${managementUser}:${managementPassword}`).toString("base64");

    const res = await fetch(url, {
        method: "DELETE",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
    });

    if (!res.ok) {
        throw new Error(`Management API DELETE ${res.status}: ${await res.text()}`);
    }
}

export async function managementApiPost<T = unknown>(path: string, body?: unknown): Promise<T | void> {
    const { managementUrl, managementUser, managementPassword } = config;
    const url = `${managementUrl}/api${path}`;
    const auth = Buffer.from(`${managementUser}:${managementPassword}`).toString("base64");

    const res = await fetch(url, {
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
        throw new Error(`Management API POST ${res.status}: ${await res.text()}`);
    }

    const text = await res.text();
    return text ? (JSON.parse(text) as T) : undefined;
}
