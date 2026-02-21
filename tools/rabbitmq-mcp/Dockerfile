# ═══════════════════════════════════════════════════════════════
# RabbitMQ MCP Server — Docker Image
# ═══════════════════════════════════════════════════════════════
FROM oven/bun:1-alpine AS builder

WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile 2>/dev/null || bun install

COPY tsconfig.json ./
COPY src/ ./src/

# Build to standalone JS
RUN bun build src/index.ts --outdir dist --target node --minify

# ── Production stage ─────────────────────────────────────────
FROM oven/bun:1-alpine

WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# MCP uses stdio transport
ENTRYPOINT ["bun", "run", "dist/index.js"]
