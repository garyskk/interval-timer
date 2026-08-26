# Set program from history [DONE]

## Overview
A history row can apply its stored timer config back onto the setup screen. Use copies Prepare / Work / Rest / Sets / Rounds / Round rest, persists them as last-used settings, and returns to setup without starting the timer.

## Key Deliverables
- `Use` control on each history row (`aria-label="Use this program"`), kept separate from Delete
- Program summary on the row (`{work}s work · {rest}s rest · {sets}×{rounds}`)
- App `onUse` → `saveSettings` + `setConfig` + back to setup

## Implementation Details
- Key files: `src/components/HistoryList.tsx`, `src/App.tsx`, `tests/HistoryList.test.tsx`, `tests/App.test.tsx`
- Setup remounts when leaving History, so steppers pick up the new `initialConfig`
- Named saved programs remain out of scope — this only reuses a history snapshot
- Testing:
  - Automated (`bun run test`): 80 passing
  - Automated: `bun run lint` clean

## Status Notes
- Date: 2026-08-27
- Cloudflare tunnel sidecar is req-011
