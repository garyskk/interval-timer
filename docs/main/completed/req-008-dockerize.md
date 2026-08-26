# Dockerize [DONE]

## Overview
Packaged the app as a hardened, self-hosted Docker container: a multi-stage Bun build produces static files served by `nginxinc/nginx-unprivileged:alpine` on plain HTTP port 8080. Verified working end-to-end on the Docker host.

## Key Deliverables
- `Dockerfile`: `oven/bun:1.4.0` builder (`bun install --frozen-lockfile` + `bun run build`) → nginx-unprivileged runtime, `dist/` copied to `/usr/share/nginx/html`
- `nginx.conf`: SPA fallback (`try_files ... /index.html`), gzip, long-lived immutable caching for hashed `/assets/`, no-cache for `index.html` / `sw.js` / `manifest.webmanifest`
- `compose.yml`: `read_only: true`, `user: "101:101"`, `no-new-privileges`, `cap_drop: [ALL]`, tmpfs for `/tmp` and `/var/cache/nginx`, 0.5 CPU / 256MB limits, rotated JSON logs, HTTP healthcheck, `8080:8080`
- `.dockerignore`: excludes `node_modules`, `dist`, tests, docs, scripts, git metadata

## Implementation Details
- Files: `Dockerfile`, `nginx.conf`, `compose.yml`, `.dockerignore`, `tests/docker.test.ts`
- No Node image, no `package-lock.json`, no npm
- Testing:
  - Automated (`bun run test`): 75 passing, including Dockerfile / compose / nginx / dockerignore assertions
  - Automated: `bun run lint` clean
  - Manual: `docker compose up -d --build` — container `healthy` as `uid=101(nginx)`, `curl -I http://127.0.0.1:8080/` returns `200` `text/html`, read-only FS rejects writes, hashed JS is `immutable`, manifest is `application/manifest+json`

## Status Notes
- Date: 2026-08-27
- Cloudflare tunnel sidecar is req-009 (not in this compose yet). Local access is `http://127.0.0.1:8080/` until then.
