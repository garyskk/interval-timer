# Run screen [DONE]

## Overview
Replaced the Start placeholder with a fullscreen, phone-first run UI: huge remaining time, phase label, round/set counters, color-coded phases, pause / resume / skip, confirm-before-end, and a complete summary (Finished vs Stopped) with Start again and Edit.

## Key Deliverables
- `src/components/RunScreen.tsx`: fullscreen portrait run screen, phase colors, end confirmation dialog
- `src/components/CompleteSummary.tsx`: elapsed, config recap, Start again / Edit
- `src/App.tsx` wired to `useIntervalTimer` (setup → run → summary → edit/restart)
- UI tests in `tests/RunScreen.test.tsx` and updated `tests/App.test.tsx`

## Implementation Details
- Colors: yellow Prepare, green Work, blue Rest, indigo Round rest, slate Complete
- Remaining time uses `ceil(ms/1000)` so the last second still shows `00:01`
- End opens an `End workout?` dialog (Cancel / End now); does not call `onEnd` until confirmed
- Testing:
  - Automated (`bun run test`): 38 passing
  - Automated: `bun run lint`, `bun run build` succeed

## Status Notes
- Date: 2026-08-26
- Audio and wake lock are still req-004; this screen is silent
