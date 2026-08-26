# Timer engine [DONE]

## Overview
Implemented a pure, clock-injected interval timer state machine (Prepare → Work/Rest across sets and rounds, last-set skips rest, last-round skips round rest) with pause / resume / skip / end, plus a `useIntervalTimer` hook that ticks from elapsed time rather than `setInterval` as the source of truth.

## Key Deliverables
- `src/lib/timerEngine.ts`: idle/start/tick/pause/resume/skip/end, snapshots, 3-2-1 and phase-start/complete cues
- `src/hooks/useIntervalTimer.ts`: React wrapper with injected `now()` and interval for UI ticks
- Table-driven unit tests for phase order, zero-length phases, skip, pause elapsed time, catch-up jumps, and cues; hook tests for start/tick and pause

## Implementation Details
- Key files: `src/lib/timerEngine.ts`, `src/hooks/useIntervalTimer.ts`, `tests/timerEngine.test.ts`, `tests/useIntervalTimer.test.ts`
- Remaining time is `phaseEndsAt - now()` while running; pause stores `remainingMs` and ignores further clock movement until resume
- Zero-duration Prepare / Rest / Round rest are skipped without emitting a phase-start cue
- Catch-up `tick` walks whole phases when the clock jumps (tab throttling)
- Testing:
  - Automated (`bun run test`): 30 tests passing (15 prior + 13 engine + 2 hook)
  - Automated: `bun run lint`, `bun run build` succeed
  - Not wired into the UI yet — run screen is req-003

## Status Notes
- Date: 2026-08-26
- No deviations from the timer rules in `docs/requirements.md`
