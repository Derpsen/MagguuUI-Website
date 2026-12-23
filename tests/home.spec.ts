import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { hydrated } from './support/hydrated'

/** Fresh load per window size: right after setViewportSize the stage still has its old height and camera position. */
async function openHome(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await page.goto('/')
  await hydrated(page)
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.stage__camera img').evaluate((img: HTMLImageElement) => img.decode())
}
const settled = (page: Page) => page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

/** Home: what it looks like, which class, how to install, what you need. */
test('hero: one H1, CurseForge is the one gold button, three steps, link to the guide', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('section[aria-label="Hero"]')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toContainText('MagguuUI')
  expect(await page.locator('h1').evaluate((el) => {
    const range = document.createRange()
    const visible = [...el.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    if (!visible) return 'no text'
    range.selectNodeContents(visible)
    const text = range.getBoundingClientRect()
    let node: Element | null = el
    while (node) {
      const style = getComputedStyle(node)
      if (/\b(hidden|clip)\b/.test(`${style.overflowX} ${style.overflowY}`)) {
        const box = node.getBoundingClientRect()
        if (text.top < box.top - 0.5 || text.bottom > box.bottom + 0.5 || text.left < box.left - 0.5 || text.right > box.right + 0.5) return node.getAttribute('class') || node.tagName
      }
      node = node.parentElement
    }
    return text.height > 0 ? '' : 'empty'
  }), 'home heading is clipped').toBe('')
  await expect(page.locator('main .mg-btn--primary')).toHaveCount(1)
  await expect(hero.getByRole('link', { name: 'Get it on CurseForge' })).toHaveAttribute('href', /curseforge\.com/)
  await expect(page.getByTestId('home-hero-steps').locator('li')).toHaveCount(3)
  await expect(page.getByTestId('home-hero-steps')).toContainText('Apply Magguu profiles')
  await expect(page.locator('[data-cta="hero-setup"]')).toHaveAttribute('href', '/guide')
})

test('hero bar: each part comes into view, keys 1 to 5 work over the picture, Escape goes back and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await hydrated(page)
  const hero = page.locator('section[aria-label="Hero"]')
  const parts = hero.getByRole('group', { name: 'Look closer at one part' }).getByRole('button')
  const names = ['Nameplates', 'Unit frames', 'Cooldowns', 'Action bars', 'Buffs and map']
  await expect(parts).toHaveCount(names.length)
  for (const [index, name] of names.entries()) {
    const button = parts.nth(index)
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    const heading = hero.locator('.stage__caption h2')
    await expect(heading).toHaveText(name)
    expect(await heading.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      const text = range.getBoundingClientRect()
      if (text.width === 0 || text.height === 0) return 'empty'
      let node: Element | null = el
      while (node) {
        const style = getComputedStyle(node)
        if (/\b(hidden|clip)\b/.test(`${style.overflowX} ${style.overflowY}`)) {
          const box = node.getBoundingClientRect()
          if (text.top < box.top - 0.5 || text.bottom > box.bottom + 0.5 || text.left < box.left - 0.5 || text.right > box.right + 0.5) return node.getAttribute('class') || node.tagName
        }
        node = node.parentElement
      }
      return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 ? 'scroll' : ''
    }), `${name} heading is clipped`).toBe('')
    const inside = await hero.evaluate((el) => {
      const spot = el.querySelector('.stage__spot')!.getBoundingClientRect()
      const view = el.querySelector('.stage__view')!.getBoundingClientRect()
      // Parts at the edge of the screen carry a few pixels of padding beyond it.
      return spot.left >= view.left - 20 && spot.right <= view.right + 20 && spot.top >= view.top - 20 && spot.bottom <= view.bottom + 20
    })
    expect(inside, `part ${index + 1} is in view`).toBe(true)
  }
  await page.keyboard.press('2')
  await expect(parts.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(parts.nth(1)).toHaveAttribute('aria-pressed', 'false')
  await expect(parts.nth(1)).toBeFocused()
})

test('caption stays off the marked part at medium widths', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const hero = page.locator('section[aria-label="Hero"]')
  const parts = hero.getByRole('group', { name: 'Look closer at one part' }).getByRole('button')
  for (const [width, height] of [[861, 540], [900, 768], [1024, 768], [1100, 800], [1440, 900]] as const) {
    await openHome(page, width, height)
    const clear = await hero.evaluate((el) => {
      const copy = el.querySelector('.stage__copy')!.getBoundingClientRect()
      const bar = el.querySelector('.stage__bar')!.getBoundingClientRect()
      return bar.top - copy.bottom >= -0.5 && document.documentElement.scrollWidth <= window.innerWidth + 1
    })
    expect(clear, `${width}x${height} headline covers the bar or the page overflows`).toBe(true)
    // At rest the picture has to show: a veil over all of it leaves the right third one flat colour.
    const box = (await hero.locator('.stage__view').boundingBox())!
    const { channels } = await sharp(await page.screenshot({ clip: { x: box.x + box.width * 0.67, y: box.y, width: box.width * 0.33, height: Math.min(box.height, height - box.y) } })).stats()
    expect(Math.max(...channels.map(channel => channel.stdev)), `${width}x${height} the resting picture is covered`).toBeGreaterThan(10)
    for (let index = 0; index < 5; index++) {
      const button = parts.nth(index)
      await button.click()
      await expect(hero.locator('.stage__caption h2')).toHaveText((await button.innerText()).replace(/^\d\s*/, '').trim())
      await settled(page)
      const overlap = await hero.evaluate((el) => {
        const img = el.querySelector('.stage__camera img')!.getBoundingClientRect()
        const spot = el.querySelector('.stage__spot')!.getBoundingClientRect()
        const caption = el.querySelector('.stage__caption')!.getBoundingClientRect()
        const padX = 8 * img.width / 2000
        const padY = 8 * img.height / 1125
        const left = spot.left + padX
        const top = spot.top + padY
        const right = spot.right - padX
        const bottom = spot.bottom - padY
        return [
          Math.round(Math.max(0, Math.min(caption.right, right) - Math.max(caption.left, left))),
          Math.round(Math.max(0, Math.min(caption.bottom, bottom) - Math.max(caption.top, top))),
        ]
      })
      const [across = 0, down = 0] = overlap
      expect(across * down, `${width}x${height} part ${index + 1} overlaps ${across}×${down}`).toBe(0)
    }
  }
})

test('the version line leaves no word or version number alone in a line', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [861, 540], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]] as const) {
    await openHome(page, width, height)
    // Pin the text: the changelog in the test database is not the published one, and the line breaks depend on it.
    const lines = await page.getByTestId('home-trust-line').evaluate((el) => {
      const spans = el.querySelectorAll('span')
      spans[0]!.textContent = 'Free for\u00A0WoW\u00A0Retail and WoW\u00A0Forever.'
      spans[1]!.textContent = 'Version 12.1.10, 3\u00A0December\u00A02026, ready for\u00A0WoW\u00A012.1.7.'
      const found: { bottom: number, text: string }[] = []
      for (const span of spans) {
        const node = span.firstChild as Text
        for (let i = 0; i < node.data.length; i++) {
          const range = document.createRange()
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          const rect = range.getBoundingClientRect()
          if (!rect.width) continue
          let line = found.find(entry => Math.abs(entry.bottom - rect.bottom) < 4)
          if (!line) found.push(line = { bottom: rect.bottom, text: '' })
          line.text += node.data[i]
        }
      }
      return found.map(line => line.text.trim())
    })
    // The number of lines is not asserted: the dev server renders a wider fallback font than the build.
    for (const line of lines) expect(line.split(/\s+/).length, `${width}: ${lines.join(' | ')}`).toBeGreaterThan(2)
    if (width >= 861) expect(lines[0], String(width)).toMatch(/Forever\.$/)
  }
})

test('the bar never moves: the caption lies over the picture, on the text edge', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const hero = page.locator('section[aria-label="Hero"]')
  const parts = hero.getByRole('group', { name: 'Look closer at one part' }).getByRole('button')
  const measure = () => hero.evaluate((el) => {
    const rect = (selector: string) => el.querySelector(selector)!.getBoundingClientRect()
    const stage = el.getBoundingClientRect()
    return { bar: Math.round(rect('.stage__bar').top - stage.top), stage: Math.round(stage.height), copyLeft: Math.round(rect('.stage__copy').left), captionLeft: Math.round(rect('.stage__caption').left) }
  })
  for (const [width, height] of [[861, 540], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]] as const) {
    await openHome(page, width, height)
    const rest = await measure()
    for (let index = 0; index < 5; index++) {
      await parts.nth(index).click()
      await expect(parts.nth(index)).toHaveAttribute('aria-pressed', 'true')
      await settled(page)
      const open = await measure()
      expect({ bar: open.bar, stage: open.stage }, `${width}x${height} part ${index + 1} moves the page`).toEqual({ bar: rest.bar, stage: rest.stage })
      expect(open.captionLeft, `${width}x${height} part ${index + 1} caption is off the text edge`).toBe(rest.copyLeft)
    }
  }
})

test('classes: picking one names its specs, the button copies exactly the string from the API', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const list = await (await page.request.get('/api/v1/layouts?view=meta')).json() as { data: Array<{ id: number, className: string, spec: string | null }> }
  const row = list.data.find(item => list.data.filter(other => other.className === item.className).length === 1)
  test.skip(!row, 'needs a class with one shared layout')
  await page.goto('/')
  await hydrated(page)
  const section = page.getByTestId('home-classes')
  await section.getByRole('button', { name: row!.className, exact: true }).click()
  await section.getByRole('button', { name: `Copy layout: ${row!.className}` }).click()
  await expect(section.getByRole('status')).toHaveText(`${row!.className} layout copied`)
  const full = await (await page.request.get(`/api/v1/layouts/${row!.id}`)).json() as { data: { importString: string } }
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(full.data.importString)
})

test('home works without JavaScript on a narrow screen and has no horizontal scroll', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } })
  const page = await context.newPage()
  await page.goto('http://localhost:3000/')
  await expect(page.locator('h1')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  await context.close()
})

/**
 * The public shell clips horizontal overflow, so the check above cannot see content that is merely clipped. Look at the real boxes instead: no element may extend past the viewport (or start left of it).
 */
for (const width of [320, 360, 390]) {
  test(`home: no element is wider than the ${width}px viewport (clipped overflow counts)`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 800 } })
    const page = await context.newPage()
    await page.goto('/')
    await hydrated(page)
    await expect(page.getByTestId('home-addon-list')).toBeVisible()
    const offenders = await page.evaluate((vw) => {
      const out: string[] = []
      for (const el of Array.from(document.querySelectorAll('main *, .home *'))) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 && r.height === 0) continue
        if (r.width <= 1 && r.height <= 1) continue // sr-only text (1px, clipped)
        // Pictures that are cropped on purpose: the hero camera and the Setup window cut out of the full screenshot.
        if (el.closest('.stage__camera, .home-setup .shot-trigger')) continue
        if (r.right > vw + 0.5 || r.left < -0.5) {
          const cls = (el.getAttribute('class') || '').split(/\s+/).slice(0, 2).join('.')
          out.push(`${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} ${Math.round(r.left)}..${Math.round(r.right)}`)
        }
      }
      return out.slice(0, 8)
    }, width)
    expect(offenders, `elements outside ${width}px`).toEqual([])
    await context.close()
  })
}

/**
 * The font swap used to rewrap the hero at 320px (CLS 0.06-0.36). The dev server's own CSS injection makes a raw CLS
 * number meaningless here (the production build measures 0.0000, see AGENTS.md), so this test isolates the font effect:
 * the woff2 files arrive late, and the hero boxes must not move between the first frame and the settled page.
 */
test('home: late webfonts do not move the hero at 320px (font-display optional + metric-matched fallback)', async ({ browser }) => {
  for (let run = 0; run < 3; run++) {
    // reducedMotion: the hero rises in with a transform, which getBoundingClientRect would report as a move.
    const context = await browser.newContext({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.route('**/*.woff2*', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 1500))
      await route.continue()
    })
    // Not 'load': preloaded fonts delay it, which would hide exactly the late swap this test is about.
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1')).toBeVisible()
    // The dev server injects component CSS with JS: wait until the hero styles are in, so only the font can still move things.
    await page.waitForFunction(() => { const el = document.querySelector('.home-title'); return !!el && getComputedStyle(el).fontWeight === '800' })
    const probe = () => page.evaluate(() => {
      const box = (sel: string) => {
        const r = document.querySelector(sel)?.getBoundingClientRect()
        return r ? { top: Math.round(r.top + scrollY), height: Math.round(r.height) } : null
      }
      const h1 = box('h1')!
      const sub = box('.home-copy')!
      const cta = box('[data-download="curseforge"]')!
      // Relative geometry: anything above the hero (banners, header) may legitimately arrive later; the font must not.
      return { h1Height: h1.height, subHeight: sub.height, h1ToSub: sub.top - h1.top, subToCta: cta.top - sub.top }
    })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const first = await probe()
    await hydrated(page)
    await page.waitForTimeout(2500)
    const settled = await probe()
    for (const key of Object.keys(first) as Array<keyof typeof first>) {
      expect(Math.abs(settled[key] - first[key]), `run ${run}: ${key} moved (${first[key]} -> ${settled[key]})`).toBeLessThanOrEqual(1)
    }
    await context.close()
  }
})

test('home: the camera only glides without a reduced-motion preference', async ({ browser }) => {
  for (const [reducedMotion, expected] of [['reduce', /^(0s|1e-05s|0\.00001s)$/], ['no-preference', /^0\.9s$/]] as const) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion })
    const page = await context.newPage()
    await page.goto('/')
    await hydrated(page)
    expect(await page.locator('.stage__camera').evaluate(el => getComputedStyle(el).transitionDuration)).toMatch(expected)
    await context.close()
  }
})
