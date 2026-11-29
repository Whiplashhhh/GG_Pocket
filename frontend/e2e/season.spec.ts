import { expect, test } from './fixtures'

/** Seasonal themes (D-132): the board sets the Christmas theme, every member sees it. */
test.describe('the board, for the Christmas theme', () => {
  test.use({ signedInAs: 'BOARD' })

  test('tries it on its device, then switches it on for the club', async ({ page, club }) => {
    await page.clock.setSystemTime(new Date(club.now))
    await page.goto('/gestion/ambiances')
    await expect(page.getByRole('heading', { name: 'Noël' })).toBeVisible()
    await expect(page.getByTestId('theme-status')).toHaveText('Éteinte')

    // The preview: on this device only, the club sees nothing.
    await page.getByRole('button', { name: 'Essayer sur mon appareil' }).click()
    await expect(page.getByText(/^Essai en cours sur cet appareil/)).toBeVisible()
    await expect(page.locator('[data-season="snow"]')).toHaveCount(1)
    await expect(page.locator('[data-season="lights"]')).toHaveCount(1)
    await page.getByRole('button', { name: 'Arrêter l’essai' }).click()
    await expect(page.locator('[data-season="snow"]')).toHaveCount(0)

    await page.getByRole('checkbox', { name: /^Neige qui tombe/ }).uncheck()
    await page.getByLabel('Message du club (facultatif)').fill('La salle rouvre le 2 janvier !')
    await page.getByRole('checkbox', { name: /^Activer l’ambiance « Noël »/ }).check()
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByRole('status')).toHaveText(
      'C’est parti, tout le club est dans l’ambiance !',
    )
    await expect(page.getByTestId('theme-status')).toHaveText('En ce moment, tout le club la voit')
    expect(club.eventTheme.effects).toEqual(['HATS', 'LIGHTS', 'BANNER', 'CELEBRATION'])

    await page.goto('/actu')
    const banner = page.getByRole('complementary', { name: 'Message de saison du club' })
    await expect(banner).toContainText('Joyeuses fêtes, les grimpeurs !')
    await expect(banner).toContainText('La salle rouvre le 2 janvier !')
    await expect(page.locator('header [data-season="hat"]')).toHaveCount(1)
    await expect(page.locator('[data-season="lights"]')).toHaveCount(1)
    await expect(page.locator('[data-season="snow"]')).toHaveCount(0)

    await banner.getByRole('button', { name: 'Fermer le message de saison' }).click()
    await expect(banner).toHaveCount(0)
    await page.reload()
    await expect(page.locator('[data-season="lights"]')).toHaveCount(1)
    await expect(banner).toHaveCount(0)

    await page.goto('/gestion/journal')
    await expect(page.getByText(/a réglé l’ambiance « Noël »/)).toBeVisible()
  })

  test('refuses an end before the start', async ({ page }) => {
    await page.goto('/gestion/ambiances')
    await page.getByLabel('À partir du (facultatif)').fill('2026-12-10')
    await page.getByLabel('Jusqu’au (facultatif)').fill('2026-12-01')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText(/même le Père Noël ne remonte pas le temps/)).toBeVisible()
  })
})

test.describe('a climber, while the club celebrates', () => {
  test('sees the snow, and can switch it off on this device', async ({ page, club }) => {
    club.eventTheme = { ...club.eventTheme, enabled: true }
    await page.goto('/actu')
    await expect(page.locator('[data-season="snow"]')).toHaveCount(1)
    await expect(page.locator('header [data-season="hat"]')).toHaveCount(1)

    await page.goto('/profil')
    await page.getByRole('checkbox', { name: 'Ambiance de Noël dans l’appli' }).uncheck()
    await expect(page.locator('[data-season="snow"]')).toHaveCount(0)
    await page.goto('/actu')
    await expect(page.locator('[data-season="snow"]')).toHaveCount(0)
    await expect(page.locator('[data-season]')).toHaveCount(0)
  })

  test('has no way into the themes screen', async ({ page }) => {
    await page.goto('/gestion/ambiances')
    await expect(page).toHaveURL(/\/actu$/)
  })
})
