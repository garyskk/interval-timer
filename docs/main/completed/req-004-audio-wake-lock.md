# Audio + wake lock [DONE]

## Overview
Cues from the timer engine now play Web Audio oscillator beeps (3-2-1 countdown, distinct work / rest / round-rest / complete tones) without taking over the device music session. A mute toggle sits on the run screen. The Screen Wake Lock API keeps the display on while the timer is running and releases on pause, complete, end, or unmount.

## Key Deliverables
- `src/lib/audio.ts`: `playCue`, `unlockAudio`, `setMuted`, distinct `TONES`
- `src/lib/wakeLock.ts`: `setWakeLockDesired` with no-op when the API is missing and swallowed request failures
- Mute button on `RunScreen`; `App` unlocks audio on Start / Start again and holds wake lock while `status === 'running'`
- Unit tests with mocked `AudioContext` and `navigator.wakeLock`

## Implementation Details
- Beeps use `AudioContext` oscillators only (no `HTMLAudioElement`, no `mediaSession`) so phone music can keep playing
- `unlockAudio()` is called from the Start / Start again click (required on iOS)
- Wake lock is re-requested if the page becomes visible again while a run is still desired
- Testing:
  - Automated (`bun run test`): 48 passing
  - Automated: `bun run lint`, `bun run build` succeed

## Status Notes
- Date: 2026-08-26
- Mute is in-memory for this requirement; last-settings persistence is req-005
