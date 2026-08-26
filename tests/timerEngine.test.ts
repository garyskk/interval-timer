import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, type TimerConfig } from '../src/lib/duration'
import {
  createIdleState,
  endTimer,
  pauseTimer,
  resumeTimer,
  skipTimer,
  snapshot,
  startTimer,
  tickTimer,
  type EngineState,
  type ReduceResult,
} from '../src/lib/timerEngine'

const tiny: TimerConfig = {
  prepare: 10,
  work: 20,
  rest: 10,
  sets: 2,
  rounds: 2,
  roundRest: 5,
}

function session(config: TimerConfig = tiny) {
  let now = 0
  let state: EngineState = createIdleState(config)

  function apply(result: ReduceResult): ReduceResult {
    state = result.state
    return result
  }

  return {
    snap: () => snapshot(state, now),
    start: () => apply(startTimer(state, now)),
    advance: (ms: number) => {
      now += ms
      return apply(tickTimer(state, now))
    },
    pause: () => {
      state = pauseTimer(state, now)
      return snapshot(state, now)
    },
    resume: () => {
      state = resumeTimer(state, now)
      return snapshot(state, now)
    },
    skip: () => apply(skipTimer(state, now)),
    end: () => {
      state = endTimer(state, now)
      return snapshot(state, now)
    },
  }
}

describe('timerEngine phase order', () => {
  it.each([
    {
      name: 'tiny two-set two-round workout',
      config: tiny,
      steps: [
        { at: 0, phase: 'prepare', round: 1, set: 1, remainingMs: 10_000 },
        { at: 10_000, phase: 'work', round: 1, set: 1, remainingMs: 20_000 },
        { at: 30_000, phase: 'rest', round: 1, set: 1, remainingMs: 10_000 },
        { at: 40_000, phase: 'work', round: 1, set: 2, remainingMs: 20_000 },
        { at: 60_000, phase: 'roundRest', round: 1, set: 2, remainingMs: 5_000 },
        { at: 65_000, phase: 'work', round: 2, set: 1, remainingMs: 20_000 },
        { at: 85_000, phase: 'rest', round: 2, set: 1, remainingMs: 10_000 },
        { at: 95_000, phase: 'work', round: 2, set: 2, remainingMs: 20_000 },
        { at: 115_000, phase: 'complete', round: 2, set: 2, remainingMs: 0, finished: true },
      ],
    },
    {
      name: 'zero prepare skips to work',
      config: { ...tiny, prepare: 0, sets: 1, rounds: 1 },
      steps: [
        { at: 0, phase: 'work', round: 1, set: 1, remainingMs: 20_000 },
        { at: 20_000, phase: 'complete', round: 1, set: 1, remainingMs: 0, finished: true },
      ],
    },
    {
      name: 'zero rest skips to the next work set',
      config: { ...tiny, rest: 0, rounds: 1, roundRest: 0 },
      steps: [
        { at: 0, phase: 'prepare', round: 1, set: 1, remainingMs: 10_000 },
        { at: 10_000, phase: 'work', round: 1, set: 1, remainingMs: 20_000 },
        { at: 30_000, phase: 'work', round: 1, set: 2, remainingMs: 20_000 },
        { at: 50_000, phase: 'complete', round: 1, set: 2, remainingMs: 0, finished: true },
      ],
    },
    {
      name: 'last set of a round uses round rest instead of rest',
      config: { prepare: 0, work: 5, rest: 3, sets: 2, rounds: 2, roundRest: 4 },
      steps: [
        { at: 0, phase: 'work', round: 1, set: 1, remainingMs: 5_000 },
        { at: 5_000, phase: 'rest', round: 1, set: 1, remainingMs: 3_000 },
        { at: 8_000, phase: 'work', round: 1, set: 2, remainingMs: 5_000 },
        { at: 13_000, phase: 'roundRest', round: 1, set: 2, remainingMs: 4_000 },
        { at: 17_000, phase: 'work', round: 2, set: 1, remainingMs: 5_000 },
      ],
    },
    {
      name: 'last round skips round rest and completes',
      config: { prepare: 0, work: 5, rest: 0, sets: 1, rounds: 2, roundRest: 60 },
      steps: [
        { at: 0, phase: 'work', round: 1, set: 1, remainingMs: 5_000 },
        { at: 5_000, phase: 'roundRest', round: 1, set: 1, remainingMs: 60_000 },
        { at: 65_000, phase: 'work', round: 2, set: 1, remainingMs: 5_000 },
        { at: 70_000, phase: 'complete', round: 2, set: 1, remainingMs: 0, finished: true },
      ],
    },
    {
      name: 'zero round rest goes straight to the next round',
      config: { prepare: 0, work: 5, rest: 0, sets: 1, rounds: 2, roundRest: 0 },
      steps: [
        { at: 0, phase: 'work', round: 1, set: 1, remainingMs: 5_000 },
        { at: 5_000, phase: 'work', round: 2, set: 1, remainingMs: 5_000 },
        { at: 10_000, phase: 'complete', round: 2, set: 1, remainingMs: 0, finished: true },
      ],
    },
  ] as const)('$name', ({ config, steps }) => {
    const s = session(config)
    s.start()
    let cursor = 0
    for (const step of steps) {
      if (step.at > cursor) s.advance(step.at - cursor)
      cursor = step.at
      const snap = s.snap()
      expect(snap.phase, `t=${step.at}`).toBe(step.phase)
      expect(snap.round, `t=${step.at}`).toBe(step.round)
      expect(snap.set, `t=${step.at}`).toBe(step.set)
      expect(snap.remainingMs, `t=${step.at}`).toBe(step.remainingMs)
      if ('finished' in step && step.finished) {
        expect(snap.status).toBe('complete')
        expect(snap.finished).toBe(true)
      }
    }
  })

  it('starts idle before startTimer', () => {
    const snap = snapshot(createIdleState(DEFAULT_CONFIG), 0)
    expect(snap.status).toBe('idle')
    expect(snap.phase).toBe('idle')
    expect(snap.remainingMs).toBe(0)
    expect(snap.elapsedMs).toBe(0)
  })
})

describe('timerEngine skip / pause / end', () => {
  it('skip jumps to the next phase immediately', () => {
    const s = session({ prepare: 10, work: 20, rest: 0, sets: 1, rounds: 1, roundRest: 0 })
    s.start()
    expect(s.snap().phase).toBe('prepare')
    s.skip()
    expect(s.snap().phase).toBe('work')
    expect(s.snap().remainingMs).toBe(20_000)
    s.skip()
    expect(s.snap().phase).toBe('complete')
    expect(s.snap().finished).toBe(true)
  })

  it('pause freezes remaining and elapsed while the clock keeps moving', () => {
    const s = session({ prepare: 10, work: 20, rest: 0, sets: 1, rounds: 1, roundRest: 0 })
    s.start()
    s.advance(3_000)
    expect(s.snap().remainingMs).toBe(7_000)
    expect(s.snap().elapsedMs).toBe(3_000)
    expect(s.snap().status).toBe('running')

    s.pause()
    expect(s.snap().status).toBe('paused')
    expect(s.snap().phase).toBe('prepare')
    expect(s.snap().remainingMs).toBe(7_000)

    s.advance(50_000)
    expect(s.snap().status).toBe('paused')
    expect(s.snap().remainingMs).toBe(7_000)
    expect(s.snap().elapsedMs).toBe(3_000)

    s.resume()
    expect(s.snap().status).toBe('running')
    expect(s.snap().remainingMs).toBe(7_000)

    s.advance(7_000)
    expect(s.snap().phase).toBe('work')
    expect(s.snap().elapsedMs).toBe(10_000)
  })

  it('end abandons the run without marking it finished', () => {
    const s = session()
    s.start()
    s.advance(1_000)
    const snap = s.end()
    expect(snap.status).toBe('complete')
    expect(snap.finished).toBe(false)
    expect(snap.elapsedMs).toBe(1_000)
    expect(snap.phase).toBe('complete')
  })

  it('catch-up tick skips whole phases when the clock jumps', () => {
    const s = session({ prepare: 10, work: 20, rest: 0, sets: 1, rounds: 1, roundRest: 0 })
    s.start()
    s.advance(30_000)
    expect(s.snap().phase).toBe('complete')
    expect(s.snap().finished).toBe(true)
    expect(s.snap().elapsedMs).toBe(30_000)
  })
})

describe('timerEngine cues', () => {
  it('emits phaseStart on start and countdown in the last three seconds', () => {
    const s = session({ prepare: 5, work: 20, rest: 0, sets: 1, rounds: 1, roundRest: 0 })
    const started = s.start()
    expect(started.cues).toEqual([{ kind: 'phaseStart', phase: 'prepare' }])

    const atThree = s.advance(2_000)
    expect(atThree.cues).toEqual([{ kind: 'countdown', remainingSec: 3 }])

    const atTwo = s.advance(1_000)
    expect(atTwo.cues).toEqual([{ kind: 'countdown', remainingSec: 2 }])

    const atOne = s.advance(1_000)
    expect(atOne.cues).toEqual([{ kind: 'countdown', remainingSec: 1 }])

    const donePrepare = s.advance(1_000)
    expect(donePrepare.cues).toContainEqual({ kind: 'phaseStart', phase: 'work' })
  })

  it('emits complete when the last work interval finishes', () => {
    const s = session({ prepare: 0, work: 5, rest: 0, sets: 1, rounds: 1, roundRest: 0 })
    s.start()
    const result = s.advance(5_000)
    expect(result.state.status).toBe('complete')
    expect(result.cues).toContainEqual({ kind: 'complete' })
  })
})
