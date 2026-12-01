<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import GgIconButton from '@/components/ui/GgIconButton.vue'
import { useSeason } from '@/composables/useSeason'
import { bannerId } from '@/lib/season'
import { useSeasonStore } from '@/stores/season'

/**
 * The board's seasonal message on top of the feed (D-132), or the app's own. Each member closes it
 * for good on this device; a new message from the board comes back.
 */
const { t } = useI18n()
const { season, has } = useSeason()
const { dismissedBanner } = storeToRefs(useSeasonStore())

const id = computed(() => bannerId(season.value))
const shown = computed(() => has('BANNER') && dismissedBanner.value !== id.value)
const theme = computed(() => season.value.theme ?? 'CHRISTMAS')
</script>

<template>
  <aside
    v-if="shown"
    class="relative flex items-start gap-3 overflow-hidden rounded-paper border border-rule bg-surface p-3 pr-1 shadow-paper"
    :aria-label="t('season.bannerLabel')"
    data-season="banner"
  >
    <svg viewBox="0 0 40 48" class="mt-0.5 h-12 w-10 shrink-0" aria-hidden="true">
      <path
        d="M20 2L31 17H25L35 30H27L38 42H2L13 30H5L15 17H9Z"
        fill="#2e7d3e"
        stroke="#17140f"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <rect x="17" y="42" width="6" height="5" fill="#7a4b2a" />
      <circle cx="20" cy="3" r="2.5" fill="#f5c518" />
      <circle cx="16" cy="22" r="1.8" fill="#d7263d" />
      <circle cx="25" cy="33" r="1.8" fill="#f5c518" />
      <circle cx="12" cy="37" r="1.8" fill="#5bc0eb" />
      <circle cx="23" cy="24" r="1.8" fill="#f28c28" />
    </svg>
    <div class="min-w-0 flex-1 py-0.5">
      <p class="text-lg leading-tight font-title">{{ t(`season.themes.${theme}.bannerTitle`) }}</p>
      <p class="mt-1 break-words text-ink-muted">
        {{ season.message ?? t(`season.themes.${theme}.bannerBody`) }}
      </p>
    </div>
    <GgIconButton :label="t('season.bannerClose')" @click="dismissedBanner = id">
      <X :size="20" aria-hidden="true" />
    </GgIconButton>
  </aside>
</template>
