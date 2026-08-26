import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../src/lib/duration'
import {
  HISTORY_KEY,
  SETTINGS_KEY,
  addHistoryEntry,
  deleteHistoryEntry,
  loadHistory,
  loadSettings,
  saveSettings,
} from '../src/lib/storage'

const custom = {
  prepare: 5,
  work: 45,
  rest: 15,
  sets: 6,
  rounds: 3,
  roundRest: 30,
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('loadSettings / saveSettings', () => {
  it('returns the default config when nothing is stored', () => {
    expect(loadSettings()).toEqual(DEFAULT_CONFIG)
  })

  it('round-trips a saved config', () => {
    saveSettings(custom)
    expect(loadSettings()).toEqual(custom)
  })

  it('falls back to defaults for corrupted JSON', () => {
    window.localStorage.setItem(SETTINGS_KEY, 'not json')
    expect(loadSettings()).toEqual(DEFAULT_CONFIG)
  })

  it('falls back to defaults for a non-object payload', () => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(42))
    expect(loadSettings()).toEqual(DEFAULT_CONFIG)
  })

  it('fills missing fields from defaults and clamps out-of-range values', () => {
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ work: 999, rest: 'nope', sets: 4 }),
    )
    expect(loadSettings()).toEqual({
      ...DEFAULT_CONFIG,
      work: 600,
      sets: 4,
    })
  })

  it('swallows storage write failures', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => saveSettings(custom)).not.toThrow()
    setItem.mockRestore()
  })
})

describe('workout history', () => {
  const sample = {
    at: '2026-08-26T12:00:00.000Z',
    elapsedMs: 240_000,
    finished: true,
    round: 1,
    set: 8,
    config: DEFAULT_CONFIG,
  }

  it('returns an empty list when nothing is stored', () => {
    expect(loadHistory()).toEqual([])
  })

  it('prepends new entries (newest first) and round-trips', () => {
    const first = addHistoryEntry({ ...sample, elapsedMs: 10_000 })
    const second = addHistoryEntry({ ...sample, finished: false, elapsedMs: 5_000 })
    const history = loadHistory()
    expect(history).toHaveLength(2)
    expect(history[0].id).toBe(second.id)
    expect(history[1].id).toBe(first.id)
    expect(history[0].finished).toBe(false)
    expect(history[1].elapsedMs).toBe(10_000)
  })

  it('deletes an entry by id', () => {
    const kept = addHistoryEntry(sample)
    const removed = addHistoryEntry({ ...sample, finished: false })
    expect(deleteHistoryEntry(removed.id).map((entry) => entry.id)).toEqual([kept.id])
    expect(loadHistory()).toHaveLength(1)
  })

  it('returns an empty list for corrupted JSON', () => {
    window.localStorage.setItem(HISTORY_KEY, 'not json')
    expect(loadHistory()).toEqual([])
  })

  it('skips malformed entries and still loads valid ones', () => {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        { id: 'bad' },
        {
          id: 'ok',
          at: '2026-08-26T12:00:00.000Z',
          elapsedMs: 1500,
          finished: false,
          round: 1,
          set: 2,
          config: custom,
        },
      ]),
    )
    expect(loadHistory()).toEqual([
      {
        id: 'ok',
        at: '2026-08-26T12:00:00.000Z',
        elapsedMs: 1500,
        finished: false,
        round: 1,
        set: 2,
        config: custom,
      },
    ])
  })
})
