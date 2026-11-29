import type { ActiveTheme, ThemeCode, ThemeEffect } from '@/api/theme'

/**
 * Seasonal themes (D-132): what this app shows today. The board's preview on its own device wins,
 * then the member's choice to switch the effects off on this device, then the club's theme.
 */
export interface Season {
  theme: ThemeCode | null
  effects: ReadonlySet<ThemeEffect>
  /** The board's banner text; null for the default one. */
  message: string | null
}

/** A theme tried by the board on its own device, before switching it on for everyone. */
export interface SeasonPreview {
  theme: ThemeCode
  effects: readonly ThemeEffect[]
  message: string | null
}

export const NO_SEASON: Season = { theme: null, effects: new Set(), message: null }

export function resolveSeason(input: {
  active: ActiveTheme | undefined
  preview: SeasonPreview | null
  effectsOn: boolean
}): Season {
  const { active, preview, effectsOn } = input
  if (preview !== null) {
    return { theme: preview.theme, effects: new Set(preview.effects), message: preview.message }
  }
  if (!effectsOn || active?.theme === undefined) return NO_SEASON
  return { theme: active.theme, effects: new Set(active.effects), message: active.message ?? null }
}

/** Below this size, a hat on a profile picture is a red smudge. */
export const HAT_MIN_SIZE = 28

/** The banner a member closed: a new message from the board comes back. */
export function bannerId(season: Season): string {
  return `${season.theme ?? ''}:${season.message ?? ''}`
}

export interface Flake {
  /** Percent of the width. */
  left: number
  /** Pixels. */
  size: number
  /** Seconds to fall the whole screen. */
  duration: number
  /** Seconds, negative: already falling when the screen opens. */
  delay: number
  /** Pixels of sway, either way. */
  sway: number
  opacity: number
  /** A drawn crystal rather than a dot. */
  crystal: boolean
}

/** Mulberry32: the same flakes on every render, no flicker. */
function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Spread over the width (one per lane, so no clump), sizes and speeds mixed. */
export function snowflakes(count: number, seed = 2512): Flake[] {
  const next = random(seed)
  return Array.from({ length: count }, (_, index) => {
    const crystal = next() < 0.25
    const size = crystal ? 10 + Math.round(next() * 6) : 3 + Math.round(next() * 5)
    const duration = 9 + next() * 9
    return {
      left: Math.round(((index + next()) / count) * 1000) / 10,
      size,
      duration: Math.round(duration * 10) / 10,
      delay: -Math.round(next() * duration * 10) / 10,
      sway: 8 + Math.round(next() * 22),
      opacity: Math.round((0.55 + next() * 0.4) * 100) / 100,
      crystal,
    }
  })
}
