import { formatSeconds, type TimerConfig } from '../lib/duration'
import type { WorkoutRecord } from '../lib/storage'

interface HistoryListProps {
  entries: WorkoutRecord[]
  onDelete: (id: string) => void
  onBack: () => void
  onUse: (config: TimerConfig) => void
}

function formatWhen(at: string): string {
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return at
  return date.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })
}

export function HistoryList({ entries, onDelete, onBack, onUse }: HistoryListProps) {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">History</h2>
        <button
          type="button"
          onClick={onBack}
          className="min-h-12 rounded-xl border border-slate-700 px-4 font-medium text-slate-200 hover:bg-slate-800"
        >
          Back
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-8 text-center text-slate-400">
          No workouts yet
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {entries.map((entry) => {
            const elapsed = formatSeconds(Math.floor(entry.elapsedMs / 1000))
            return (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-emerald-400">
                    {entry.finished ? 'Finished' : 'Stopped'}
                  </p>
                  <p className="text-xs text-slate-400">{formatWhen(entry.at)}</p>
                  <p className="mt-1 font-mono text-lg tabular-nums text-slate-100">{elapsed}</p>
                  <p className="text-xs text-slate-400">
                    Round {entry.round}/{entry.config.rounds} · Set {entry.set}/{entry.config.sets}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {entry.config.work}s work · {entry.config.rest}s rest · {entry.config.sets}×
                    {entry.config.rounds}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  <button
                    type="button"
                    aria-label="Use this program"
                    onClick={() => onUse(entry.config)}
                    className="min-h-12 rounded-xl border border-emerald-800 px-3 text-sm font-medium text-emerald-300 hover:bg-emerald-950"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    aria-label="Delete workout"
                    onClick={() => onDelete(entry.id)}
                    className="min-h-12 rounded-xl border border-slate-700 px-3 text-sm font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Delete
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
