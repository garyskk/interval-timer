import { useState } from 'react'
import {
  CONFIG_BOUNDS,
  DEFAULT_CONFIG,
  type ConfigKey,
  type TimerConfig,
  clampConfig,
  estimateDurationSeconds,
  formatSeconds,
} from '../lib/duration'
import { saveSettings } from '../lib/storage'

const FIELDS: {
  key: ConfigKey
  label: string
  unit: 'seconds' | 'count'
}[] = [
  { key: 'prepare', label: 'Prepare', unit: 'seconds' },
  { key: 'work', label: 'Work', unit: 'seconds' },
  { key: 'rest', label: 'Rest', unit: 'seconds' },
  { key: 'sets', label: 'Sets', unit: 'count' },
  { key: 'rounds', label: 'Rounds', unit: 'count' },
  { key: 'roundRest', label: 'Round rest', unit: 'seconds' },
]

interface SetupScreenProps {
  onStart: (config: TimerConfig) => void
  initialConfig?: TimerConfig
}

export function SetupScreen({ onStart, initialConfig = DEFAULT_CONFIG }: SetupScreenProps) {
  const [config, setConfig] = useState<TimerConfig>(() => clampConfig(initialConfig))
  const estimate = formatSeconds(estimateDurationSeconds(config))

  function step(key: ConfigKey, delta: number) {
    setConfig((current) => {
      const next = clampConfig({ ...current, [key]: current[key] + delta })
      saveSettings(next)
      return next
    })
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-400">Total</p>
        <p
          className="font-mono text-5xl tabular-nums text-emerald-400"
          aria-label={`Estimated duration ${estimate}`}
        >
          {estimate}
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {FIELDS.map(({ key, label, unit }) => {
          const bounds = CONFIG_BOUNDS[key]
          const value = config[key]
          const display = unit === 'seconds' ? `${value}s` : String(value)
          return (
            <li
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3"
            >
              <span className="text-base font-medium text-slate-200">{label}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Decrease ${label.toLowerCase()}`}
                  disabled={value <= bounds.min}
                  onClick={() => step(key, unit === 'seconds' ? -5 : -1)}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-2xl text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span
                  className="w-16 text-center font-mono text-xl tabular-nums text-slate-50"
                  aria-label={`${label} value`}
                >
                  {display}
                </span>
                <button
                  type="button"
                  aria-label={`Increase ${label.toLowerCase()}`}
                  disabled={value >= bounds.max}
                  onClick={() => step(key, unit === 'seconds' ? 5 : 1)}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-2xl text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={() => {
          saveSettings(config)
          onStart(config)
        }}
        className="min-h-14 w-full rounded-xl bg-emerald-600 px-4 py-4 text-lg font-semibold text-white hover:bg-emerald-500"
      >
        Start
      </button>
    </div>
  )
}
