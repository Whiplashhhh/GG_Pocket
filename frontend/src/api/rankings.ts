import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { AUDIT_KEY } from './admin'
import { useAwaitingValidation } from './auth'
import { api } from './client'
import { request } from './request'
import type { components } from './schema'

export type Ranking = components['schemas']['Ranking']
export type RankingBoard = components['schemas']['RankingBoard']
export type RankingLine = components['schemas']['RankingLine']
export type RankingMonth = components['schemas']['RankingMonth']
export type RankingStatus = Ranking['status']
/** What the podium counts next to the climbing days: routes, or metres (D-134). */
export type ClimbScore = Ranking['climbScore']
export type RankingSettings = components['schemas']['RankingSettings']

/** Every month of the podium lives under it: [...RANKINGS_KEY, '2026-10']. */
export const RANKINGS_KEY = ['rankings'] as const
const RANKING_MONTHS_KEY = [...RANKINGS_KEY, 'months'] as const

/** One month of the podium (spec §8.7): its rankings and my lines. */
export function useRanking(month: MaybeRefOrGetter<string>) {
  const awaiting = useAwaitingValidation()
  return useQuery({
    queryKey: computed(() => [...RANKINGS_KEY, toValue(month)] as const),
    queryFn: ({ signal }) =>
      request(
        api.GET('/api/v1/rankings', { params: { query: { month: toValue(month) } }, signal }),
      ),
    placeholderData: (previous) => previous,
    // Closed until the board validates my account (D-107).
    enabled: computed(() => !awaiting.value),
  })
}

/** The months that have rankings, this one first. */
export function useRankingMonths() {
  const awaiting = useAwaitingValidation()
  return useQuery({
    queryKey: RANKING_MONTHS_KEY,
    queryFn: ({ signal }) => request(api.GET('/api/v1/rankings/months', { signal })),
    enabled: computed(() => !awaiting.value),
  })
}

const RANKING_SETTINGS_KEY = ['admin', 'ranking-settings'] as const

/** What the board chose to count on the podium (board+). */
export function useRankingSettings() {
  return useQuery({
    queryKey: RANKING_SETTINGS_KEY,
    queryFn: ({ signal }) => request(api.GET('/api/v1/admin/ranking-settings', { signal })),
  })
}

export function useUpdateRankingSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: RankingSettings) =>
      request(api.PUT('/api/v1/admin/ranking-settings', { body })),
    onSuccess: (saved) => {
      queryClient.setQueryData(RANKING_SETTINGS_KEY, saved)
      void queryClient.invalidateQueries({ queryKey: RANKINGS_KEY })
      void queryClient.invalidateQueries({ queryKey: AUDIT_KEY })
    },
  })
}
