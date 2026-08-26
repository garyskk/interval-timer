import { clampConfig, type TimerConfig } from './duration'

export type Phase = 'idle' | 'prepare' | 'work' | 'rest' | 'roundRest' | 'complete'
export type ActivePhase = 'prepare' | 'work' | 'rest' | 'roundRest'
export type TimerStatus = 'idle' | 'running' | 'paused' | 'complete'

export type TimerCue =
  | { kind: 'phaseStart'; phase: ActivePhase }
  | { kind: 'countdown'; remainingSec: 3 | 2 | 1 }
  | { kind: 'complete' }

export interface TimerSnapshot {
  status: TimerStatus
  phase: Phase
  remainingMs: number
  phaseDurationMs: number
  set: number
  round: number
  sets: number
  rounds: number
  elapsedMs: number
  finished: boolean
}

export interface EngineState {
  config: TimerConfig
  status: TimerStatus
  phase: Phase
  set: number
  round: number
  phaseDurationMs: number
  phaseEndsAt: number
  remainingMs: number
  accumulatedElapsedMs: number
  phaseStartedAt: number
  lastCountdownSec: 3 | 2 | 1 | null
  finished: boolean
}

export interface ReduceResult {
  state: EngineState
  cues: TimerCue[]
}

export function createIdleState(config: TimerConfig): EngineState {
  return {
    config: clampConfig(config),
    status: 'idle',
    phase: 'idle',
    set: 1,
    round: 1,
    phaseDurationMs: 0,
    phaseEndsAt: 0,
    remainingMs: 0,
    accumulatedElapsedMs: 0,
    phaseStartedAt: 0,
    lastCountdownSec: null,
    finished: false,
  }
}

export function snapshot(state: EngineState, now: number): TimerSnapshot {
  const running = state.status === 'running'
  return {
    status: state.status,
    phase: state.phase,
    remainingMs: running ? Math.max(0, state.phaseEndsAt - now) : state.remainingMs,
    phaseDurationMs: state.phaseDurationMs,
    set: state.set,
    round: state.round,
    sets: state.config.sets,
    rounds: state.config.rounds,
    elapsedMs: running
      ? state.accumulatedElapsedMs + Math.max(0, now - state.phaseStartedAt)
      : state.accumulatedElapsedMs,
    finished: state.finished,
  }
}

export function startTimer(state: EngineState, now: number): ReduceResult {
  const idle = createIdleState(state.config)
  const first: ActivePhase = idle.config.prepare > 0 ? 'prepare' : 'work'
  return enter(idle, first, 1, 1, now, [])
}

export function tickTimer(state: EngineState, now: number): ReduceResult {
  if (state.status !== 'running') return { state, cues: [] }

  let current = state
  const cues: TimerCue[] = []

  while (current.status === 'running' && now >= current.phaseEndsAt) {
    current = accumulate(current, current.phaseEndsAt)
    const next = successor(current.phase, current.set, current.round, current.config)
    const entered = enter(current, next.phase, next.set, next.round, current.phaseEndsAt, [])
    cues.push(...entered.cues)
    current = entered.state
  }

  if (current.status !== 'running') return { state: current, cues }

  const remainingMs = Math.max(0, current.phaseEndsAt - now)
  const countdown = collectCountdown(current.lastCountdownSec, remainingMs)
  return {
    state: {
      ...current,
      remainingMs,
      lastCountdownSec: countdown.last,
    },
    cues: [...cues, ...countdown.cues],
  }
}

export function pauseTimer(state: EngineState, now: number): EngineState {
  const { state: caught } = tickTimer(state, now)
  if (caught.status !== 'running') return caught
  const remainingMs = Math.max(0, caught.phaseEndsAt - now)
  return {
    ...accumulate(caught, now),
    status: 'paused',
    remainingMs,
  }
}

export function resumeTimer(state: EngineState, now: number): EngineState {
  if (state.status !== 'paused') return state
  return {
    ...state,
    status: 'running',
    phaseStartedAt: now,
    phaseEndsAt: now + state.remainingMs,
  }
}

export function skipTimer(state: EngineState, now: number): ReduceResult {
  const { state: caught, cues: catchUp } = tickTimer(state, now)
  if (caught.status !== 'running' && caught.status !== 'paused') {
    return { state: caught, cues: catchUp }
  }

  const atSkip =
    caught.status === 'running' ? accumulate(caught, now) : caught
  const next = successor(atSkip.phase, atSkip.set, atSkip.round, atSkip.config)
  const entered = enter(atSkip, next.phase, next.set, next.round, now, [])
  return { state: entered.state, cues: [...catchUp, ...entered.cues] }
}

export function endTimer(state: EngineState, now: number): EngineState {
  const { state: caught } = tickTimer(state, now)
  if (caught.status === 'complete' || caught.status === 'idle') return caught
  const frozen = caught.status === 'running' ? accumulate(caught, now) : caught
  return {
    ...frozen,
    status: 'complete',
    phase: 'complete',
    remainingMs: 0,
    phaseDurationMs: 0,
    finished: false,
    lastCountdownSec: null,
  }
}

function durationMs(config: TimerConfig, phase: Phase): number {
  switch (phase) {
    case 'prepare':
      return config.prepare * 1000
    case 'work':
      return config.work * 1000
    case 'rest':
      return config.rest * 1000
    case 'roundRest':
      return config.roundRest * 1000
    default:
      return 0
  }
}

function successor(
  phase: Phase,
  set: number,
  round: number,
  config: TimerConfig,
): { phase: Phase; set: number; round: number } {
  switch (phase) {
    case 'prepare':
      return { phase: 'work', set: 1, round: 1 }
    case 'work':
      if (set < config.sets) return { phase: 'rest', set, round }
      if (round < config.rounds) return { phase: 'roundRest', set, round }
      return { phase: 'complete', set, round }
    case 'rest':
      return { phase: 'work', set: set + 1, round }
    case 'roundRest':
      return { phase: 'work', set: 1, round: round + 1 }
    default:
      return { phase: 'complete', set, round }
  }
}

function enter(
  state: EngineState,
  phase: Phase,
  set: number,
  round: number,
  at: number,
  cues: TimerCue[],
): ReduceResult {
  if (phase === 'complete') {
    return {
      state: {
        ...state,
        status: 'complete',
        phase: 'complete',
        set,
        round,
        remainingMs: 0,
        phaseDurationMs: 0,
        phaseStartedAt: at,
        phaseEndsAt: at,
        lastCountdownSec: null,
        finished: true,
      },
      cues: [...cues, { kind: 'complete' }],
    }
  }

  const dur = durationMs(state.config, phase)
  if (dur <= 0) {
    const next = successor(phase, set, round, state.config)
    return enter(state, next.phase, next.set, next.round, at, cues)
  }

  const active = phase as ActivePhase
  return {
    state: {
      ...state,
      status: 'running',
      phase: active,
      set,
      round,
      phaseDurationMs: dur,
      phaseStartedAt: at,
      phaseEndsAt: at + dur,
      remainingMs: dur,
      lastCountdownSec: null,
    },
    cues: [...cues, { kind: 'phaseStart', phase: active }],
  }
}

function accumulate(state: EngineState, at: number): EngineState {
  return {
    ...state,
    accumulatedElapsedMs: state.accumulatedElapsedMs + Math.max(0, at - state.phaseStartedAt),
    phaseStartedAt: at,
  }
}

function collectCountdown(
  last: 3 | 2 | 1 | null,
  remainingMs: number,
): { cues: TimerCue[]; last: 3 | 2 | 1 | null } {
  const cues: TimerCue[] = []
  let nextLast = last
  for (const remainingSec of [3, 2, 1] as const) {
    if (remainingMs <= remainingSec * 1000 && remainingMs > 0 && (nextLast === null || nextLast > remainingSec)) {
      cues.push({ kind: 'countdown', remainingSec })
      nextLast = remainingSec
    }
  }
  return { cues, last: nextLast }
}
