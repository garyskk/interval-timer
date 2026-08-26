import { DEFAULT_CONFIG, clampConfig, type ConfigKey, type TimerConfig } from './duration'

export const SETTINGS_KEY = 'interval-timer:settings'

const KEYS: ConfigKey[] = ['prepare', 'work', 'rest', 'sets', 'rounds', 'roundRest']

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function parseStoredConfig(value: unknown): TimerConfig {
  if (typeof value !== 'object' || value === null) return DEFAULT_CONFIG
  const raw = value as Record<string, unknown>
  const merged = { ...DEFAULT_CONFIG }
  for (const key of KEYS) {
    merged[key] = finiteNumber(raw[key], DEFAULT_CONFIG[key])
  }
  return clampConfig(merged)
}

export function loadSettings(): TimerConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_CONFIG
    return parseStoredConfig(JSON.parse(raw))
  } catch {
    return DEFAULT_CONFIG
  }
}

export function saveSettings(config: TimerConfig): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(clampConfig(config)))
  } catch {
    // Quota / private browsing — last settings simply won't persist.
  }
}
