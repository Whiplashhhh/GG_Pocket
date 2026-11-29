import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toValue, type MaybeRefOrGetter } from 'vue'

import { AUDIT_KEY } from './admin'
import { api } from './client'
import { request } from './request'
import type { components } from './schema'

/** Seasonal themes (D-132): the board switches one on, every member's app shows its effects. */
export type ActiveTheme = components['schemas']['ActiveTheme']
export type EventTheme = components['schemas']['EventTheme']
export type EventThemeSettings = components['schemas']['EventThemeSettings']
export type ThemeEffect = ActiveTheme['effects'][number]
export type ThemeCode = EventTheme['theme']

/** In the order the board reads them. */
export const THEME_EFFECTS: readonly ThemeEffect[] = [
  'SNOW',
  'HATS',
  'LIGHTS',
  'BANNER',
  'CELEBRATION',
]

export const ACTIVE_THEME_KEY = ['club', 'theme'] as const
export const EVENT_THEMES_KEY = ['admin', 'themes'] as const

/** The theme of the day; read once in a while, it changes a few times a year. */
export function useActiveTheme(enabled: MaybeRefOrGetter<boolean>) {
  return useQuery({
    queryKey: ACTIVE_THEME_KEY,
    queryFn: ({ signal }) => request(api.GET('/api/v1/club/theme', { signal })),
    enabled: () => toValue(enabled),
    staleTime: 10 * 60_000,
  })
}

export function useEventThemes() {
  return useQuery({
    queryKey: EVENT_THEMES_KEY,
    queryFn: ({ signal }) => request(api.GET('/api/v1/admin/themes', { signal })),
  })
}

export function useUpdateEventTheme() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ theme, settings }: { theme: ThemeCode; settings: EventThemeSettings }) =>
      request(
        api.PUT('/api/v1/admin/themes/{theme}', {
          params: { path: { theme } },
          body: settings,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: EVENT_THEMES_KEY })
      void queryClient.invalidateQueries({ queryKey: ACTIVE_THEME_KEY })
      void queryClient.invalidateQueries({ queryKey: AUDIT_KEY })
    },
  })
}
