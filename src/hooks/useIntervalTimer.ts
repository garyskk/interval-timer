import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_CONFIG, type TimerConfig } from '../lib/duration'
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
  type TimerCue,
  type TimerSnapshot,
} from '../lib/timerEngine'

const DEFAULT_INTERVAL_MS = 50

export interface UseIntervalTimerOptions {
  now?: () => number
  intervalMs?: number
  onCue?: (cue: TimerCue) => void
}

export interface UseIntervalTimerResult {
  snapshot: TimerSnapshot
  start: (config: TimerConfig) => void
  pause: () => void
  resume: () => void
  skip: () => void
  end: () => void
}

function defaultNow(): number {
  return performance.now()
}

function emitCues(cues: TimerCue[], onCue: ((cue: TimerCue) => void) | undefined) {
  if (!onCue) return
  for (const cue of cues) onCue(cue)
}

export function useIntervalTimer({
  now = defaultNow,
  intervalMs = DEFAULT_INTERVAL_MS,
  onCue,
}: UseIntervalTimerOptions = {}): UseIntervalTimerResult {
  const [state, setState] = useState<EngineState>(() => createIdleState(DEFAULT_CONFIG))
  const nowRef = useRef(now)
  const onCueRef = useRef(onCue)
  nowRef.current = now
  onCueRef.current = onCue

  useEffect(() => {
    if (state.status !== 'running') return

    const id = window.setInterval(() => {
      setState((prev) => {
        const result = tickTimer(prev, nowRef.current())
        emitCues(result.cues, onCueRef.current)
        return result.state
      })
    }, intervalMs)

    return () => window.clearInterval(id)
  }, [state.status, intervalMs])

  const start = useCallback((config: TimerConfig) => {
    setState(() => {
      const result = startTimer(createIdleState(config), nowRef.current())
      emitCues(result.cues, onCueRef.current)
      return result.state
    })
  }, [])

  const pause = useCallback(() => {
    setState((prev) => pauseTimer(prev, nowRef.current()))
  }, [])

  const resume = useCallback(() => {
    setState((prev) => resumeTimer(prev, nowRef.current()))
  }, [])

  const skip = useCallback(() => {
    setState((prev) => {
      const result = skipTimer(prev, nowRef.current())
      emitCues(result.cues, onCueRef.current)
      return result.state
    })
  }, [])

  const end = useCallback(() => {
    setState((prev) => endTimer(prev, nowRef.current()))
  }, [])

  return {
    snapshot: snapshot(state, now()),
    start,
    pause,
    resume,
    skip,
    end,
  }
}
