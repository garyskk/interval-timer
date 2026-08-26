# PWA force refresh [DONE]

## Overview
Added a setup-screen Refresh control that unregisters service workers, clears Cache Storage, and reloads the page so a rebuilt PWA is not stuck on a stale app shell.

## Key Deliverables
- `forceRefreshApp` (`src/lib/pwaRefresh.ts`): unregister all service workers, delete caches, then reload
- Icon-only Refresh control on the same row as History (hidden during a run so a workout is not interrupted)
- `localStorage` settings and history are left in place

## Implementation Details
- Key files: `src/lib/pwaRefresh.ts`, `src/App.tsx`, `tests/pwaRefresh.test.ts`, `tests/App.test.tsx`
- Testing:
  - Automated (`bun run test`): 78 passing — helper unregisters + clears caches then reloads; missing SW/caches still reloads; button present on setup and absent on the run screen
  - Automated: `bun run lint` clean
  - Manual: `docker compose up -d --build` — production JS includes the Refresh control and aria-label

## Status Notes
- Date: 2026-08-27
- Cloudflare tunnel (HTTPS / iPhone A2HS) remains req-010
