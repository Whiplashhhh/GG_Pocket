import { usePreferredReducedMotion } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'

import { useCurrentMember } from '@/api/auth'
import { useActiveTheme, type ThemeEffect } from '@/api/theme'
import { NO_SEASON, resolveSeason, type Season } from '@/lib/season'
import { useSeasonStore } from '@/stores/season'

export interface SeasonContext {
  season: ComputedRef<Season>
  /** False with prefers-reduced-motion: no falling snow, no twinkling. */
  motion: ComputedRef<boolean>
}

/** Exported for the gallery and the tests, which show a theme without the server. */
export const SEASON: InjectionKey<SeasonContext> = Symbol('season')

export function staticSeason(season: Season, motion = false): SeasonContext {
  return { season: computed(() => season), motion: computed(() => motion) }
}

/** Once, at the root of the app: the theme of the day, for every component below. */
export function provideSeason(): SeasonContext {
  const member = useCurrentMember()
  const { effectsOn, preview } = storeToRefs(useSeasonStore())
  const active = useActiveTheme(() => member.value !== undefined)
  const reducedMotion = usePreferredReducedMotion()
  const context: SeasonContext = {
    season: computed(() =>
      member.value === undefined
        ? NO_SEASON
        : resolveSeason({
            active: active.data.value,
            preview: preview.value,
            effectsOn: effectsOn.value,
          }),
    ),
    motion: computed(() => reducedMotion.value !== 'reduce'),
  }
  provide(SEASON, context)
  return context
}

const NONE = staticSeason(NO_SEASON)

/** The theme of the day; nothing outside the app (gallery pieces, tests). */
export function useSeason() {
  const context = inject(SEASON, NONE)
  return {
    ...context,
    has: (effect: ThemeEffect) => context.season.value.effects.has(effect),
  }
}
