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
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 pt-8 text-center">
        <p className="text-lg font-semibold uppercase tracking-[0.2em]">{label}</p>
        {paused && <p className="text-sm font-medium uppercase tracking-wide">Paused</p>}
        <p
          className="font-mono text-[22vw] leading-none font-semibold tabular-nums sm:text-8xl"
          aria-label={`Remaining ${remaining}`}
        >
          {remaining}
        </p>
        <div className="flex gap-8 text-base font-medium">
          <span aria-label={`Round ${snapshot.round} of ${snapshot.rounds}`}>
            Round {snapshot.round}/{snapshot.rounds}
          </span>
          <span aria-label={`Set ${snapshot.set} of ${snapshot.sets}`}>
            Set {snapshot.set}/{snapshot.sets}
          </span>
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
                className="min-h-14 flex-1 rounded-xl bg-white/20 px-4 text-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onEnd}
                className="min-h-14 flex-1 rounded-xl bg-slate-900 px-4 text-lg font-semibold text-white"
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
              className="min-h-16 w-full rounded-xl bg-black/20 px-4 text-2xl font-semibold"
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onSkip}
                className="min-h-14 flex-1 rounded-xl bg-black/15 px-4 text-lg font-semibold"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => setConfirmingEnd(true)}
                className="min-h-14 flex-1 rounded-xl bg-black/15 px-4 text-lg font-semibold"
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
