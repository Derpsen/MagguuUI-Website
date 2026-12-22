import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { contrastRatio } from '../../utils/contrast'

/**
 * Design system tokens (assets/css/tokens.css): every text colour must clear WCAG AA on every surface it can sit on,
 * in both themes. The file is parsed, so a changed hex that breaks a pair fails here before axe does.
 */
const css = readFileSync(join(process.cwd(), 'assets/css/tokens.css'), 'utf8')

function themeBlock(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  assert.ok(start >= 0, `${selector} block missing in tokens.css`)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  const out: Record<string, string> = {}
  for (const m of body.matchAll(/--mg-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]!] = m[2]!
  return out
}

const THEMES = {
  dark: themeBlock('html.dark .public-shell'),
  light: themeBlock('html:not(.dark) .public-shell'),
}
/** The admin shell keeps its own palette under the same names; it has to clear the same bar. */
const ADMIN_THEMES = {
  dark: themeBlock('html.dark .admin-shell'),
  light: themeBlock('html:not(.dark) .admin-shell'),
}
const SURFACES = ['bg', 'surface', 'surface-2', 'surface-3']
const TEXT = ['fg', 'fg-muted', 'fg-subtle', 'accent-text', 'warn', 'danger']

describe('design tokens: contrast', () => {
  for (const [theme, t] of [...Object.entries(THEMES), ...Object.entries(ADMIN_THEMES).map(([name, tokens]) => [`admin ${name}`, tokens] as const)]) {
    it(`${theme}: text tokens are AA (4.5:1) on every surface`, () => {
      for (const surface of SURFACES) {
        assert.ok(t[surface], `${theme} ${surface} missing`)
        for (const text of TEXT) {
          assert.ok(t[text], `${theme} ${text} missing`)
          const ratio = contrastRatio(t[text]!, t[surface]!)
          assert.ok(ratio >= 4.5, `${theme}: ${text} ${t[text]} on ${surface} ${t[surface]} = ${ratio.toFixed(2)}`)
        }
      }
    })

    it(`${theme}: text on the accent button is AA`, () => {
      const ratio = contrastRatio(t['on-accent']!, t['accent']!)
      assert.ok(ratio >= 4.5, `${theme}: on-accent ${t['on-accent']} on accent ${t['accent']} = ${ratio.toFixed(2)}`)
    })

    it(`${theme}: focus ring has 3:1 against the page (WCAG 1.4.11)`, () => {
      const ratio = contrastRatio(t['focus']!, t['bg']!)
      assert.ok(ratio >= 3, `${theme}: focus ${t['focus']} on bg = ${ratio.toFixed(2)}`)
    })
  }

  it('dark and light define the same token names', () => {
    assert.deepEqual(Object.keys(THEMES.dark).sort(), Object.keys(THEMES.light).sort())
  })

  it('body background literals in main.css match --mg-bg', () => {
    const main = readFileSync(join(process.cwd(), 'assets/css/main.css'), 'utf8')
    assert.match(main, new RegExp(`html\\.dark body \\{\\s*background: ${THEMES.dark.bg};`))
    assert.match(main, new RegExp(`html\\.light body \\{\\s*background: ${THEMES.light.bg};`))
  })
})

/** Shell rules that live in CSS or templates and cannot be seen by the colour tests above (Code-Review LOWs of PR 1). */
describe('design system: shell source rules', () => {
  const ui = readFileSync(join(process.cwd(), 'assets/css/ui.css'), 'utf8')
  const layout = readFileSync(join(process.cwd(), 'layouts/default.vue'), 'utf8')

  it('skip link: accent fill + on-accent text (AA pair, tested above), not white on teal', () => {
    const block = ui.match(/\.mg-skip:focus \{([^}]*)\}/)?.[1] ?? ''
    assert.match(block, /background:\s*var\(--mg-accent\)/)
    assert.match(block, /color:\s*var\(--mg-on-accent\)/)
    assert.match(layout, /class="mg-skip /)
    assert.doesNotMatch(layout, /focus:bg-brand|focus:text-white/)
    for (const [theme, t] of Object.entries(THEMES)) {
      assert.ok(contrastRatio(t['on-accent']!, t['accent']!) >= 4.5, `${theme}: skip link pair`)
    }
  })

  it('ad region only takes margin when an ad rendered', () => {
    assert.match(ui, /\.mg-ad-region:has\(> \.ad-banner\) \{ margin-top/)
    assert.doesNotMatch(ui, /\.mg-ad-region \{ margin-top/)
  })

  it('header is exactly the header height: hairline is a shadow, not a border', () => {
    const block = ui.match(/\.mg-header \{([^}]*)\}/)?.[1] ?? ''
    assert.match(block, /box-shadow:\s*inset 0 -1px 0/)
    assert.doesNotMatch(block, /border-bottom/)
  })

  it('admin live preview frame uses the flat shell (no glow, no grid)', () => {
    assert.match(ui, /\.public-shell--flat::before,\s*\.public-shell--flat::after \{ content: none; \}/)
    const pages = readFileSync(join(process.cwd(), 'pages/admin/content/pages.vue'), 'utf8')
    assert.match(pages, /admin-draft-preview__frame public-shell public-shell--flat/)
  })

  it('hamburger exposes expanded state and the controlled dialog; menu has a no-JS fallback', () => {
    assert.match(layout, /:aria-expanded="mobileOpen"/)
    assert.match(layout, /aria-controls="mobile-menu"/)
    assert.match(layout, /id="mobile-menu"/)
    assert.match(layout, /<details v-else class="mg-nojs-menu/)
    assert.match(layout, /setScrollLock\(document\.documentElement, open\)/)
    assert.match(ui, /html\.mg-scroll-lock \{ overflow: hidden; \}/)
  })
})


/** Public look: flat petrol ground. These were the marks of the old template look, they must not creep back in. */
describe('public design: no decoration', () => {
  const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8')

  it('the public tokens define no glow, no shadow and no gradient', () => {
    for (const selector of ['html.dark .public-shell', 'html:not(.dark) .public-shell']) {
      const start = css.indexOf(`${selector} {`)
      const body = css.slice(start, css.indexOf('}', start))
      assert.doesNotMatch(body, /--mg-(?:glow|shadow|cta-shadow)/)
      assert.doesNotMatch(body, /gradient/)
    }
  })

  it('base components use no gradient, backdrop blur or letterspaced capitals', () => {
    const ui = read('assets/css/ui.css')
    assert.doesNotMatch(ui, /gradient\(|backdrop-filter|text-transform:\s*uppercase/)
  })

  it('home: moving the camera is a transition behind prefers-reduced-motion, nothing else moves', () => {
    const stage = read('components/HomeStage.vue')
    const style = stage.slice(stage.indexOf('<style'))
    const guarded = style.match(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/)?.[0] ?? ''
    assert.match(guarded, /\.stage__camera \{ transition: transform/)
    assert.equal([...style.matchAll(/transition:|animation:/g)].length, 1)
    assert.doesNotMatch(read('pages/index.vue'), /animation:|isDark/)
  })
})

/** Self-managed fonts (assets/css/fonts.css): the contract that keeps the font swap from shifting the layout. */
describe('fonts: no layout shift from the webfont swap', () => {
  const fonts = readFileSync(join(process.cwd(), 'assets/css/fonts.css'), 'utf8')
  const main = readFileSync(join(process.cwd(), 'assets/css/main.css'), 'utf8')
  const preload = readFileSync(join(process.cwd(), 'plugins/font-preload.ts'), 'utf8')
  const faces = [...fonts.matchAll(/@font-face \{([^}]*)\}/g)].map(m => m[1]!)

  it('every real face is font-display: optional, every fallback face is metric-matched', () => {
    const real = faces.filter(f => /url\(/.test(f))
    const fallback = faces.filter(f => /local\(/.test(f))
    assert.ok(real.length >= 10, 'Overpass and Jakarta 400/600/700/800 + Mono 400/700')
    for (const f of real) assert.match(f, /font-display:\s*optional/)
    assert.ok(fallback.length >= 6)
    for (const f of fallback) {
      assert.match(f, /size-adjust:\s*[\d.]+%/)
      assert.match(f, /ascent-override:\s*[\d.]+%/)
      assert.match(f, /descent-override:\s*[\d.]+%/)
      assert.match(f, /line-gap-override:\s*0%/)
    }
  })

  it('the font stacks put the metric-matched fallbacks right after the webfont', () => {
    assert.match(main, /--font-sans:\s*'Plus Jakarta Sans',\s*'MG Sans /)
    const ui = readFileSync(join(process.cwd(), 'assets/css/ui.css'), 'utf8')
    assert.match(ui, /--font-sans:\s*'Overpass',\s*'MG Pub /)
    assert.match(main, /--font-mono:\s*'JetBrains Mono',\s*'MG Mono /)
  })

  it('the faces the first screen needs are preloaded (optional only swaps in when the file is early)', () => {
    for (const w of ['400', '600', '700', '800']) assert.match(preload, new RegExp(`overpass-latin-${w}-normal\\.woff2`))
    assert.match(preload, /rel:\s*'preload'/)
    assert.match(preload, /crossorigin:\s*'anonymous'/)
  })

  it('@nuxt/fonts is kept out entirely (it would emit a second, swapping face)', () => {
    const cfg = readFileSync(join(process.cwd(), 'nuxt.config.ts'), 'utf8')
    assert.match(cfg, /ui: \{[\s\S]*?\bfonts: false,/)
    assert.doesNotMatch(cfg, /provider: 'none'/)
    assert.doesNotMatch(cfg, /fonts\.families|fonts: \{\s*families/)
  })

  it('keeps the local() fallback list short: every failed local() lookup is main-thread work in the hydration task (TBT)', () => {
    const local = faces.filter(f => /local\(/.test(f)).length
    // Six admin sans, three mono, three public. A family that no rendered text asks for costs nothing.
    assert.ok(local <= 12, `${local} local() fallback faces`)
    assert.doesNotMatch(fonts, /MG Sans Roboto/)
  })
})
