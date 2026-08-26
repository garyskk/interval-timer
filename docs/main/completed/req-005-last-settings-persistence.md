# Last-settings persistence [DONE]

## Overview
Last-used Prepare / Work / Rest / Sets / Rounds / Round rest are stored in `localStorage` and restored when the setup screen loads. Settings are saved on each stepper change and on Start. Invalid or missing stored values fall back to defaults and are clamped to the documented ranges.

## Key Deliverables
- `src/lib/storage.ts`: `loadSettings`, `saveSettings`, `parseStoredConfig`
- Setup screen writes on step/Start; `App` hydrates from `loadSettings()`
- Unit tests for round-trip, corrupt JSON, partial payloads, clamping, and write failures; App tests for restore and save-on-Start

## Implementation Details
- Storage key: `interval-timer:settings`
- Testing:
  - Automated (`bun run test`): 56 passing
  - Automated: `bun run lint`, `bun run build` succeed

## Status Notes
- Date: 2026-08-26
- Mute is still in-memory; workout history is req-006 and will extend this same module
