import { useLocalStorage, useSessionStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed } from 'vue'

import { THEME_EFFECTS, type ThemeEffect } from '@/api/theme'
import type { SeasonPreview } from '@/lib/season'

/** Private browsing may block storage: the effects then simply follow the club. */
const quiet = { onError: () => undefined }

function parsePreview(raw: string): SeasonPreview | null {
  if (raw === '') return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { theme, effects, message } = value as Record<string, unknown>
    if (theme !== 'CHRISTMAS' || !Array.isArray(effects)) return null
    return {
      theme,
      effects: effects.filter((effect): effect is ThemeEffect =>
        THEME_EFFECTS.includes(effect as ThemeEffect),
      ),
      message: typeof message === 'string' && message !== '' ? message : null,
    }
  } catch {
    return null
  }
}

/**
 * The member's own choices about seasonal themes (D-132), on this device: switch the effects off,
 * close the banner, and for the board, try a theme before showing it to the club (this tab only).
 */
export const useSeasonStore = defineStore('season', () => {
  const effectsStored = useLocalStorage<string>('gg-pocket:season-effects', 'on', quiet)
  const effectsOn = computed<boolean>({
    get: () => effectsStored.value !== 'off',
    set: (on) => {
      effectsStored.value = on ? 'on' : 'off'
    },
  })

  const previewStored = useSessionStorage<string>('gg-pocket:season-preview', '', quiet)
  const preview = computed<SeasonPreview | null>({
    get: () => parsePreview(previewStored.value),
    set: (value) => {
      previewStored.value = value === null ? '' : JSON.stringify(value)
    },
  })

  /** The last banner closed (see bannerId). */
  const dismissedBanner = useLocalStorage<string>('gg-pocket:season-banner', '', quiet)

  return { effectsOn, preview, dismissedBanner }
})
