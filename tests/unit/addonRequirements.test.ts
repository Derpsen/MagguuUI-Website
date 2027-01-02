import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { ADDON_DEFAULTS } from '../../server/database/addonMetadata'
import { DEFAULT_FAQS, DEFAULT_GUIDE_CONTENT } from '../../server/database/defaultContent'
import { LEGACY_FAQ_MARKERS } from '../../server/utils/bootContentMarkers'
import {
  EUI_MIN_VERSION,
  EUI_TESTED_FOREVER,
  EUI_TESTED_RETAIL,
  WOW_INTERFACE_FOREVER,
  WOW_INTERFACE_RETAIL,
  WOW_PATCH_RETAIL,
} from '../../utils/addonRequirements'
import { ABOUT_DEFAULTS, HOME_HERO_EXTRA_DEFAULTS } from '../../utils/pageCopyDefaults'

describe('requirements shown on the site (values from Derpsen/MagguuUI main `2ad857e`, 2027-01-02)', () => {
  it('pins the values the addon repo states', () => {
    assert.equal(EUI_MIN_VERSION, '9.0.6')
    assert.equal(EUI_TESTED_RETAIL, '10.3')
    assert.equal(EUI_TESTED_FOREVER, '10.2.9')
    assert.equal(WOW_INTERFACE_RETAIL, '120107')
    assert.equal(WOW_PATCH_RETAIL, '12.1.7')
    assert.equal(WOW_INTERFACE_FOREVER, '16001')
  })

  it('keeps the WoW version FAQ on those values and repairs the old text once', () => {
    const faq = DEFAULT_FAQS.find(entry => entry.question === 'Which WoW version does MagguuUI support?')
    assert.ok(faq)
    assert.ok(faq.answer.includes(`Interface ${WOW_INTERFACE_RETAIL} (WoW ${WOW_PATCH_RETAIL})`))
    assert.ok(faq.answer.includes('Install the **latest EllesmereUI**'))
    assert.ok(faq.answer.includes(`technical minimum is EllesmereUI ${EUI_MIN_VERSION}`))
    assert.ok(faq.answer.includes(`Retail profiles are currently tested with EllesmereUI ${EUI_TESTED_RETAIL}`))
    assert.ok(faq.answer.includes(`Forever profiles with EllesmereUI ${EUI_TESTED_FOREVER}`))
    assert.doesNotMatch(faq.answer, /Classic and other flavors are not supported/)
    assert.ok(LEGACY_FAQ_MARKERS.some(m => m.category === 'general' && m.sortOrder === faq.sortOrder
      && m.marker === 'Classic and other flavors are not supported'))
  })

  it('replaces the previously shipped WoW version answer only when it is verbatim', () => {
    const faq = DEFAULT_FAQS.find(entry => entry.question === 'Which WoW version does MagguuUI support?')!
    const old = LEGACY_FAQ_MARKERS.filter(m => m.category === 'general' && m.sortOrder === faq.sortOrder && 'exact' in m && m.exact && m.marker.includes('tested with EllesmereUI 10.2.3, the Forever profiles with EllesmereUI 10.2.2'))
    assert.equal(old.length, 1)
    assert.equal(old[0]!.marker, faq.answer.replace(`EllesmereUI ${EUI_TESTED_RETAIL},`, 'EllesmereUI 10.2.3,').replace(`EllesmereUI ${EUI_TESTED_FOREVER}.`, 'EllesmereUI 10.2.2.'))
  })

  it('home and Forever pages read the constants instead of hardcoding versions', () => {
    const page = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')
    for (const path of ['pages/index.vue', 'pages/guide.vue', 'pages/forever/index.vue', 'pages/forever/guide.vue', 'pages/forever/download.vue']) {
      assert.match(page(path), /EUI_TESTED_(RETAIL|FOREVER)/, path)
      assert.match(page(path), /latest (EllesmereUI|version)/i, path)
      // The minimum is a technical limit, not the recommendation: it stays in the FAQ.
      assert.doesNotMatch(page(path), /EUI_MIN_VERSION|9\.0\.6/, path)
    }
  })

  it('recommends the latest EllesmereUI and names the minimum only as a limit', () => {
    const texts = [...DEFAULT_GUIDE_CONTENT.map(e => e.value), ...DEFAULT_FAQS.map(f => f.answer), JSON.stringify(ABOUT_DEFAULTS), ...ADDON_DEFAULTS.map(a => a.description ?? '')]
    for (const text of texts) {
      assert.doesNotMatch(text, /9\.0\.6\+|9\.0\.6 or newer/)
      if (text.includes(EUI_MIN_VERSION)) assert.match(text, /minimum/)
    }
    assert.equal(texts.filter(text => text.includes(EUI_MIN_VERSION)).length, 3)
  })

  it('gives the same way to unlock Tools everywhere: five clicks on the EllesmereUI banner', () => {
    const how = 'Click the EllesmereUI banner at the top of the options five times to unlock the sidebar row permanently.'
    assert.ok(ABOUT_DEFAULTS.features!.body!.includes(how))
    assert.ok(DEFAULT_FAQS.some(f => f.answer.includes(how)))
    const home = readFileSync(join(process.cwd(), 'pages/index.vue'), 'utf8')
    for (const text of [home, JSON.stringify(ABOUT_DEFAULTS), ...DEFAULT_FAQS.map(f => f.answer), ...DEFAULT_GUIDE_CONTENT.map(e => e.value)]) {
      assert.doesNotMatch(text, /(10|ten) (clicks|times)|MagguuUI header/)
    }
  })

  it('makes no license claim and names both clients', () => {
    const answer = (category: string, sortOrder: number) => DEFAULT_FAQS.find(f => f.category === category && f.sortOrder === sortOrder)!.answer
    assert.doesNotMatch(DEFAULT_FAQS.map(f => f.answer).join(' '), /GPL|open source/i)
    assert.match(answer('general', 1), /no paid tier, no premium content, and no ads/)
    assert.match(answer('general', 0), /Retail and \[WoW Forever\]/)
    assert.equal(HOME_HERO_EXTRA_DEFAULTS.eyebrow, 'Free for WoW Retail and WoW Forever')
    assert.match(ABOUT_DEFAULTS.intro!.body!, /Retail and <a href="\/forever">WoW Forever<\/a>/)
    assert.match(answer('addons', 4), /On \*\*Retail\*\*:[\s\S]*\]\(\/forever\/strings\)/)
    assert.match(answer('addons', 7), /On \*\*Retail\*\*[\s\S]*Aggro Check[\s\S]*DoT Coverage/)
  })
})
