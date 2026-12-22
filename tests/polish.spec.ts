import { expect, test } from '@playwright/test'
import { hydrated } from './support/hydrated'

const DOWNLOADS = [
  'https://www.curseforge.com/wow/addons/magguuui',
  'https://addons.wago.io/addons/5NR84pK3',
  'https://www.wowinterface.com/downloads/info27061',
]

test('home: the three real download links, CurseForge first', async ({ page }) => {
  await page.goto('/')
  await hydrated(page)
  const links = page.locator('section[aria-label="Hero"]').getByTestId('download-buttons').locator('a')
  expect(await links.evaluateAll(a => a.map(x => (x as HTMLAnchorElement).href))).toEqual(DOWNLOADS)
  await expect(links.first()).toHaveClass(/mg-btn--primary/)
})

test('guide and forever offer the same download row', async ({ page }) => {
  for (const path of ['/guide', '/forever']) {
    await page.goto(path)
    expect(await page.getByTestId('download-buttons').first().locator('a').evaluateAll(a => a.map(x => (x as HTMLAnchorElement).href))).toEqual(DOWNLOADS)
  }
  await expect(page.getByTestId('forever-next-step').getByRole('link', { name: 'Retail changelog' })).toHaveAttribute('href', '/changelog')
})

test('screenshot lightbox: focus moves in, Tab stays in, Escape closes and restores focus', async ({ page }) => {
  await page.goto('/')
  await hydrated(page)
  const trigger = page.getByRole('button', { name: 'Open Setup full size' })
  await trigger.click()
  const box = page.getByTestId('screenshot-lightbox')
  await expect(box).toBeVisible()
  await expect(box.getByRole('button', { name: 'Close' }).first()).toBeFocused()
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab')
    expect(await box.evaluate(el => el.contains(document.activeElement))).toBe(true)
  }
  await expect(box).toContainText('MagguuUI Setup inside EllesmereUI')
  await page.keyboard.press('Escape')
  await expect(box).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('home addon lists carry icons and Whisper Messenger, never WIM; EllesmereUI is marked as required', async ({ page }) => {
  await page.goto('/')
  const list = page.getByTestId('home-addon-list')
  await expect(list.locator('li').first()).toContainText('Required')
  await expect(list).toContainText('Whisper Messenger')
  await expect(list).not.toContainText(/\bWIM\b/)
  expect(await list.locator('li img').count()).toBeGreaterThan(3)
})
