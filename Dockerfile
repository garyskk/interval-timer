# syntax=docker/dockerfile:1
ARG BUN_VERSION=1.4.0

# ── Builder ───────────────────────────────────────────────────────────────────
FROM oven/bun:${BUN_VERSION} AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN bun run build

# ── Runtime ───────────────────────────────────────────────────────────────────
# Already runs as a non-root user (uid 101) and listens on 8080 by default.
FROM nginxinc/nginx-unprivileged:1-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/ || exit 1
