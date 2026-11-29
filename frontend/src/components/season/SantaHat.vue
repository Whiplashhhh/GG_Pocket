<script setup lang="ts">
/** A Christmas hat for a profile picture of `size` pixels (D-132), tilted on its top left. */
defineProps<{ size: number }>()
</script>

<template>
  <svg
    viewBox="0 0 64 50"
    class="santa-hat pointer-events-none absolute"
    :style="{
      width: `${Math.round(size * 0.86)}px`,
      top: `${Math.round(size * -0.36)}px`,
      left: `${Math.round(size * -0.12)}px`,
    }"
    aria-hidden="true"
    data-season="hat"
  >
    <path
      d="M8 40C9 24 21 9 38 7C49 6 56 11 58 20C52 16 46 16 43 20C48 27 51 34 52 40Z"
      fill="#d7263d"
      stroke="#8f1426"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <path
      d="M17 33C20 23 27 15 36 12"
      stroke="#f06e7f"
      stroke-width="2.5"
      fill="none"
      opacity="0.6"
      stroke-linecap="round"
    />
    <rect
      x="3"
      y="36"
      width="54"
      height="12"
      rx="6"
      fill="#fffdf8"
      stroke="#b9ae94"
      stroke-width="1.5"
    />
    <circle cx="58" cy="21" r="6" fill="#fffdf8" stroke="#b9ae94" stroke-width="1.5" />
  </svg>
</template>

<style scoped>
.santa-hat {
  transform: rotate(-16deg);
  transform-origin: 50% 90%;
  filter: drop-shadow(0 1px 1px rgb(23 20 15 / 0.25));
}
</style>
