import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CONFIG,
  clampConfig,
  estimateDurationSeconds,
  formatSeconds,
} from '../src/lib/duration'

describe('estimateDurationSeconds', () => {
  it('matches the default Tabata-style workout (prepare + 8 work/7 rest)', () => {
    expect(estimateDurationSeconds(DEFAULT_CONFIG)).toBe(240)
  })

  it('omits prepare when it is zero', () => {
    expect(estimateDurationSeconds({ ...DEFAULT_CONFIG, prepare: 0 })).toBe(230)
  })

  it('omits intra-set rest when rest is zero', () => {
    expect(estimateDurationSeconds({ ...DEFAULT_CONFIG, rest: 0 })).toBe(170)
  })

  it('adds round rest between rounds, not after the last round', () => {
    expect(estimateDurationSeconds({ ...DEFAULT_CONFIG, rounds: 2 })).toBe(530)
  })

  it('is prepare + work for a single set and single round', () => {
    expect(
      estimateDurationSeconds({
        ...DEFAULT_CONFIG,
        sets: 1,
        rounds: 1,
        rest: 10,
        roundRest: 60,
      }),
    ).toBe(30)
  })

  it('uses round rest between two single-set rounds and skips intra-set rest', () => {
    expect(
      estimateDurationSeconds({
        prepare: 10,
        work: 20,
        rest: 10,
        sets: 1,
        rounds: 2,
        roundRest: 60,
      }),
    ).toBe(110)
  })
})

describe('formatSeconds', () => {
  it('formats under an hour as mm:ss', () => {
    expect(formatSeconds(240)).toBe('04:00')
    expect(formatSeconds(0)).toBe('00:00')
    expect(formatSeconds(65)).toBe('01:05')
  })

  it('formats an hour or more as h:mm:ss', () => {
    expect(formatSeconds(3600)).toBe('1:00:00')
    expect(formatSeconds(3661)).toBe('1:01:01')
  })
})

describe('clampConfig', () => {
  it('clamps each field to its allowed range', () => {
    expect(
      clampConfig({
        prepare: -1,
        work: 0,
        rest: 999,
        sets: 0,
        rounds: 200,
        roundRest: -5,
      }),
    ).toEqual({
      prepare: 0,
      work: 1,
      rest: 300,
      sets: 1,
      rounds: 99,
      roundRest: 0,
    })
  })
})
