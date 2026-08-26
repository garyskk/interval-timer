# Scaffold + setup screen [DONE]

## Overview
Scaffolded the Vite + React + TypeScript + Tailwind CSS web app on **Bun** and implemented a phone-first setup screen for Prepare / Work / Rest / Sets / Rounds / Round rest, with a live total-duration estimate and a Start button. Verified with Vitest (15 passing), oxlint, and a production build via `bun run`.

## Key Deliverables
- Vite + React + TypeScript project scaffold with Tailwind CSS (`@tailwindcss/vite`), Vitest, and Bun (`packageManager: bun@1.4.0`, `bun.lock`)
- Duration helpers (`src/lib/duration.ts`): `TimerConfig`, defaults/bounds, `estimateDurationSeconds`, `formatSeconds`, `clampConfig`
- `SetupScreen` (`src/components/SetupScreen.tsx`): large stepper controls, live `mm:ss` total, Start callback
- `App` wires Start to a temporary Ready placeholder (run screen is req-003) with Edit back to setup

## Implementation Details
- Key files: `src/lib/duration.ts`, `src/components/SetupScreen.tsx`, `src/App.tsx`, `vite.config.ts`, `package.json`, `bun.lock`, `tests/duration.test.ts`, `tests/SetupScreen.test.tsx`, `tests/App.test.tsx`
- Total duration matches timer rules: last set of a round skips intra-set rest; last round skips round rest. Defaults (10 + 8×20 + 7×10) = 240s → `04:00`
- Steppers clamp to the documented field ranges; minus/plus disable at min/max
- No camera / HTTPS plugin (not needed for this app)
- Testing:
  - Automated (Vitest via `bun run test`): 15 tests — duration math (defaults, zero prepare/rest, two rounds, single set), clamps, stepper increment/estimate, min/max, `onStart` payload, Start → Ready → Edit — all passing
  - Automated: `bun run lint` (oxlint), `bun run build` succeeds
  - Manual: production preview served at `http://127.0.0.1:4173/`; HTML/JS contain setup strings. Cursor browser tools were not available in this session, so live click-through on a real phone was not done here

## Status Notes
- Date: 2026-08-26
- Stack uses Bun 1.4.0 (Homebrew) for install and scripts — not Node/npm. Use `bun run test` (not `bun test`) so Vitest runs.
- Start currently shows a Ready placeholder until the run screen (req-003)
