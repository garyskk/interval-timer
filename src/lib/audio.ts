import type { TimerCue } from './timerEngine'

type AudioContextConstructor = typeof AudioContext

export const TONES = {
  prepare: 660,
  work: 880,
  rest: 440,
  roundRest: 330,
  countdown: 1200,
  complete: [523, 784] as const,
} as const

let muted = false
let audioContext: AudioContext | null = null

function getConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext ??
    null
  )
}

function getAudioContext(): AudioContext | null {
  const Ctor = getConstructor()
  if (!Ctor) return null
  audioContext ??= new Ctor()
  return audioContext
}

export function setMuted(next: boolean): void {
  muted = next
}

export function isMuted(): boolean {
  return muted
}

/** Resume a suspended AudioContext from a user gesture. Does not touch the media session. */
export function unlockAudio(): void {
  const ctx = getAudioContext()
  if (ctx && ctx.state !== 'running') {
    void ctx.resume()
  }
}

export function playCue(cue: TimerCue): void {
  if (muted) return
  const ctx = getAudioContext()
  if (!ctx) return

  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      if (muted) return
      const live = getAudioContext()
      if (!live || live.state === 'suspended') return
      playCueNow(live, cue)
    })
    return
  }

  playCueNow(ctx, cue)
}

function playCueNow(ctx: AudioContext, cue: TimerCue): void {
  switch (cue.kind) {
    case 'countdown':
      beep(ctx, TONES.countdown, 0, 0.12)
      break
    case 'phaseStart':
      beep(ctx, toneForPhase(cue.phase), 0, 0.22)
      break
    case 'complete':
      beep(ctx, TONES.complete[0], 0, 0.18)
      beep(ctx, TONES.complete[1], 0.16, 0.28)
      break
  }
}

function toneForPhase(phase: 'prepare' | 'work' | 'rest' | 'roundRest'): number {
  return TONES[phase]
}

function beep(ctx: AudioContext, frequency: number, offsetSec: number, durationSec: number): void {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency

  const startAt = ctx.currentTime + offsetSec
  gain.gain.setValueAtTime(0.0001, startAt)
  gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec)

  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + durationSec + 0.02)
}
