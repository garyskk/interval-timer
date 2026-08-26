import { useEffect, useState } from 'react'
import { RunScreen } from './components/RunScreen'
import { SetupScreen } from './components/SetupScreen'
import { useIntervalTimer } from './hooks/useIntervalTimer'
import { playCue, setMuted as setAudioMuted, unlockAudio } from './lib/audio'
import { type TimerConfig } from './lib/duration'
import { loadSettings } from './lib/storage'
import { setWakeLockDesired } from './lib/wakeLock'

function App() {
  const [config, setConfig] = useState<TimerConfig>(() => loadSettings())
  const [view, setView] = useState<'setup' | 'run'>('setup')
  const [muted, setMuted] = useState(false)
  const timer = useIntervalTimer({ onCue: playCue })

  useEffect(() => {
    void setWakeLockDesired(timer.snapshot.status === 'running')
  }, [timer.snapshot.status])

  useEffect(() => {
    return () => {
      void setWakeLockDesired(false)
    }
  }, [])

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
      </main>
    </div>
  )
}

export default App
