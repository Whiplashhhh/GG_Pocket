import { describe, expect, it } from 'vitest'

import { SEASON, staticSeason } from '@/composables/useSeason'
import { NO_SEASON, type Season } from '@/lib/season'
import { mountWithApp } from '@/test/render'

import UserAvatar from './UserAvatar.vue'

const CHRISTMAS: Season = { theme: 'CHRISTMAS', effects: new Set(['HATS']), message: null }

function avatar(size: number, season?: Season) {
  return mountWithApp(UserAvatar, {
    props: { firstName: 'Marie', lastName: 'Curie', seed: 'marie', size },
    global: season ? { provide: { [SEASON as symbol]: staticSeason(season) } } : {},
  })
}

describe('UserAvatar', () => {
  it('wears a hat when the club switched hats on (D-132)', () => {
    const wrapper = avatar(40, CHRISTMAS)
    expect(wrapper.find('[data-season="hat"]').exists()).toBe(true)
    expect(wrapper.text()).toBe('MC')
  })

  it('no hat on a tiny picture, without the effect, or outside the app', () => {
    expect(avatar(24, CHRISTMAS).find('[data-season="hat"]').exists()).toBe(false)
    expect(avatar(40, NO_SEASON).find('[data-season="hat"]').exists()).toBe(false)
    expect(avatar(40).find('[data-season="hat"]').exists()).toBe(false)
  })
})
