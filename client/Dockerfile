# ═══════════════════════════════════════════════════════════════
# Polymer Wars — Client Dockerfile (multi-stage: build + nginx)
# ═══════════════════════════════════════════════════════════════

FROM oven/bun:1 AS build
WORKDIR /app

# Install dependencies
COPY package.json bun.lock* ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN bun install --frozen-lockfile

# Copy source
COPY tsconfig.base.json ./
COPY shared/ shared/
COPY client/ client/

# Build client
RUN cd client && bun run build

# ── Serve with nginx ──
FROM nginx:alpine AS production

# Copy built assets
COPY --from=build /app/client/dist /usr/share/nginx/html

# Custom nginx config for SPA + WebSocket proxy
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
