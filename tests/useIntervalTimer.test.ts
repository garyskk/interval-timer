import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useIntervalTimer } from '../src/hooks/useIntervalTimer'
import type { TimerConfig } from '../src/lib/duration'

const config: TimerConfig = {
  prepare: 10,
  work: 20,
  rest: 0,
  sets: 1,
  rounds: 1,
  roundRest: 0,
}

describe('useIntervalTimer', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts a run and reduces remaining on interval ticks', () => {
    vi.useFakeTimers()
    let now = 0
    const { result } = renderHook(() => useIntervalTimer({ now: () => now, intervalMs: 100 }))

    expect(result.current.snapshot.status).toBe('idle')

    act(() => {
      result.current.start(config)
    })
    expect(result.current.snapshot.phase).toBe('prepare')
    expect(result.current.snapshot.remainingMs).toBe(10_000)

    now = 100
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current.snapshot.remainingMs).toBe(9_900)
  })

  it('pause freezes remaining across clock advances until resume', () => {
    vi.useFakeTimers()
    let now = 0
    const { result } = renderHook(() => useIntervalTimer({ now: () => now, intervalMs: 100 }))

    act(() => {
      result.current.start(config)
    })
    now = 2_000
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current.snapshot.remainingMs).toBe(8_000)

    act(() => {
      result.current.pause()
    })
    expect(result.current.snapshot.status).toBe('paused')

    now = 20_000
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current.snapshot.status).toBe('paused')
    expect(result.current.snapshot.remainingMs).toBe(8_000)

    act(() => {
      result.current.resume()
    })
    expect(result.current.snapshot.status).toBe('running')
    expect(result.current.snapshot.remainingMs).toBe(8_000)
  })
})
