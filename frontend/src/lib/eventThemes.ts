import type { EventTheme, EventThemeSettings, ThemeEffect } from '@/api/theme'
import { THEME_EFFECTS } from '@/api/theme'

import type { FieldErrors } from './forms'

/** Same limit as the server, counted the same way (UTF-16 units). */
export const THEME_MESSAGE_MAX = 140

/** The board's form for one seasonal theme (D-132); dates as YYYY-MM-DD, '' for none. */
export interface ThemeForm {
  enabled: boolean
  startsOn: string
  endsOn: string
  effects: ThemeEffect[]
  message: string
}

export function themeForm(theme: EventTheme): ThemeForm {
  return {
    enabled: theme.enabled,
    startsOn: theme.startsOn ?? '',
    endsOn: theme.endsOn ?? '',
    effects: THEME_EFFECTS.filter((effect) => theme.effects.includes(effect)),
    message: theme.message ?? '',
  }
}

export function themeSettings(
  form: ThemeForm,
): { settings: EventThemeSettings } | { errors: FieldErrors<'endsOn' | 'message'> } {
  const errors: FieldErrors<'endsOn' | 'message'> = {}
  const message = form.message.trim()
  if (form.startsOn !== '' && form.endsOn !== '' && form.endsOn < form.startsOn) {
    errors.endsOn = { key: 'eventThemes.endsBeforeStart' }
  }
  if (message.length > THEME_MESSAGE_MAX) {
    errors.message = { key: 'validation.tooLong', params: { max: THEME_MESSAGE_MAX } }
  }
  if (Object.keys(errors).length > 0) return { errors }
  return {
    settings: {
      enabled: form.enabled,
      ...(form.startsOn === '' ? {} : { startsOn: form.startsOn }),
      ...(form.endsOn === '' ? {} : { endsOn: form.endsOn }),
      effects: THEME_EFFECTS.filter((effect) => form.effects.includes(effect)),
      ...(message === '' ? {} : { message }),
    },
  }
}

/** What the club sees today, said to the board in one word. */
export type ThemeStatus = 'off' | 'live' | 'scheduled' | 'over'

export function themeStatus(
  theme: Pick<EventTheme, 'enabled' | 'activeToday' | 'startsOn'>,
  today: string,
): ThemeStatus {
  if (!theme.enabled) return 'off'
  if (theme.activeToday) return 'live'
  if (theme.startsOn !== undefined && theme.startsOn > today) return 'scheduled'
  return 'over'
}
