<script setup lang="ts">
import { snowflakes } from '@/lib/season'

/**
 * Snow over the whole screen (D-132): a few flakes, never in the way (no pointer events, under
 * the tab bar and the dialogs), only drawn when the member accepts motion.
 */
const props = withDefaults(defineProps<{ count?: number; contained?: boolean }>(), {
  count: 32,
  contained: false,
})
const flakes = snowflakes(props.count)
</script>

<template>
  <div
    class="snowfall pointer-events-none inset-0 overflow-hidden"
    :class="contained ? 'absolute' : 'fixed z-[25]'"
    aria-hidden="true"
    data-season="snow"
  >
    <span
      v-for="(flake, index) in flakes"
      :key="index"
      class="flake"
      :style="{
        left: `${flake.left}%`,
        width: `${flake.size}px`,
        height: `${flake.size}px`,
        opacity: flake.opacity,
        animationDuration: `${flake.duration}s`,
        animationDelay: `${flake.delay}s`,
        '--sway': `${flake.sway}px`,
      }"
    >
      <svg v-if="flake.crystal" viewBox="-10 -10 20 20" class="size-full">
        <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none">
          <path
            v-for="angle in [0, 60, 120]"
            :key="angle"
            :transform="`rotate(${angle})`"
            d="M0 -9V9M-3 -7L0 -4L3 -7M-3 7L0 4L3 7"
          />
        </g>
      </svg>
    </span>
  </div>
</template>

<style scoped>
.flake {
  position: absolute;
  top: -20px;
  display: block;
  border-radius: 9999px;
  color: var(--gg-snow);
  background: currentColor;
  filter: drop-shadow(0 0 1px var(--gg-snow-edge));
  animation-name: snow-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.flake:has(svg) {
  background: none;
}

/* Fewer flakes on a phone: the screen is small, the snow stays light. */
@media (width < 640px) {
  .flake:nth-child(n + 21) {
    display: none;
  }
}

@keyframes snow-fall {
  0% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  25% {
    transform: translate3d(var(--sway), 25vh, 0) rotate(90deg);
  }
  50% {
    transform: translate3d(0, 50vh, 0) rotate(180deg);
  }
  75% {
    transform: translate3d(calc(var(--sway) * -1), 75vh, 0) rotate(270deg);
  }
  100% {
    transform: translate3d(0, calc(100vh + 40px), 0) rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .snowfall {
    display: none;
  }
}
</style>
