import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { useSeasonStore } from './season'

describe('season store', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
  })

  it('shows the effects by default, and remembers a member who switches them off', async () => {
    const store = useSeasonStore()
    expect(store.effectsOn).toBe(true)

    store.effectsOn = false
    await nextTick()
    expect(localStorage.getItem('gg-pocket:season-effects')).toBe('off')
  })

  it('keeps the board preview for this tab only, and ignores a broken one', async () => {
    const store = useSeasonStore()
    store.preview = { theme: 'CHRISTMAS', effects: ['SNOW'], message: null }
    await nextTick()
    expect(sessionStorage.getItem('gg-pocket:season-preview')).toContain('SNOW')
    expect(store.preview).toEqual({ theme: 'CHRISTMAS', effects: ['SNOW'], message: null })

    sessionStorage.setItem('gg-pocket:season-preview', '{"theme":"EASTER","effects":[]}')
    setActivePinia(createPinia())
    expect(useSeasonStore().preview).toBeNull()

    sessionStorage.setItem('gg-pocket:season-preview', 'pas du json')
    setActivePinia(createPinia())
    expect(useSeasonStore().preview).toBeNull()

    sessionStorage.setItem(
      'gg-pocket:season-preview',
      '{"theme":"CHRISTMAS","effects":["SNOW","DISCO"],"message":""}',
    )
    setActivePinia(createPinia())
    expect(useSeasonStore().preview).toEqual({
      theme: 'CHRISTMAS',
      effects: ['SNOW'],
      message: null,
    })
  })
})
