<script setup lang="ts">
/**
 * A string of lights hanging under the header (D-132). Twinkles, unless the member asked for less
 * motion; decoration only, invisible to screen readers and to the pointer.
 */
const COLORS = ['#d7263d', '#f5c518', '#2e9e44', '#5bc0eb', '#f28c28'] as const

function swags(count: number): string {
  const width = 100 / count
  return Array.from({ length: count }, (_, index) => {
    const start = (index * width).toFixed(2)
    const middle = ((index + 0.5) * width).toFixed(2)
    const end = ((index + 1) * width).toFixed(2)
    return `M${start} 1Q${middle} 13 ${end} 1`
  }).join('')
}

const strings = [
  { count: 9, classes: 'sm:hidden' },
  { count: 18, classes: 'hidden sm:block' },
].map(({ count, classes }) => ({
  classes,
  path: swags(count),
  bulbs: Array.from({ length: count }, (_, index) => ({
    left: ((index + 0.5) / count) * 100,
    color: COLORS[index % COLORS.length],
    delay: (index % 4) * 0.45,
  })),
}))
</script>

<template>
  <div
    class="pointer-events-none absolute inset-x-0 top-full h-5 overflow-visible"
    aria-hidden="true"
    data-season="lights"
  >
    <div
      v-for="string in strings"
      :key="string.path"
      class="relative h-full"
      :class="string.classes"
    >
      <svg class="absolute inset-0 size-full" viewBox="0 0 100 14" preserveAspectRatio="none">
        <path
          :d="string.path"
          fill="none"
          stroke="var(--gg-ink-muted)"
          stroke-width="1.25"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <span
        v-for="bulb in string.bulbs"
        :key="bulb.left"
        class="bulb"
        :style="{ left: `${bulb.left}%`, '--bulb': bulb.color, animationDelay: `${bulb.delay}s` }"
      />
    </div>
  </div>
</template>

<style scoped>
.bulb {
  position: absolute;
  top: 9px;
  width: 7px;
  height: 10px;
  margin-left: -3.5px;
  border-radius: 45% 45% 50% 50% / 40% 40% 60% 60%;
  background: var(--bulb);
  box-shadow: 0 0 6px 1px var(--bulb);
  animation: twinkle 1.8s ease-in-out infinite alternate;
}

.bulb::before {
  content: '';
  position: absolute;
  top: -3px;
  left: 1.5px;
  width: 4px;
  height: 3px;
  border-radius: 1px;
  background: var(--gg-ink-muted);
}

@keyframes twinkle {
  from {
    opacity: 1;
  }
  to {
    opacity: 0.45;
    box-shadow: none;
  }
}
</style>
