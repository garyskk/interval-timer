import { formatSeconds, type TimerConfig } from '../lib/duration'

interface CompleteSummaryProps {
  config: TimerConfig
  elapsedMs: number
  finished: boolean
  onStartAgain: () => void
  onEdit: () => void
}

export function CompleteSummary({
  config,
  elapsedMs,
  finished,
  onStartAgain,
  onEdit,
}: CompleteSummaryProps) {
  const elapsed = formatSeconds(Math.floor(elapsedMs / 1000))
  const roundLabel = config.rounds === 1 ? '1 round' : `${config.rounds} rounds`

  return (
    <div
      data-testid="complete-summary"
      className="flex min-h-dvh flex-col bg-slate-800 px-4 py-8 text-slate-100"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-400">
          {finished ? 'Finished' : 'Stopped'}
        </p>
        <p className="font-mono text-6xl tabular-nums" aria-label={`Elapsed ${elapsed}`}>
          {elapsed}
        </p>
        <p className="text-base text-slate-300">
          {config.work}s work · {config.rest}s rest · {config.sets} sets × {roundLabel}
        </p>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onStartAgain}
          className="min-h-14 w-full rounded-xl bg-emerald-600 px-4 py-4 text-lg font-semibold text-white hover:bg-emerald-500"
        >
          Start again
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="min-h-12 w-full rounded-xl border border-slate-600 px-4 py-3 font-medium text-slate-200 hover:bg-slate-700"
        >
          Edit
        </button>
      </div>
    </div>
  )
}
