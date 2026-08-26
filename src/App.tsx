import { useState } from 'react'
import { RunScreen } from './components/RunScreen'
import { SetupScreen } from './components/SetupScreen'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import { DEFAULT_CONFIG, type TimerConfig } from './lib/duration'

function App() {
  const [config, setConfig] = useState<TimerConfig>(DEFAULT_CONFIG)
  const [view, setView] = useState<'setup' | 'run'>('setup')
  const timer = useIntervalTimer()

  if (view === 'run') {
    return (
      <RunScreen
        snapshot={timer.snapshot}
        config={config}
        onPause={timer.pause}
        onResume={timer.resume}
        onSkip={timer.skip}
        onEnd={timer.end}
        onStartAgain={() => timer.start(config)}
        onEdit={() => setView('setup')}
      />
    )
  }

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <header className="px-4 pt-8 pb-2 text-center">
        <h1 className="text-2xl font-semibold">Interval Timer</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
          Set work, rest, sets, and rounds, then start your HIIT workout.
        </p>
      </header>
      <main className="flex flex-col items-center px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <SetupScreen
          initialConfig={config}
          onStart={(next) => {
            setConfig(next)
            timer.start(next)
            setView('run')
          }}
        />
      </main>
    </div>
  )
}

export default App
