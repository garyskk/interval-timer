export type TimerConfig = {
  prepare: number
  work: number
  rest: number
  sets: number
  rounds: number
  roundRest: number
}

export const DEFAULT_CONFIG: TimerConfig = {
  prepare: 10,
  work: 20,
  rest: 10,
  sets: 8,
  rounds: 1,
  roundRest: 60,
}

export const CONFIG_BOUNDS = {
  prepare: { min: 0, max: 60 },
  work: { min: 1, max: 600 },
  rest: { min: 0, max: 300 },
  sets: { min: 1, max: 99 },
  rounds: { min: 1, max: 99 },
  roundRest: { min: 0, max: 600 },
} as const

export type ConfigKey = keyof TimerConfig

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function clampConfig(config: TimerConfig): TimerConfig {
  return {
    prepare: clamp(config.prepare, CONFIG_BOUNDS.prepare.min, CONFIG_BOUNDS.prepare.max),
    work: clamp(config.work, CONFIG_BOUNDS.work.min, CONFIG_BOUNDS.work.max),
    rest: clamp(config.rest, CONFIG_BOUNDS.rest.min, CONFIG_BOUNDS.rest.max),
    sets: clamp(config.sets, CONFIG_BOUNDS.sets.min, CONFIG_BOUNDS.sets.max),
    rounds: clamp(config.rounds, CONFIG_BOUNDS.rounds.min, CONFIG_BOUNDS.rounds.max),
    roundRest: clamp(config.roundRest, CONFIG_BOUNDS.roundRest.min, CONFIG_BOUNDS.roundRest.max),
  }
}

/** Total workout length in seconds, matching last-set-skips-rest / last-round-skips-round-rest. */
export function estimateDurationSeconds(config: TimerConfig): number {
  const { prepare, work, rest, sets, rounds, roundRest } = config
  const perRound = sets * work + Math.max(0, sets - 1) * rest
  const betweenRounds = Math.max(0, rounds - 1) * roundRest
  return prepare + rounds * perRound + betweenRounds
}

/** Formats a duration in seconds as `mm:ss` (or `h:mm:ss` past an hour). */
export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(clamped / 3600)
  const minutes = Math.floor((clamped % 3600) / 60)
  const seconds = clamped % 60
  const mm = minutes.toString().padStart(2, '0')
  const ss = seconds.toString().padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}
