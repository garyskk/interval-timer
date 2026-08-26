# Interval Timer

## Background
A phone-first HIIT interval timer web app for gym use: configure Prepare / Work / Rest / Sets / Rounds / Round rest, then run a fullscreen color-coded timer with beeps, pause / resume / skip / end, and a screen wake lock. Inspired by [Interval Timer: HIIT Workout](https://apps.apple.com/hk/app/interval-timer-hiit-workout/id1596127692?l=en-GB) (classic Work / Rest / Sets / Rounds, music-friendly audio); native-only pieces (Apple Watch, Health, iCloud, ads) are not copied. Entirely client-side — no backend, no auth, no Supabase. Last-used settings and workout history live in `localStorage`.

**Stack:** Vite + React + TypeScript + Tailwind, Vitest (via `bun run test`), Bun as the package manager and script runtime (not Node/npm). Ships as a hardened Docker image: `oven/bun` builder → `nginxinc/nginx-unprivileged` runtime, plus a Cloudflare tunnel sidecar and an installable PWA. Same app shape as show-your-hands; tooling differs (Bun instead of Node).

**Audience:** phone in the gym — portrait, huge digits, one-thumb controls, Safari and Chrome.

**Gym/web limitation:** keeping the screen on (Wake Lock) is the supported mode. Locked-phone / background-tab timing is best-effort on mobile Safari and is not a v1 guarantee (unlike the native iOS app).

### In scope (v1)
- Classic HIIT form: Prepare → repeated (Work + Rest) across Sets and Rounds, plus rest-between-rounds
- Remember last settings on this device
- Fullscreen color-coded run screen
- Web Audio beeps (3-2-1 + distinct phase sounds) that must not stop phone music
- Pause / resume / skip interval / end workout
- Screen wake lock while running
- Local workout history
- English UI only
- Installable PWA (offline + home-screen, standalone)
- Dockerize + Cloudflare tunnel sidecar

### Out of scope (v1)
Voice cues, vibration, BLE heart rate, named exercises, saved named programs, presets gallery, import/export, Watch / Health / iCloud, ads, accounts, built-in music player.

### Timer rules
Fields and defaults:

| Field | Range | Default |
|---|---|---|
| Prepare | 0–60s | 10 |
| Work | 1–600s | 20 |
| Rest | 0–300s | 10 |
| Sets | 1–99 | 8 |
| Rounds | 1–99 | 1 |
| Round rest | 0–600s | 60 |

Phase order:

- Start → Prepare (skipped if 0s) → Work.
- After Work: Rest, unless this is the last set of the round.
- Last set of a round: skip intra-set Rest; use Round rest instead. After the last round, go to Complete (no Round rest).
- 0 Rest / 0 Prepare / 0 Round rest are valid (skip that phase).
- Skip: jump to the next phase immediately.
- End: leave the run (abandoned if not naturally complete).
- Pause / resume: freeze remaining time; resume the same phase.

Engine: pure state machine with an injected clock, unit-tested without real timers. Browser `setInterval` is not the source of truth (tab throttling); use elapsed time against `performance.now()`.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Prepare: start
  Prepare --> Work: prepare done or skip
  Work --> Rest: work done and not lastSetOfRound
  Work --> RoundRest: work done and lastSetOfRound and not lastRound
  Work --> Complete: work done and lastSetOfRound and lastRound
  Rest --> Work: rest done or skip
  RoundRest --> Work: round rest done or skip
  Prepare --> Paused: pause
  Work --> Paused: pause
  Rest --> Paused: pause
  RoundRest --> Paused: pause
  Paused --> Prepare: resume
  Paused --> Work: resume
  Paused --> Rest: resume
  Paused --> RoundRest: resume
  Prepare --> Complete: end
  Work --> Complete: end
  Rest --> Complete: end
  RoundRest --> Complete: end
  Paused --> Complete: end
  Complete --> Idle: edit or new
```

## Module: Main

### ✅ Completed Requirements

1. **Scaffold + setup screen** [DONE] - [📄 Details](main/completed/req-001-scaffold-setup-screen.md)
   - Vite + React + TypeScript + Tailwind app on **Bun**, phone-first setup screen (Prepare / Work / Rest / Sets / Rounds / Round rest), live total-duration estimate, and Start

### 🔄 Pending Requirements

2. **Timer engine** [TODO]
   - Pure interval state machine: Prepare → (Work → Rest) × (Sets−1) → Work → Round rest? → next round → Complete.
   - Pause / resume / skip / end. Zero-length phases skipped. Last-set / last-round rules as above.
   - **Key Deliverables:** `timerEngine.ts` + hook wrapper, table-driven unit tests
   - **Implementation Details:** `src/lib/timerEngine.ts`, `src/hooks/useIntervalTimer.ts`, `tests/timerEngine.test.ts`. Injected clock; elapsed time via `performance.now()` (or injected `now()`). Tests cover phase order, zero-length phases, last-set/last-round, skip, pause elapsed time.

3. **Run screen** [TODO]
   - Fullscreen portrait run UI: huge remaining time, phase label, round `x/y` and set `x/y`.
   - Colors: yellow Prepare, green Work, blue Rest, indigo Round rest, neutral Complete.
   - Pause / resume / skip / end (end confirms). Complete summary: config used, elapsed, finished vs stopped, Start again / Edit.
   - **Key Deliverables:** run screen + complete summary components, UI tests
   - **Implementation Details:** `src/components/RunScreen.tsx`, `src/components/CompleteSummary.tsx`, `tests/RunScreen.test.tsx`

4. **Audio + wake lock** [TODO]
   - Web Audio beeps: 3-2-1 in the last 3s of a phase; distinct start-of-work / rest / round-rest / complete tones. Mute toggle.
   - Must not take over the device music session.
   - Wake Lock while running; release on pause / complete / end.
   - **Key Deliverables:** beep module, wake-lock helper, mute control, unit tests with mocked Wake Lock / AudioContext
   - **Implementation Details:** `src/lib/audio.ts`, `src/lib/wakeLock.ts`, `tests/audio.test.ts`, `tests/wakeLock.test.ts`. Engine emits cue events; UI plays them.

5. **Last-settings persistence** [TODO]
   - Load last-used Prepare / Work / Rest / Sets / Rounds / Round rest from `localStorage` on the setup screen; save on Start (saving on stepper change is also fine).
   - **Key Deliverables:** storage helpers + unit tests, setup screen wired to persistence
   - **Implementation Details:** `src/lib/storage.ts`, `tests/storage.test.ts`

6. **Workout history** [TODO]
   - On complete or abandon, store date, config snapshot, elapsed, rounds/sets done, finished vs stopped.
   - History list + delete + empty state. Same `localStorage` module as settings.
   - **Key Deliverables:** history helpers + list UI + unit tests
   - **Implementation Details:** extend `src/lib/storage.ts`, `src/components/HistoryList.tsx`, `tests/storage.test.ts`, `tests/HistoryList.test.tsx`

7. **PWA** [TODO]
   - Installable, standalone display, offline cache of the app shell, maskable icon.
   - **Key Deliverables:** PWA plugin/config, icons, offline verification
   - **Implementation Details:** `vite-plugin-pwa` (or equivalent) in `vite.config.ts`, web app manifest, icons under `public/`. Verify add-to-home-screen on iPhone Safari and Android Chrome.

8. **Dockerize** [TODO]
   - Hardened multi-stage Dockerfile (`oven/bun` install + `bun run build` → `nginxinc/nginx-unprivileged:alpine`) + `compose.yml`.
   - **Key Deliverables:** `Dockerfile`, `compose.yml`, `.dockerignore`
   - **Implementation Details:** `COPY package.json bun.lock` then `bun install --frozen-lockfile`; no `package-lock.json`, no Node image. Non-root, `read_only`, `cap_drop: [ALL]`, `no-new-privileges`, tmpfs, CPU/memory limits, healthcheck. Same compose hardening as show-your-hands req-006.

9. **Cloudflare tunnel sidecar** [TODO]
   - `cloudflared` sidecar in `compose.yml` giving the app a public HTTPS URL without opening inbound ports (also satisfies PWA install HTTPS requirements).
   - **Key Deliverables:** sidecar service, token via env
   - **Implementation Details:** `TUNNEL_TOKEN` from `CLOUDFLARE_TUNNEL_TOKEN`, `TUNNEL_TRANSPORT_PROTOCOL=http2`. Hardened like the main service. Same pattern as show-your-hands req-007.

## Notes
- Client-side only — no backend, no Supabase, no server-side timer.
- **Bun, not Node:** `bun install`, `bun run dev`, `bun run test`, `bun run lint`, `bun run build`. Lockfile is `bun.lock` (commit it). Do not use npm/yarn/pnpm or `package-lock.json`. `bun test` is Bun’s own runner — use `bun run test` so Vitest runs.
- Work sequentially through requirements above; each requires approval before moving to the next.
- TDD: tests in `tests/` before implementation for engine, storage, and UI behavior that can be tested without a browser.
- No README unless explicitly requested.
