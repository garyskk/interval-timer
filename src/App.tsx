import { useEffect, useRef, useState } from 'react'
import { HistoryList } from './components/HistoryList'
import { RunScreen } from './components/RunScreen'
import { SetupScreen } from './components/SetupScreen'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import { playCue, setMuted as setAudioMuted, unlockAudio } from './lib/audio'
import { type TimerConfig } from './lib/duration'
import { forceRefreshApp } from './lib/pwaRefresh'
import {
  addHistoryEntry,
  deleteHistoryEntry,
  loadHistory,
  loadSettings,
  saveSettings,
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
    function onVisibilityChange() {
      if (document.visibilityState === 'visible' && timer.snapshot.status === 'running') {
        unlockAudio()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [timer.snapshot.status])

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
    if (!next) unlockAudio()
  }

  if (view === 'run') {
    return (
      <RunScreen
        snapshot={timer.snapshot}
        config={config}
        muted={muted}
        onToggleMute={toggleMute}
        onPause={timer.pause}
        onResume={() => {
          unlockAudio()
          timer.resume()
        }}
        onSkip={() => {
          unlockAudio()
          timer.skip()
        }}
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
            onUse={(next) => {
              saveSettings(next)
              setConfig(next)
              setView('setup')
            }}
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
            <div className="mt-4 flex w-full max-w-md items-center gap-3">
              <button
                type="button"
                onClick={() => setView('history')}
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-700 px-4 font-medium text-slate-300 hover:bg-slate-800"
              >
                History
              </button>
              <button
                type="button"
                aria-label="Reload app to get the latest version"
                onClick={() => {
                  void forceRefreshApp()
                }}
                className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <path d="M21 3v6h-6" />
                </svg>
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App
