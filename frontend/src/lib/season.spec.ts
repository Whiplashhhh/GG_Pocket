import { describe, expect, it } from 'vitest'

import { NO_SEASON, bannerId, resolveSeason, snowflakes } from './season'

const CHRISTMAS = {
  theme: 'CHRISTMAS' as const,
  effects: ['SNOW' as const, 'HATS' as const],
  message: 'Ho ho ho',
}

describe('resolveSeason', () => {
  it('shows the theme of the club', () => {
    const season = resolveSeason({ active: CHRISTMAS, preview: null, effectsOn: true })
    expect(season.theme).toBe('CHRISTMAS')
    expect([...season.effects]).toEqual(['SNOW', 'HATS'])
    expect(season.message).toBe('Ho ho ho')
  })

  it('shows nothing without a theme today, or when the member switched the effects off', () => {
    expect(resolveSeason({ active: { effects: [] }, preview: null, effectsOn: true })).toBe(
      NO_SEASON,
    )
    expect(resolveSeason({ active: undefined, preview: null, effectsOn: true })).toBe(NO_SEASON)
    expect(resolveSeason({ active: CHRISTMAS, preview: null, effectsOn: false })).toBe(NO_SEASON)
  })

  it('lets the board try a theme on its device, whatever the club and the switch say', () => {
    const preview = { theme: 'CHRISTMAS' as const, effects: ['LIGHTS' as const], message: null }
    for (const effectsOn of [true, false]) {
      const season = resolveSeason({ active: undefined, preview, effectsOn })
      expect([...season.effects]).toEqual(['LIGHTS'])
      expect(season.message).toBeNull()
    }
  })
})

describe('bannerId', () => {
  it('changes with the message, so a new one comes back', () => {
    const before = resolveSeason({ active: CHRISTMAS, preview: null, effectsOn: true })
    const after = resolveSeason({
      active: { ...CHRISTMAS, message: 'La salle rouvre le 2' },
      preview: null,
      effectsOn: true,
    })
    expect(bannerId(before)).not.toBe(bannerId(after))
    expect(bannerId(before)).toBe('CHRISTMAS:Ho ho ho')
  })
})

describe('snowflakes', () => {
  it('draws the same flakes every time, spread over the whole width', () => {
    const flakes = snowflakes(20)
    expect(snowflakes(20)).toEqual(flakes)
    expect(flakes).toHaveLength(20)
    flakes.forEach((flake, index) => {
      expect(flake.left).toBeGreaterThanOrEqual((index / 20) * 100)
      expect(flake.left).toBeLessThanOrEqual(((index + 1) / 20) * 100)
      expect(flake.delay).toBeLessThanOrEqual(0)
      expect(-flake.delay).toBeLessThanOrEqual(flake.duration)
      expect(flake.opacity).toBeGreaterThan(0.5)
      expect(flake.opacity).toBeLessThan(1)
    })
    expect(flakes.some((flake) => flake.crystal)).toBe(true)
    expect(flakes.some((flake) => !flake.crystal)).toBe(true)
  })
})
