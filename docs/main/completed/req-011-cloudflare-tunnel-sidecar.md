# Cloudflare tunnel sidecar [DONE]

## Overview
Added a hardened `cloudflared` sidecar so the app can be reached over public HTTPS without publishing inbound host ports. The connector registers with a token from `.env` (`CLOUDFLARE_TUNNEL_TOKEN`). Ingress (public hostname → `http://interval-timer:8080`) is configured in the Cloudflare Zero Trust dashboard.

## Key Deliverables
- `compose.yml`: `cloudflared` service (`cloudflare/cloudflared:latest`, `command: tunnel run`), `TUNNEL_TOKEN` from env, `TUNNEL_TRANSPORT_PROTOCOL=http2`, `depends_on` app healthy
- App host port `8080:8080` commented out (no inbound ports)
- `.env.example` documents `CLOUDFLARE_TUNNEL_TOKEN`
- Hardening: `user: "65532:0"`, `read_only`, `cap_drop: [ALL]`, `no-new-privileges`, tmpfs `/tmp`, 0.25 CPU / 128MB, rotated JSON logs
- Docker 29 writes `/etc/resolv.conf` as mode `640` on new containers. cloudflared as `65532:65532` cannot read it, so Go falls back to `[::1]:53`. GID `0` can read that file without a custom resolv bind-mount. show-your-hands still uses `65532:65532` because its 11-day-old container kept a world-readable resolv.conf.

## Implementation Details
- Files: `compose.yml`, `.env.example`, `tests/docker.test.ts`
- Testing:
  - Automated (`bun run test`): 82 passing
  - Automated: `bun run lint` clean
  - Manual: `docker compose up -d --build` — `interval-timer` healthy; tunnel registered four http2 connections

## Status Notes
- Date: 2026-08-27
- One-time dashboard step: Cloudflare Zero Trust → Networks → Tunnels → Public Hostname for this app, service `http://interval-timer:8080`. Prefer a dedicated tunnel token (do not share a connector with another compose project on a different Docker network).
