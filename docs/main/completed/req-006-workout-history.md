# Workout history [DONE]

## Overview
Each finished or stopped workout is stored in `localStorage` (newest first) with date, config snapshot, elapsed time, round/set progress, and finished vs stopped. A History screen lists them with delete and an empty state.

## Key Deliverables
- Extended `src/lib/storage.ts`: `WorkoutRecord`, `loadHistory`, `addHistoryEntry`, `deleteHistoryEntry` (capped at 100)
- `src/components/HistoryList.tsx`: list, delete, empty state, Back
- `App` records a history entry when the timer reaches `complete` (once per run) and adds a History button on setup
- Tests in `tests/storage.test.ts`, `tests/HistoryList.test.tsx`, and `tests/App.test.tsx`

## Implementation Details
- Storage key: `interval-timer:history`
- Malformed entries are skipped; corrupt JSON yields an empty list
- Testing:
  - Automated (`bun run test`): 65 passing
  - Automated: `bun run lint`, `bun run build` succeed

## Status Notes
- Date: 2026-08-26
- No deviations from the requirement
