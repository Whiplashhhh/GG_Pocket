<script setup lang="ts">
import { Eye, EyeOff, Save } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { errorMessageKey } from '@/api/errors'
import {
  THEME_EFFECTS,
  useEventThemes,
  useUpdateEventTheme,
  type EventTheme,
  type ThemeEffect,
} from '@/api/theme'
import CheckboxField from '@/components/ui/CheckboxField.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import GgButton from '@/components/ui/GgButton.vue'
import SkeletonBlock from '@/components/ui/SkeletonBlock.vue'
import TextField from '@/components/ui/TextField.vue'
import { clubToday } from '@/lib/age'
import {
  THEME_MESSAGE_MAX,
  themeForm,
  themeSettings,
  themeStatus,
  type ThemeForm,
} from '@/lib/eventThemes'
import { formatDate } from '@/lib/format'
import { focusFirstInvalid, type FieldErrors, type Message } from '@/lib/forms'
import { useSeasonStore } from '@/stores/season'

import ManagementTitle from './ManagementTitle.vue'

/**
 * D-132, board and admin: seasonal themes. The board switches the Christmas theme on, between two
 * optional dates, picks its effects, and can try it on its own device before the club sees it.
 */
const { t } = useI18n()
const today = clubToday()
const themes = useEventThemes()
const update = useUpdateEventTheme()
const { preview } = storeToRefs(useSeasonStore())

/** One theme for now (Christmas); the screen takes the first the server knows. */
const theme = computed<EventTheme | undefined>(() => themes.data.value?.[0])
const form = ref<ThemeForm | null>(null)
watch(
  theme,
  (loaded) => {
    if (loaded !== undefined && form.value === null) form.value = themeForm(loaded)
  },
  { immediate: true },
)

const errors = ref<FieldErrors<'endsOn' | 'message'>>({})
const notice = ref<string | null>(null)
const failure = ref<unknown>(null)

function message(error: Message | undefined): string | undefined {
  return error && t(error.key, error.params ?? {})
}

const status = computed(() => (theme.value ? themeStatus(theme.value, today) : 'off'))
const statusText = computed(() => {
  const current = theme.value
  if (current === undefined) return ''
  switch (status.value) {
    case 'live':
      return current.endsOn
        ? t('eventThemes.status.liveUntil', { date: formatDate(current.endsOn) })
        : t('eventThemes.status.live')
    case 'scheduled':
      return t('eventThemes.status.scheduled', { date: formatDate(current.startsOn ?? today) })
    case 'over':
      return t('eventThemes.status.over')
    default:
      return t('eventThemes.status.off')
  }
})

function toggleEffect(effect: ThemeEffect, on: boolean) {
  if (form.value === null) return
  const effects = new Set(form.value.effects)
  if (on) effects.add(effect)
  else effects.delete(effect)
  form.value.effects = THEME_EFFECTS.filter((known) => effects.has(known))
}

function submit() {
  const current = theme.value
  if (form.value === null || current === undefined) return
  const result = themeSettings(form.value)
  if ('errors' in result) {
    errors.value = result.errors
    focusFirstInvalid()
    return
  }
  errors.value = {}
  update.mutate(
    { theme: current.theme, settings: result.settings },
    {
      onSuccess: (saved) => {
        failure.value = null
        form.value = themeForm(saved)
        notice.value = t(`eventThemes.saved.${themeStatus(saved, today)}`)
      },
      onError: (error) => {
        notice.value = null
        failure.value = error
      },
    },
  )
}

const previewing = computed(() => preview.value !== null)
function togglePreview() {
  const current = theme.value
  if (previewing.value || form.value === null || current === undefined) {
    preview.value = null
    return
  }
  preview.value = {
    theme: current.theme,
    effects: form.value.effects,
    message: form.value.message.trim() || null,
  }
}
// The preview follows the form while it is on.
watch(
  () => form.value && [...form.value.effects, form.value.message],
  () => {
    if (previewing.value && form.value !== null && theme.value !== undefined) {
      preview.value = {
        theme: theme.value.theme,
        effects: form.value.effects,
        message: form.value.message.trim() || null,
      }
    }
  },
)
</script>

<template>
  <ManagementTitle>{{ t('eventThemes.title') }}</ManagementTitle>
  <p class="max-w-prose px-4 pt-1 pb-4 text-ink-muted lg:px-0">{{ t('eventThemes.intro') }}</p>
  <div class="flex flex-col gap-3 px-4 pb-4 lg:px-0" aria-live="polite">
    <FormAlert v-if="notice" tone="success">{{ notice }}</FormAlert>
    <FormAlert v-if="failure">{{ t(errorMessageKey(failure)) }}</FormAlert>
    <FormAlert v-if="previewing" tone="info">{{ t('eventThemes.previewOn') }}</FormAlert>
  </div>

  <div v-if="themes.isPending.value" class="flex flex-col gap-3 px-4 lg:px-0" aria-hidden="true">
    <SkeletonBlock class="h-10 w-48" />
    <SkeletonBlock v-for="index in 4" :key="index" class="h-14 w-full max-w-2xl" />
  </div>
  <div v-else-if="themes.isError.value" class="flex flex-col items-start gap-3 px-4 lg:px-0">
    <FormAlert>{{ t(errorMessageKey(themes.error.value)) }}</FormAlert>
    <GgButton variant="secondary" @click="themes.refetch()">{{ t('common.retry') }}</GgButton>
  </div>

  <section
    v-else-if="theme && form"
    aria-labelledby="ambiance"
    class="flex max-w-2xl flex-col gap-5 px-4 pb-10 lg:px-0"
  >
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 id="ambiance" class="text-xl font-title">
        {{ t(`season.themes.${theme.theme}.name`) }}
      </h2>
      <p
        class="text-sm font-semibold"
        :class="status === 'live' ? 'text-success' : 'text-ink-muted'"
        data-testid="theme-status"
      >
        {{ statusText }}
      </p>
    </div>

    <form class="flex flex-col gap-5" novalidate @submit.prevent="submit">
      <CheckboxField v-model="form.enabled" :hint="t('eventThemes.enabledHint')">
        <span class="font-semibold">{{
          t('eventThemes.enabled', { theme: t(`season.themes.${theme.theme}.name`) })
        }}</span>
      </CheckboxField>

      <div class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <TextField
          v-model="form.startsOn"
          type="date"
          :label="t('eventThemes.startsOn')"
          :hint="t('eventThemes.startsOnHint')"
          optional
        />
        <TextField
          v-model="form.endsOn"
          type="date"
          :label="t('eventThemes.endsOn')"
          :min="form.startsOn || undefined"
          :hint="t('eventThemes.endsOnHint')"
          :error="message(errors.endsOn)"
          optional
        />
      </div>

      <fieldset class="flex flex-col gap-1">
        <legend class="mb-1 font-semibold">{{ t('eventThemes.effects') }}</legend>
        <CheckboxField
          v-for="effect in THEME_EFFECTS"
          :key="effect"
          :model-value="form.effects.includes(effect)"
          :hint="t(`season.effects.${effect}.hint`)"
          @update:model-value="toggleEffect(effect, $event)"
        >
          {{ t(`season.effects.${effect}.label`) }}
        </CheckboxField>
      </fieldset>

      <TextField
        v-if="form.effects.includes('BANNER')"
        v-model="form.message"
        :label="t('eventThemes.message')"
        :hint="t('eventThemes.messageHint')"
        :placeholder="t(`season.themes.${theme.theme}.bannerBody`)"
        :maxlength="THEME_MESSAGE_MAX"
        :error="message(errors.message)"
        optional
      />

      <div class="flex flex-wrap gap-3">
        <GgButton type="submit" :disabled="update.isPending.value">
          <Save :size="20" aria-hidden="true" />
          {{ t('eventThemes.submit') }}
        </GgButton>
        <GgButton variant="secondary" :aria-pressed="previewing" @click="togglePreview">
          <EyeOff v-if="previewing" :size="20" aria-hidden="true" />
          <Eye v-else :size="20" aria-hidden="true" />
          {{ previewing ? t('eventThemes.previewStop') : t('eventThemes.previewStart') }}
        </GgButton>
      </div>
    </form>
  </section>
</template>
