import { useState } from 'react'
import { SetupScreen } from './components/SetupScreen'
import { DEFAULT_CONFIG, type TimerConfig } from './lib/duration'

function App() {
  const [config, setConfig] = useState<TimerConfig>(DEFAULT_CONFIG)
  const [started, setStarted] = useState(false)

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <header className="px-4 pt-8 pb-2 text-center">
        <h1 className="text-2xl font-semibold">Interval Timer</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
          Set work, rest, sets, and rounds, then start your HIIT workout.
        </p>
      </header>
      <main className="flex flex-col items-center px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {started ? (
          <StartedPlaceholder config={config} onEdit={() => setStarted(false)} />
        ) : (
          <SetupScreen
            initialConfig={config}
            onStart={(next) => {
              setConfig(next)
              setStarted(true)
            }}
          />
        )}
      </main>
    </div>
  )
}

function StartedPlaceholder({
  config,
  onEdit,
}: {
  config: TimerConfig
  onEdit: () => void
}) {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4 text-center">
      <p className="text-lg font-medium text-emerald-400">Ready</p>
      <p className="text-sm text-slate-400">
        {config.sets} sets × {config.rounds} round{config.rounds === 1 ? '' : 's'} — run screen comes
        next.
      </p>
      <button
        type="button"
        onClick={onEdit}
        className="min-h-12 w-full rounded-xl border border-slate-700 px-4 py-3 font-medium text-slate-200 hover:bg-slate-800"
      >
        Edit
      </button>
    </div>
  )
}

export default App
