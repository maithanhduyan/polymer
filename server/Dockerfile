# ═══════════════════════════════════════════════════════════════
# Polymer Wars — Server Dockerfile
# ═══════════════════════════════════════════════════════════════

FROM oven/bun:1 AS base
WORKDIR /app

# ── Dependencies ──
FROM base AS deps
COPY package.json bun.lock* ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN bun install --frozen-lockfile --production

# ── Build ──
FROM base AS build
COPY package.json bun.lock* ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN bun install --frozen-lockfile
COPY tsconfig.base.json ./
COPY shared/ shared/
COPY server/ server/
RUN cd shared && bun run check
RUN cd server && bun run check

# ── Production ──
FROM base AS production
ENV NODE_ENV=production
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/shared/node_modules shared/node_modules 2>/dev/null || true
COPY --from=deps /app/server/node_modules server/node_modules 2>/dev/null || true
COPY package.json ./
COPY tsconfig.base.json ./
COPY shared/ shared/
COPY server/ server/

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

EXPOSE 3000

CMD ["bun", "run", "server/src/index.ts"]
