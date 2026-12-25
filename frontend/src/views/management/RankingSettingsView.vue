<script setup lang="ts">
import { Save } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { useCurrentMember } from '@/api/auth'
import { errorMessageKey } from '@/api/errors'
import { useRankingSettings, useUpdateRankingSettings, type ClimbScore } from '@/api/rankings'
import FormAlert from '@/components/ui/FormAlert.vue'
import GgButton from '@/components/ui/GgButton.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'

import ManagementTitle from './ManagementTitle.vue'

/** D-134, board and admin: whether the podium counts routes or metres, for the whole club. */
const { t } = useI18n()
const member = useCurrentMember()
const settings = useRankingSettings()
const update = useUpdateRankingSettings()

const shown = computed(() => settings.data.value?.climbScore)
/** What was picked and not saved yet. */
const picked = ref<ClimbScore | null>(null)
const choice = computed<ClimbScore>({
  get: () => picked.value ?? shown.value ?? 'ASCENTS',
  set: (value) => {
    picked.value = value
    notice.value = null
  },
})
const options = computed(() => [
  { value: 'ASCENTS' as const, label: t('podium.boards.ascents') },
  { value: 'METERS' as const, label: t('podium.boards.meters') },
])
const notice = ref<string | null>(null)

function submit() {
  update.mutate(
    { climbScore: choice.value },
    {
      onSuccess: (saved) => {
        picked.value = null
        notice.value = t(`rankingSettings.saved.${saved.climbScore}`)
      },
      onError: () => {
        notice.value = null
      },
    },
  )
}
</script>

<template>
  <ManagementTitle>{{ t('rankingSettings.title') }}</ManagementTitle>
  <p class="max-w-prose px-4 pt-1 pb-4 text-ink-muted lg:px-0">{{ t('rankingSettings.intro') }}</p>
  <div class="flex flex-col gap-3 px-4 pb-4 lg:px-0" aria-live="polite">
    <FormAlert v-if="notice" tone="success">{{ notice }}</FormAlert>
    <FormAlert v-if="update.isError.value">{{ t(errorMessageKey(update.error.value)) }}</FormAlert>
  </div>

  <div v-if="settings.isPending.value" class="px-4 lg:px-0" aria-hidden="true">
    <SkeletonBlock class="h-14 w-full max-w-sm" />
  </div>
  <div v-else-if="settings.isError.value" class="flex flex-col items-start gap-3 px-4 lg:px-0">
    <FormAlert>{{ t(errorMessageKey(settings.error.value)) }}</FormAlert>
    <GgButton variant="secondary" @click="settings.refetch()">{{ t('common.retry') }}</GgButton>
  </div>

  <form
    v-else
    class="flex max-w-prose flex-col items-start gap-5 px-4 pb-10 lg:px-0"
    @submit.prevent="submit"
  >
    <div class="flex w-full max-w-sm flex-col gap-2">
      <p class="font-semibold" aria-hidden="true">{{ t('rankingSettings.choice') }}</p>
      <SegmentedControl
        v-model="choice"
        :label="t('rankingSettings.choice')"
        :options="options"
        stretch
      />
    </div>
    <p>{{ t(`podium.rule.${choice === 'METERS' ? 'meters' : 'ascents'}`) }}</p>
    <p class="text-sm text-ink-muted">{{ t('rankingSettings.history') }}</p>
    <p v-if="choice === 'METERS'" class="text-sm text-ink-muted">
      {{ t('rankingSettings.heights') }}
      <RouterLink
        v-if="member?.role === 'ADMIN'"
        to="/gestion/club"
        class="inline-flex min-h-11 items-center font-semibold text-brand-ink underline"
      >
        {{ t('rankingSettings.heightsLink') }}
      </RouterLink>
    </p>
    <GgButton type="submit" :disabled="update.isPending.value || choice === shown">
      <Save :size="20" aria-hidden="true" />
      {{ t('common.save') }}
    </GgButton>
  </form>
</template>
