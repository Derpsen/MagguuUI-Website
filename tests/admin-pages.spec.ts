/**
 * Admin pages: what every page has to keep doing whatever it looks like. Written before the admin refactor of 2026-12 and
 * run against the old markup first, so it locates rows, fields and dialogs by role, text and placeholder only.
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { hydrated, hydrationMismatches } from './support/hydrated'

const ADMIN_USER = process.env.E2E_ADMIN_USER || 'admin'
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || process.env.NUXT_ADMIN_PASSWORD || 'playwright-admin'
const tag = `ap${Date.now().toString(36)}`

const ROUTES: Array<[path: string, heading: RegExp]> = [
  ['/admin', /./],
  ['/admin/content', /^Content$/],
  ['/admin/content/home', /^Homepage$/],
  ['/admin/content/guide', /^Guide$/],
  ['/admin/content/faq', /^FAQ$/],
  ['/admin/content/news', /^News$/],
  ['/admin/content/changelog', /^Changelog$/],
  ['/admin/content/pages', /^Pages$/],
  ['/admin/strings/profiles', /^Addon Profiles$/],
  ['/admin/strings/wowup', /^WowUp Strings$/],
  ['/admin/strings/layouts', /^Character Layouts$/],
  ['/admin/strings/community', /^Community presets$/],
  ['/admin/data/addons', /^Addon Catalogue$/],
  ['/admin/system/settings', /^Settings$/],
  ['/admin/system/stats', /^Analytics$/],
  ['/admin/system/visitors', /^Visitors$/],
  ['/admin/system/vitals', /^Web Vitals$/],
  ['/admin/system/users', /^Users$/],
  ['/admin/system/github', /^GitHub Sync$/],
  ['/admin/system/fields', /^Fields$/],
  ['/admin/system/activity', /^Activity$/],
  ['/admin/system/status', /^Status notices$/],
  ['/admin/system/audit', /^Audit log$/],
]

let context: BrowserContext

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext()
  const res = await context.request.post('/api/v1/auth/login', { data: { username: ADMIN_USER, password: ADMIN_PASSWORD } })
  expect(res.ok(), `admin login → ${res.status()}`).toBe(true)
})
test.afterAll(async () => {
  await context?.close()
})

const get = async <T>(url: string): Promise<T> => ((await (await context.request.get(url)).json()) as { data: T }).data
const row = (page: Page, text: string) => page.locator('main').locator('tr, .admin-row').filter({ hasText: text })
const dialog = (page: Page) => page.getByRole('dialog')

async function open(path: string, heading: RegExp): Promise<Page> {
  const page = await context.newPage()
  await page.goto(path)
  // By tag, not by role: an open dialog (?action=create) hides the page behind it from the accessibility tree.
  await expect(page.locator('h1').filter({ hasText: heading })).toBeVisible({ timeout: 30_000 })
  await page.waitForLoadState('networkidle')
  return page
}

test('every admin route renders its heading without a page error', async () => {
  test.setTimeout(180_000)
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', e => errors.push(`${page.url()}: ${e.message}`))
  for (const [path, heading] of ROUTES) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: heading }), path).toBeVisible({ timeout: 30_000 })
    await page.waitForLoadState('networkidle')
  }
  expect(errors).toEqual([])
  await page.close()
})

// The public HTML is cached and anonymous. A session known before hydration made the admin bar, the header link and the
// edit links appear in the first client render only.
test('public pages hydrate without a mismatch for a logged-in admin, then show the admin links', async () => {
  test.setTimeout(240_000)
  const [article] = await get<Array<{ slug: string }>>('/api/v1/news')
  const page = await context.newPage()
  const mismatches = hydrationMismatches(page)
  const paths = ['/', '/guide', '/faq', '/news', `/news/${article!.slug}`, '/changelog', '/strings', '/addons', '/about', '/imprint', '/privacy',
    '/status', '/submit-preset', '/configurator', '/forever', '/forever/guide', '/forever/download', '/forever/strings', '/no-such-page']
  for (const path of paths) {
    await page.goto(path)
    await hydrated(page)
    await expect(page.getByText(`Logged in as ${ADMIN_USER}`), path).toBeVisible()
    await expect(page.getByRole('link', { name: 'Admin', exact: true }), path).toBeVisible()
    await expect(page.getByRole('link', { name: 'Admin login' }), path).toHaveCount(0)
  }
  await page.goto('/faq')
  await expect(page.getByRole('link', { name: 'Edit FAQ' })).toBeVisible()
  expect(mismatches).toEqual([])
  await page.close()
})

test('a click on Admin login while the session is still being checked ends in the admin, not at the login form', async () => {
  const page = await context.newPage()
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  let requests = 0
  await page.route('**/api/v1/auth/session', async (route) => { requests++; await held; await route.continue() })
  await page.goto('/about')
  const login = page.getByRole('link', { name: 'Admin login' })
  await expect.poll(() => requests).toBe(1)
  await login.click()
  await expect(page).toHaveURL(/\/admin\/login$/)
  await expect(page.getByRole('button', { name: /sign in/i }).first()).toBeVisible()
  release()
  await expect(page).toHaveURL(/\/admin$/)
  expect(requests).toBe(1)
  await page.close()
})

test('users: create, cancel the delete, then delete', async () => {
  const name = `${tag}user`
  const page = await open('/admin/system/users', /^Users$/)
  await page.getByRole('button', { name: 'New User' }).click()
  await dialog(page).getByPlaceholder('admin').fill(name)
  await dialog(page).locator('input[type="password"]').fill('Test-Password-1')
  await dialog(page).getByRole('button', { name: 'Create' }).click()
  await expect(row(page, name)).toBeVisible()

  await row(page, name).getByRole('button', { name: 'Delete' }).click()
  await expect(dialog(page)).toContainText(name)
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(row(page, name)).toBeVisible()

  await row(page, name).getByRole('button', { name: 'Delete' }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, name)).toHaveCount(0)
  expect((await get<Array<{ username: string }>>('/api/v1/admin/users')).some(u => u.username === name)).toBe(false)
  await page.close()
})

test('changelog: an incomplete entry is refused, then create, publish and delete', async () => {
  const version = `0.0.1-${tag}`
  const stored = async () => (await get<Array<{ version: string, isPublished: boolean }>>('/api/v1/admin/changelogs')).find(c => c.version === version)
  const page = await open('/admin/content/changelog', /^Changelog$/)
  await page.getByRole('button', { name: 'New Entry' }).click()
  await dialog(page).getByPlaceholder('e.g. 2.1.0 or auto').fill(version)
  await dialog(page).getByRole('button', { name: 'Create Entry' }).click()
  await expect(dialog(page)).toContainText('Version and content are required')
  await dialog(page).locator('[contenteditable="true"]').click()
  await page.keyboard.type('First line of the note')
  await dialog(page).getByRole('button', { name: 'Create Entry' }).click()
  await expect(dialog(page)).toHaveCount(0)

  await page.getByPlaceholder('Search...').fill(version)
  await expect(row(page, version)).toContainText('Draft')
  expect((await stored())?.isPublished).toBe(false)
  await row(page, version).getByRole('button', { name: `Publish Version ${version}`, exact: true }).click()
  await expect(row(page, version)).toContainText('Live')
  expect((await stored())?.isPublished).toBe(true)

  await row(page, version).getByRole('button', { name: `Delete Version ${version}`, exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, version)).toHaveCount(0)
  expect(await stored()).toBeUndefined()
  await page.close()
})

test('addons: manual entry, hide, edit and delete', async () => {
  const slug = `${tag}-addon`
  const stored = async () => (await get<Array<{ slug: string, isVisible: boolean, name: string }>>('/api/v1/admin/addons')).find(a => a.slug === slug)
  const page = await open('/admin/data/addons', /^Addon Catalogue$/)
  await page.getByRole('button', { name: 'Manual entry' }).click()
  await expect(dialog(page).getByRole('button', { name: 'Save' })).toBeDisabled()
  await dialog(page).getByPlaceholder('lowercase-kebab-case').fill(slug)
  await dialog(page).locator('input').nth(2).fill(`Addon ${tag}`)
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(row(page, `Addon ${tag}`)).toBeVisible()

  await row(page, `Addon ${tag}`).getByRole('button', { name: `Hide Addon ${tag}` }).click()
  // The default filter only lists addons that are on the site.
  await expect(row(page, `Addon ${tag}`)).toHaveCount(0)
  expect((await stored())?.isVisible).toBe(false)
  await page.getByRole('combobox', { name: 'Filter by state' }).click()
  await page.getByRole('option', { name: 'All rows' }).click()
  await row(page, `Addon ${tag}`).getByRole('button', { name: `Edit Addon ${tag}` }).click()
  await expect(dialog(page).getByPlaceholder('lowercase-kebab-case')).toBeDisabled()
  await dialog(page).locator('input').nth(2).fill(`Renamed ${tag}`)
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(row(page, `Renamed ${tag}`)).toBeVisible()

  await row(page, `Renamed ${tag}`).getByRole('button', { name: `Delete Renamed ${tag}` }).click()
  await expect(dialog(page)).toContainText('the next sync will recreate it')
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, `Renamed ${tag}`)).toHaveCount(0)
  expect(await stored()).toBeUndefined()
  await page.close()
})

test('custom fields: required values, create and delete', async () => {
  const page = await open('/admin/system/fields', /^Fields$/)
  await page.getByRole('button', { name: 'New Field' }).click()
  await dialog(page).getByRole('button', { name: 'Create' }).click()
  await expect(dialog(page)).toContainText('Label and field name are required')
  await dialog(page).getByPlaceholder('e.g. Patch Version').fill(`Field ${tag}`)
  await dialog(page).getByPlaceholder('e.g. patch_version').fill(`f_${tag}`)
  await dialog(page).getByRole('button', { name: 'Create' }).click()
  await expect(row(page, `f_${tag}`)).toContainText(`Field ${tag}`)
  await row(page, `f_${tag}`).getByRole('button').last().click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, `f_${tag}`)).toHaveCount(0)
  await page.close()
})

test('strings: create, copy, hide, delete one and delete a selection', async () => {
  test.setTimeout(60_000)
  const stored = async () => (await get<Array<{ id: number, addon: string, profile: string, isVisible: boolean }>>('/api/v1/admin/profiles')).filter(p => p.addon === tag)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const page = await open('/admin/strings/profiles?action=create', /^Addon Profiles$/)
  await dialog(page).getByPlaceholder('e.g. EllesmereUI, BigWigs').fill(tag)
  await dialog(page).getByPlaceholder('e.g. MagguuUI Default').fill('One')
  await dialog(page).getByPlaceholder('Import string...').fill(`STRING-${tag}`)
  await dialog(page).getByRole('button', { name: 'Save' }).click()
  await expect(dialog(page)).toHaveCount(0)
  for (const profile of ['Two', 'Three']) {
    const res = await context.request.post('/api/v1/admin/profiles', { data: { addon: tag, profile, string: 'x', sortOrder: 0, isVisible: true } })
    expect(res.ok()).toBe(true)
  }
  // Not reload(): the URL may still carry ?action=create, which opens the dialog again.
  await page.goto('/admin/strings/profiles')
  await page.getByPlaceholder('Search addon or profile').fill(tag)
  await expect(row(page, tag)).toHaveCount(3)

  const [one] = (await stored()).filter(p => p.profile === 'One')
  await row(page, 'One').getByRole('button', { name: `Copy entry ${one!.id}` }).click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(`STRING-${tag}`)
  await row(page, 'One').getByRole('switch').click()
  await expect.poll(async () => (await stored()).find(p => p.profile === 'One')?.isVisible).toBe(false)

  await row(page, 'One').getByRole('button', { name: `Delete entry ${one!.id}` }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, tag)).toHaveCount(2)

  for (const name of ['Two', 'Three']) await row(page, name).locator('input[type="checkbox"]').check()
  await expect(page.locator('main')).toContainText('2 selected')
  await page.locator('main').getByRole('button', { name: 'Delete 2' }).click()
  await expect(dialog(page)).toContainText('Delete 2 profiles?')
  await dialog(page).getByRole('button', { name: 'Delete 2' }).click()
  await expect(row(page, tag)).toHaveCount(0)
  expect(await stored()).toEqual([])
  await page.close()
})

test('settings: edits show the save bar, Save stores them, Reset only touches the form', async () => {
  const before = await get<Record<string, string>>('/api/v1/admin/settings')
  const page = await open('/admin/system/settings', /^Settings$/)
  try {
    await expect(page.getByText('Unsaved changes')).toHaveCount(0)
    await page.getByPlaceholder('New update is live').fill(`Banner ${tag}`)
    await expect(page.getByText('Unsaved changes')).toBeVisible()
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByText('Settings saved').first()).toBeVisible()
    await expect(page.getByText('Unsaved changes')).toHaveCount(0)
    expect((await get<Record<string, string>>('/api/v1/admin/settings')).banner_text).toBe(`Banner ${tag}`)

    await page.getByRole('tab', { name: 'Data & Backup' }).click()
    await page.getByRole('button', { name: 'Reset to Defaults' }).click()
    await dialog(page).getByRole('button', { name: 'Reset' }).click()
    await expect(page.getByText('Unsaved changes')).toBeVisible()
    expect((await get<Record<string, string>>('/api/v1/admin/settings')).banner_text).toBe(`Banner ${tag}`)

    // Leaving with unsaved edits asks first; dismissing keeps the page.
    page.once('dialog', d => d.dismiss())
    await page.locator('aside').getByRole('link', { name: 'Dashboard', exact: true }).click()
    await expect(page).toHaveURL(/\/admin\/system\/settings/)
  } finally {
    await context.request.put('/api/v1/admin/settings', { data: before })
    await page.close()
  }
})

test('query changes keep the page: unsaved settings survive a tab switch, the activity search keeps focus', async () => {
  const page = await open('/admin/system/settings', /^Settings$/)
  await page.getByPlaceholder('New update is live').fill(`Kept ${tag}`)
  await page.getByRole('tab', { name: 'SEO & Links' }).click()
  await expect(page).toHaveURL(/tab=seo/)
  await expect(page.getByText('Unsaved changes')).toBeVisible()
  await page.getByRole('tab', { name: 'General' }).click()
  await expect(page.getByPlaceholder('New update is live')).toHaveValue(`Kept ${tag}`)
  await page.close()

  const log = await open('/admin/system/activity', /^Activity$/)
  const search = log.getByPlaceholder('Search...')
  await search.click()
  await log.keyboard.type('ad')
  await expect(log).toHaveURL(/search=ad/)
  await log.keyboard.type('min')
  await expect(log).toHaveURL(/search=admin/)
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('admin')
  await log.locator('aside').getByRole('link', { name: 'Activity', exact: true }).click()
  await expect(search).toHaveValue('')
  await log.close()
})

test('the palette action "New Update" opens the form again on a page that is already open', async () => {
  const page = await open('/admin/content/changelog?action=create', /^Changelog$/)
  await expect(dialog(page)).toContainText('New Entry')
  await expect(page).toHaveURL(/\/admin\/content\/changelog$/)
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox', { name: 'Search admin pages and actions' }).fill('New Update')
  await page.keyboard.press('Enter')
  // The palette is a dialog too and is still closing.
  await expect(dialog(page).filter({ hasText: 'New Entry' })).toBeVisible()
  await page.close()
})

test('users: the second role is one the API accepts', async () => {
  const name = `${tag}viewer`
  const page = await open('/admin/system/users', /^Users$/)
  await page.getByRole('button', { name: 'New User' }).click()
  await dialog(page).getByPlaceholder('admin').fill(name)
  await dialog(page).locator('input[type="password"]').fill('Test-Password-1')
  await dialog(page).getByRole('combobox').click()
  await page.getByRole('option').nth(1).click()
  await dialog(page).getByRole('button', { name: 'Create' }).click()
  await expect(row(page, name)).toContainText('viewer')
  const user = (await get<Array<{ id: number, username: string, role: string }>>('/api/v1/admin/users')).find(u => u.username === name)
  expect(user?.role).toBe('viewer')
  expect((await context.request.delete(`/api/v1/admin/users/${user!.id}`)).ok()).toBe(true)
  await page.close()
})

// The layout was rendered with the default settings while the browser already had the real ones: with a notice set, every
// visitor got a page without it in the HTML and a hydration mismatch.
test('a site notice is in the server HTML and hydrates without a mismatch, for visitors and for an admin', async ({ browser }) => {
  test.setTimeout(120_000)
  const before = await get<Record<string, string>>('/api/v1/admin/settings')
  const notice = `Notice ${tag}`
  const visitor = await browser.newContext()
  try {
    expect((await context.request.put('/api/v1/admin/settings', { data: { ...before, banner_text: notice } })).ok()).toBe(true)
    for (const path of ['/', '/news', '/privacy', '/forever', '/no-such-page']) {
      const html = (await (await visitor.request.get(path, { headers: { accept: 'text/html' } })).text()).replace(/<script[\s\S]*?<\/script>/g, '')
      expect(html, path).toContain(notice)
    }
    for (const who of [visitor, context]) {
      const page = await who.newPage()
      const mismatches = hydrationMismatches(page)
      for (const path of ['/about', '/']) {
        await page.goto(path)
        await hydrated(page)
        await expect(page.locator('.mg-notice', { hasText: notice }), path).toBeVisible()
        await expect(page.getByText(`Logged in as ${ADMIN_USER}`), path).toHaveCount(who === context ? 1 : 0)
      }
      expect(mismatches).toEqual([])
      await page.close()
    }
  } finally {
    await context.request.put('/api/v1/admin/settings', { data: before })
    await visitor.close()
  }
})

test('settings: Ctrl+S saves the edit, and nothing is sent without one', async () => {
  const banner = async () => (await get<Record<string, string>>('/api/v1/admin/settings')).banner_text ?? ''
  const before = await banner()
  const page = await open('/admin/system/settings', /^Settings$/)
  let puts = 0
  page.on('request', (r) => { if (r.method() === 'PUT' && r.url().endsWith('/api/v1/admin/settings')) puts++ })
  const field = page.getByPlaceholder('New update is live')
  await field.press('Control+s')
  expect(puts).toBe(0)
  await field.fill(`Saved ${tag}`)
  await field.press('Control+s')
  await expect(page.getByText('Unsaved changes')).toHaveCount(0)
  expect(await banner()).toBe(`Saved ${tag}`)
  await field.fill(before)
  await field.press('Control+s')
  await expect(page.getByText('Unsaved changes')).toHaveCount(0)
  expect(await banner()).toBe(before)
  expect(puts).toBe(2)
  await page.close()
})

test('visitor log and Web Vitals carry their own name in breadcrumb, tab and sidebar', async () => {
  for (const [path, heading, name] of [['/admin/system/visitors', /^Visitors$/, 'Visitor log'], ['/admin/system/vitals', /^Web Vitals$/, 'Web Vitals']] as const) {
    const page = await open(path, heading)
    await expect(page.getByTestId('admin-breadcrumb-current')).toHaveText(name)
    await expect(page.locator('aside').getByRole('link', { name, exact: true })).toBeVisible()
    await page.close()
  }
})
