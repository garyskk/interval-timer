import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../src/lib/duration'
import { SETTINGS_KEY, loadSettings, saveSettings } from '../src/lib/storage'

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
