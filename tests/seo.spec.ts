import { expect, test } from '@playwright/test'

/**
 * Sitemap, robots, per-page robots rules and OG images (@nuxtjs/sitemap,
 * @nuxtjs/robots, nuxt-og-image). The dev server is not "indexable" for the
 * robots module (Disallow: / outside production) unless asked with
 * ?mockProductionEnv, and it builds URLs from the request origin.
 */
test('sitemap.xml lists the public pages, never admin, api, feeds or query variants', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('xml')
  const xml = await res.text()
  // Dev answers with the request origin; production uses site.url (checked live).
  for (const path of ['/', '/strings', '/guide', '/addons', '/configurator', '/changelog', '/faq', '/news', '/about', '/imprint', '/privacy', '/forever', '/forever/guide', '/forever/download', '/forever/strings']) {
    expect(xml).toMatch(new RegExp(`<loc>https?://[^/<]+${path}</loc>`))
  }
  const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]!)
  const publishedNewsPaths = [
    '/news/midnight-season-2-mythic-plus-pool',
    '/news/midnight-november-hotfixes-class-tuning',
    '/news/echoes-of-the-worldcore-december-1',
    '/news/november-trading-post-sweet-tooth',
    '/news/wow-forever-now-live',
    '/news/midnight-12-1-5-mid-season',
    '/news/wow-forever-november-hotfixes',
    '/news/discord-guild-chat-linking',
    '/news/talebound-twisted-tales-december-1',
    '/news/wow-22nd-anniversary-celebration',
    '/news/taldramir-the-whispering-wood',
    '/news/magguuui-12-1-9-release',
    '/news/retail-wowup-optional-drops-premade-groups-filter',
    '/news/forever-wowup-optional-drops-handynotes',
    '/news/magguuui-wow-12-1-7-interface-120107',
    '/news/magguuui-ellesmereui-10-0-7-check',
    '/news/magguuui-12-1-10-release',
    '/news/retail-ellesmereui-10-2-3-check',
    '/news/forever-wowup-packs-december-2026',
    '/news/midnight-eclipse-12-2-mid-february',
    '/news/midnight-season-2-last-chance',
    '/news/wow-forever-raids-open-and-easier',
    '/news/wow-forever-hardcore-february-4',
    '/news/feast-of-winter-veil-2026',
    '/news/midnight-december-hotfixes',
  ]
  for (const path of publishedNewsPaths) {
    expect(locs.some(loc => loc.endsWith(path)), path).toBe(true)
  }
  expect(locs.filter(loc => /\/news\//.test(loc))).toHaveLength(publishedNewsPaths.length)
  expect(locs.join('\n')).not.toMatch(/\/admin|\/api\/|feed\.xml|atom\.xml|\?/)
  expect(locs.join('\n')).not.toMatch(/pouch-of-violet-dust-launch-celebration/)
  expect(locs.filter(loc => loc.endsWith('/meta') || loc.includes('/meta/'))).toEqual([])
  expect(xml.toLowerCase()).not.toContain('nuxtjs/sitemap')
  expect(xml).not.toContain('<xhtml:link')
})

test('robots.txt points at the sitemap and carries no module credit', async ({ request }) => {
  const res = await request.get('/robots.txt?mockProductionEnv')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('text/plain')
  const txt = await res.text()
  // ?mockProductionEnv makes the dev server answer with the production rules.
  expect(txt).toMatch(/Sitemap: https?:\/\/[^/\s]+\/sitemap\.xml/)
  expect(txt).toContain('Disallow: /admin/')
  expect(txt).toContain('Disallow: /api/')
  expect(txt).toContain('Allow: /')
  expect(txt.toLowerCase()).not.toContain('nuxt-robots')
})

test('the unfiltered changelog is indexable, filtered views are noindex', async ({ page, request }) => {
  // ?mockProductionEnv: the dev server answers with the production robots rules (robots 7.2+ marks every page noindex in dev).
  const plain = await request.get('/changelog?mockProductionEnv')
  expect(plain.headers()['x-robots-tag'] ?? '').not.toContain('noindex')
  const filtered = await request.get('/changelog?since=0.9.1&mockProductionEnv')
  expect(filtered.headers()['x-robots-tag']).toContain('noindex')
  await page.goto('/changelog?since=0.9.1')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})

test('admin login stays noindex and noarchive', async ({ request }) => {
  const res = await request.get('/admin/login')
  expect(res.headers()['x-robots-tag']).toContain('noindex')
  expect(res.headers()['x-robots-tag']).toContain('noarchive')
  const admin = await request.get('/admin')
  expect(admin.headers()['x-robots-tag']).toContain('noindex')
  expect(admin.headers()['x-robots-tag']).toContain('noarchive')
})

test('API responses are noindex, 404 pages never say index', async ({ request }) => {
  for (const path of ['/api/v1/faqs', '/api/v1/release-stamps', '/api/v1/does-not-exist']) {
    const res = await request.get(path)
    expect(res.headers()['x-robots-tag'], path).toContain('noindex')
  }
  const missing = await request.get('/this-page-does-not-exist')
  expect(missing.status()).toBe(404)
  const tag = missing.headers()['x-robots-tag'] ?? ''
  expect(tag).toContain('noindex')
  expect(tag).not.toMatch(/(^|,\s*)index/)
})

for (const path of ['/guide', '/changelog', '/news']) {
  test(`${path} has its own OG image that renders as PNG`, async ({ page, request }) => {
    await page.goto(path)
    const og = await page.locator('meta[property="og:image"]').getAttribute('content')
    expect(og).toContain('/_og/')
    const res = await request.get(og!.replace('https://ui.magguu.xyz', ''))
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('image/png')
  })
}
