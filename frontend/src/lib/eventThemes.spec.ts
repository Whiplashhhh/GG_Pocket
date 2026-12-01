import { describe, expect, it } from 'vitest'

import type { EventTheme } from '@/api/theme'

import { themeForm, themeSettings, themeStatus, type ThemeForm } from './eventThemes'

const SAVED: EventTheme = {
  theme: 'CHRISTMAS',
  enabled: true,
  startsOn: '2026-12-01',
  effects: ['HATS', 'SNOW'],
  activeToday: true,
}

function form(changes: Partial<ThemeForm> = {}): ThemeForm {
  return { ...themeForm(SAVED), ...changes }
}

describe('themeForm', () => {
  it('reads the saved theme, effects in the order of the screen, empty for what is absent', () => {
    expect(themeForm(SAVED)).toEqual({
      enabled: true,
      startsOn: '2026-12-01',
      endsOn: '',
      effects: ['SNOW', 'HATS'],
      message: '',
    })
  })
})

describe('themeSettings', () => {
  it('leaves out the empty dates and message, trims the message', () => {
    expect(themeSettings(form({ startsOn: '', message: '  Ho ho ho  ' }))).toEqual({
      settings: { enabled: true, effects: ['SNOW', 'HATS'], message: 'Ho ho ho' },
    })
    expect(themeSettings(form({ endsOn: '2027-01-06', message: '   ' }))).toEqual({
      settings: {
        enabled: true,
        startsOn: '2026-12-01',
        endsOn: '2027-01-06',
        effects: ['SNOW', 'HATS'],
      },
    })
  })

  it('accepts a single day, refuses an end before the start', () => {
    expect(themeSettings(form({ endsOn: '2026-12-01' }))).toHaveProperty('settings')
    expect(themeSettings(form({ endsOn: '2026-11-30' }))).toEqual({
      errors: { endsOn: { key: 'eventThemes.endsBeforeStart' } },
    })
  })

  it('refuses a message over 140 characters', () => {
    expect(themeSettings(form({ message: 'x'.repeat(140) }))).toHaveProperty('settings')
    expect(themeSettings(form({ message: 'x'.repeat(141) }))).toEqual({
      errors: { message: { key: 'validation.tooLong', params: { max: 140 } } },
    })
  })
})

describe('themeStatus', () => {
  it('tells off, live, scheduled and over apart', () => {
    const today = '2026-11-29'
    expect(themeStatus({ ...SAVED, enabled: false }, today)).toBe('off')
    expect(themeStatus(SAVED, today)).toBe('live')
    expect(themeStatus({ ...SAVED, activeToday: false }, today)).toBe('scheduled')
    expect(themeStatus({ ...SAVED, activeToday: false, startsOn: '2026-11-01' }, today)).toBe(
      'over',
    )
    expect(themeStatus({ enabled: true, activeToday: false }, today)).toBe('over')
  })
})
