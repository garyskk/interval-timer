import { DEFAULT_CONFIG, clampConfig, type ConfigKey, type TimerConfig } from './duration'

export const SETTINGS_KEY = 'interval-timer:settings'
export const HISTORY_KEY = 'interval-timer:history'
const MAX_HISTORY = 100

export type WorkoutRecord = {
  id: string
  at: string
  elapsedMs: number
  finished: boolean
  round: number
  set: number
  config: TimerConfig
}

export type NewWorkoutRecord = Omit<WorkoutRecord, 'id'>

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

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `workout-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function parseRecord(value: unknown): WorkoutRecord | null {
  if (typeof value !== 'object' || value === null) return null
  const raw = value as Record<string, unknown>
  if (typeof raw.id !== 'string' || raw.id.length === 0) return null
  if (typeof raw.at !== 'string' || raw.at.length === 0) return null
  if (typeof raw.elapsedMs !== 'number' || !Number.isFinite(raw.elapsedMs)) return null
  if (typeof raw.finished !== 'boolean') return null
  if (typeof raw.round !== 'number' || !Number.isFinite(raw.round)) return null
  if (typeof raw.set !== 'number' || !Number.isFinite(raw.set)) return null

  return {
    id: raw.id,
    at: raw.at,
    elapsedMs: Math.max(0, Math.round(raw.elapsedMs)),
    finished: raw.finished,
    round: Math.max(1, Math.round(raw.round)),
    set: Math.max(1, Math.round(raw.set)),
    config: parseStoredConfig(raw.config),
  }
}

export function loadHistory(): WorkoutRecord[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(parseRecord).filter((entry): entry is WorkoutRecord => entry !== null)
  } catch {
    return []
  }
}

function writeHistory(entries: WorkoutRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries))
  } catch {
    // Quota / private browsing — history simply won't persist.
  }
}

export function addHistoryEntry(entry: NewWorkoutRecord): WorkoutRecord {
  const record: WorkoutRecord = { ...entry, id: newId() }
  const history = [record, ...loadHistory()].slice(0, MAX_HISTORY)
  writeHistory(history)
  return record
}

export function deleteHistoryEntry(id: string): WorkoutRecord[] {
  const history = loadHistory().filter((entry) => entry.id !== id)
  writeHistory(history)
  return history
}

