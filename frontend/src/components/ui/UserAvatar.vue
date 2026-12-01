<script setup lang="ts">
import { computed } from 'vue'

import SantaHat from '@/components/season/SantaHat.vue'
import { useSeason } from '@/composables/useSeason'
import { avatarColor, initialsOf } from '@/lib/avatar'
import { HAT_MIN_SIZE } from '@/lib/season'

const props = withDefaults(
  defineProps<{
    firstName: string
    lastName: string
    /** Stable seed for the background colour (the nickname). */
    seed: string
    src?: string
    size?: number
    /** Inside the hat wrapper: the picture alone. */
    hatless?: boolean
  }>(),
  { src: undefined, size: 40, hatless: false },
)

const initials = computed(() => initialsOf(props.firstName, props.lastName))
const background = computed(() => avatarColor(props.seed))
// Seasonal theme (D-132): a hat on the pictures big enough to show it.
const { has } = useSeason()
const hat = computed(() => !props.hatless && has('HATS') && props.size >= HAT_MIN_SIZE)
</script>

<template>
  <span v-if="hat" class="relative inline-flex shrink-0 rounded-full">
    <UserAvatar
      :first-name="firstName"
      :last-name="lastName"
      :seed="seed"
      :src="src"
      :size="size"
      hatless
    />
    <SantaHat :size="size" />
  </span>
  <img
    v-else-if="src"
    :src="src"
    alt=""
    :width="size"
    :height="size"
    class="shrink-0 rounded-full object-cover"
  />
  <span
    v-else
    class="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-[#17140f]"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      backgroundColor: background,
      fontSize: `${Math.round(size * 0.4)}px`,
    }"
    aria-hidden="true"
    >{{ initials }}</span
  >
</template>
