import { beforeEach, describe, expect, it, vi } from 'vitest'

const start = vi.fn()
const stop = vi.fn()
const resume = vi.fn().mockResolvedValue(undefined)
const frequencies: number[] = []

class MockAudioContext {
  currentTime = 0
  state: 'running' | 'suspended' = 'running'
  destination = {}
  resume = resume

  createOscillator() {
    const frequency = { value: 0 }
    return {
      type: 'sine' as OscillatorType,
      frequency,
      connect: vi.fn(() => {
        frequencies.push(frequency.value)
      }),
      start,
      stop,
    }
  }

  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }
  }
}

function SuspendedAudioContext() {
  return class extends MockAudioContext {
    state: 'running' | 'suspended' = 'suspended'
  }
}

beforeEach(() => {
  vi.resetModules()
  start.mockClear()
  stop.mockClear()
  resume.mockClear()
  resume.mockResolvedValue(undefined)
  frequencies.length = 0
  ;(window as unknown as { AudioContext: unknown }).AudioContext = MockAudioContext
})

describe('audio', () => {
  it('does nothing when AudioContext is unavailable', async () => {
    ;(window as unknown as { AudioContext: unknown }).AudioContext = undefined
    const { playCue, unlockAudio } = await import('../src/lib/audio')
    expect(() => playCue({ kind: 'complete' })).not.toThrow()
    expect(() => unlockAudio()).not.toThrow()
    expect(start).not.toHaveBeenCalled()
  })

  it('plays distinct frequencies for work, rest, round rest, and countdown', async () => {
    const { playCue, TONES } = await import('../src/lib/audio')

    playCue({ kind: 'phaseStart', phase: 'work' })
    playCue({ kind: 'phaseStart', phase: 'rest' })
    playCue({ kind: 'phaseStart', phase: 'roundRest' })
    playCue({ kind: 'countdown', remainingSec: 3 })

    expect(frequencies).toEqual([TONES.work, TONES.rest, TONES.roundRest, TONES.countdown])
    expect(new Set(frequencies).size).toBe(4)
  })

  it('plays two notes for complete', async () => {
    const { playCue, TONES } = await import('../src/lib/audio')
    playCue({ kind: 'complete' })
    expect(frequencies).toEqual([...TONES.complete])
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('does not start oscillators when muted', async () => {
    const { playCue, setMuted } = await import('../src/lib/audio')
    setMuted(true)
    playCue({ kind: 'phaseStart', phase: 'work' })
    expect(start).not.toHaveBeenCalled()
  })

  it('resumes a suspended audio context on unlock', async () => {
    ;(window as unknown as { AudioContext: unknown }).AudioContext = SuspendedAudioContext()
    const { unlockAudio } = await import('../src/lib/audio')
    unlockAudio()
    expect(resume).toHaveBeenCalledTimes(1)
  })

  it('resumes a suspended context then plays the cue', async () => {
    ;(window as unknown as { AudioContext: unknown }).AudioContext = SuspendedAudioContext()
    resume.mockImplementation(async function (this: { state: string }) {
      this.state = 'running'
    })
    const { playCue, TONES } = await import('../src/lib/audio')

    playCue({ kind: 'phaseStart', phase: 'work' })
    expect(resume).toHaveBeenCalledTimes(1)
    expect(start).not.toHaveBeenCalled()

    await vi.waitFor(() => {
      expect(start).toHaveBeenCalledTimes(1)
    })
    expect(frequencies).toEqual([TONES.work])
  })

  it('does not play after resume if muted meanwhile', async () => {
    ;(window as unknown as { AudioContext: unknown }).AudioContext = SuspendedAudioContext()
    let resolveResume!: () => void
    resume.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveResume = resolve
        }),
    )
    const { playCue, setMuted } = await import('../src/lib/audio')

    playCue({ kind: 'phaseStart', phase: 'work' })
    setMuted(true)
    resolveResume()
    await Promise.resolve()

    expect(start).not.toHaveBeenCalled()
  })
})
