import { useState } from 'react'
import { formatSeconds, type TimerConfig } from '../lib/duration'
import type { Phase, TimerSnapshot } from '../lib/timerEngine'
import { CompleteSummary } from './CompleteSummary'

const PHASE_LABEL: Record<Exclude<Phase, 'idle' | 'complete'>, string> = {
  prepare: 'Prepare',
  work: 'Work',
  rest: 'Rest',
  roundRest: 'Round rest',
}

const PHASE_CLASS: Record<Exclude<Phase, 'idle' | 'complete'>, string> = {
  prepare: 'bg-yellow-400 text-slate-900',
  work: 'bg-emerald-500 text-white',
  rest: 'bg-blue-500 text-white',
  roundRest: 'bg-indigo-500 text-white',
}

interface RunScreenProps {
  snapshot: TimerSnapshot
  config: TimerConfig
  onPause: () => void
  onResume: () => void
  onSkip: () => void
  onEnd: () => void
  onStartAgain: () => void
  onEdit: () => void
  muted?: boolean
  onToggleMute?: () => void
}

function formatRemaining(remainingMs: number): string {
  return formatSeconds(Math.ceil(Math.max(0, remainingMs) / 1000))
}

const RING_SIZE = 100
const RING_STROKE = 4
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function phaseProgress(remainingMs: number, phaseDurationMs: number): number {
  if (phaseDurationMs <= 0) return 0
  return Math.min(1, Math.max(0, remainingMs / phaseDurationMs))
}

function PhaseProgressRing({ progress }: { progress: number }) {
  const offset = RING_CIRCUMFERENCE * (1 - progress)
  return (
    <svg
      data-testid="phase-progress"
      data-progress={String(progress)}
      aria-hidden="true"
      viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
    >
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={RING_STROKE}
        className="opacity-25"
      />
      <circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        fill="none"
        stroke="currentColor"
        strokeWidth={RING_STROKE}
        strokeLinecap="round"
        strokeDasharray={RING_CIRCUMFERENCE}
        strokeDashoffset={offset}
        className="opacity-90 transition-[stroke-dashoffset] duration-100 ease-linear"
      />
    </svg>
  )
}

export function RunScreen({
  snapshot,
  config,
  onPause,
  onResume,
  onSkip,
  onEnd,
  onStartAgain,
  onEdit,
  muted = false,
  onToggleMute,
}: RunScreenProps) {
  const [confirmingEnd, setConfirmingEnd] = useState(false)

  if (snapshot.phase === 'complete' || snapshot.status === 'complete') {
    return (
      <CompleteSummary
        config={config}
        elapsedMs={snapshot.elapsedMs}
        finished={snapshot.finished}
        onStartAgain={onStartAgain}
        onEdit={onEdit}
      />
    )
  }

  const phase = snapshot.phase === 'idle' ? 'prepare' : snapshot.phase
  const label = PHASE_LABEL[phase]
  const remaining = formatRemaining(snapshot.remainingMs)
  const paused = snapshot.status === 'paused'
  const progress = phaseProgress(snapshot.remainingMs, snapshot.phaseDurationMs)

  return (
    <div
      data-testid="run-screen"
      className={`flex min-h-dvh flex-col ${PHASE_CLASS[phase]}`}
    >
      {onToggleMute && (
        <div className="flex justify-end px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="min-h-12 min-w-12 rounded-full bg-black/15 px-3 text-sm font-semibold"
          >
            {muted ? 'Muted' : 'Sound'}
          </button>
        </div>
      )}
      <div className="flex flex-1 flex-col items-center justify-center px-4 pt-8 text-center">
        <div className="relative mx-auto aspect-square w-[min(86vw,24rem)]">
          <PhaseProgressRing progress={progress} />
          <div className="absolute inset-[12%] flex flex-col items-center justify-center gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] sm:text-base">{label}</p>
            {paused && (
              <p className="text-xs font-medium uppercase tracking-wide sm:text-sm">Paused</p>
            )}
            <p
              className="font-mono text-[16vw] leading-none font-semibold tabular-nums sm:text-6xl"
              aria-label={`Remaining ${remaining}`}
            >
              {remaining}
            </p>
            <div className="flex gap-4 text-sm font-medium sm:gap-6 sm:text-base">
              <span aria-label={`Round ${snapshot.round} of ${snapshot.rounds}`}>
                Round {snapshot.round}/{snapshot.rounds}
              </span>
              <span aria-label={`Set ${snapshot.set} of ${snapshot.sets}`}>
                Set {snapshot.set}/{snapshot.sets}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {confirmingEnd ? (
          <div
            role="dialog"
            aria-labelledby="end-workout-title"
            className="rounded-xl bg-black/20 p-4"
          >
            <h2 id="end-workout-title" className="mb-3 text-center text-lg font-semibold">
              End workout?
            </h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmingEnd(false)}
                className="min-h-16 flex-1 rounded-xl bg-white/20 px-4 text-xl font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onEnd}
                className="min-h-16 flex-1 rounded-xl bg-slate-900 px-4 text-xl font-semibold text-white"
              >
                End now
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={paused ? onResume : onPause}
              className="min-h-20 w-full rounded-xl bg-black/20 px-4 text-3xl font-semibold"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onSkip}
                className="min-h-16 flex-1 rounded-xl bg-black/15 px-4 text-xl font-semibold"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => setConfirmingEnd(true)}
                className="min-h-16 flex-1 rounded-xl bg-black/15 px-4 text-xl font-semibold"
              >
                End
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
