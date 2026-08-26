import { useEffect, useRef, useState } from 'react'
import { HistoryList } from './components/HistoryList'
import { RunScreen } from './components/RunScreen'
import { SetupScreen } from './components/SetupScreen'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import { playCue, setMuted as setAudioMuted, unlockAudio } from './lib/audio'
import { type TimerConfig } from './lib/duration'
import {
  addHistoryEntry,
  deleteHistoryEntry,
  loadHistory,
  loadSettings,
  type WorkoutRecord,
} from './lib/storage'
import { setWakeLockDesired } from './lib/wakeLock'

function App() {
  const [config, setConfig] = useState<TimerConfig>(() => loadSettings())
  const [view, setView] = useState<'setup' | 'run' | 'history'>('setup')
  const [muted, setMuted] = useState(false)
  const [history, setHistory] = useState<WorkoutRecord[]>(() => loadHistory())
  const timer = useIntervalTimer({ onCue: playCue })
  const savedCompleteRef = useRef(false)

  useEffect(() => {
    void setWakeLockDesired(timer.snapshot.status === 'running')
  }, [timer.snapshot.status])

  useEffect(() => {
    return () => {
      void setWakeLockDesired(false)
    }
  }, [])

  useEffect(() => {
    if (timer.snapshot.status === 'running') {
      savedCompleteRef.current = false
      return
    }
    if (timer.snapshot.status !== 'complete' || savedCompleteRef.current) return

    savedCompleteRef.current = true
    addHistoryEntry({
      at: new Date().toISOString(),
      elapsedMs: timer.snapshot.elapsedMs,
      finished: timer.snapshot.finished,
      round: timer.snapshot.round,
      set: timer.snapshot.set,
      config,
    })
    setHistory(loadHistory())
  }, [timer.snapshot, config])

  function toggleMute() {
    const next = !muted
    setMuted(next)
    setAudioMuted(next)
  }

  if (view === 'run') {
    return (
      <RunScreen
        snapshot={timer.snapshot}
        config={config}
        muted={muted}
        onToggleMute={toggleMute}
        onPause={timer.pause}
        onResume={timer.resume}
        onSkip={timer.skip}
        onEnd={timer.end}
        onStartAgain={() => {
          unlockAudio()
          timer.start(config)
        }}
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
        {view === 'history' ? (
          <HistoryList
            entries={history}
            onBack={() => setView('setup')}
            onDelete={(id) => setHistory(deleteHistoryEntry(id))}
          />
        ) : (
          <>
            <SetupScreen
              initialConfig={config}
              onStart={(next) => {
                setAudioMuted(muted)
                unlockAudio()
                setConfig(next)
                timer.start(next)
                setView('run')
              }}
            />
            <button
              type="button"
              onClick={() => setView('history')}
              className="mt-4 min-h-12 w-full max-w-md rounded-xl border border-slate-700 px-4 font-medium text-slate-300 hover:bg-slate-800"
            >
              History
            </button>
          </>
        )}
      </main>
    </div>
  )
}

export default App
