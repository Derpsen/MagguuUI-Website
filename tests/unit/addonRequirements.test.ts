import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_FAQS } from '../../server/database/defaultContent'
import { LEGACY_FAQ_MARKERS } from '../../server/utils/bootContentMarkers'
import {
  EUI_MIN_VERSION,
  EUI_TESTED_FOREVER,
  EUI_TESTED_RETAIL,
  WOW_INTERFACE_FOREVER,
  WOW_INTERFACE_RETAIL,
  WOW_PATCH_RETAIL,
} from '../../utils/addonRequirements'

describe('requirements shown on the site (values from Derpsen/MagguuUI main `d380428`, 2026-12-22)', () => {
  it('pins the values the addon repo states', () => {
    assert.equal(EUI_MIN_VERSION, '9.0.6')
    assert.equal(EUI_TESTED_RETAIL, '10.2.3')
    assert.equal(EUI_TESTED_FOREVER, '10.2.2')
    assert.equal(WOW_INTERFACE_RETAIL, '120107')
    assert.equal(WOW_PATCH_RETAIL, '12.1.7')
    assert.equal(WOW_INTERFACE_FOREVER, '16001')
  })

  it('keeps the WoW version FAQ on those values and repairs the old text once', () => {
    const faq = DEFAULT_FAQS.find(entry => entry.question === 'Which WoW version does MagguuUI support?')
    assert.ok(faq)
    assert.ok(faq.answer.includes(`Interface ${WOW_INTERFACE_RETAIL} (WoW ${WOW_PATCH_RETAIL})`))
    assert.ok(faq.answer.includes(`**EllesmereUI ${EUI_MIN_VERSION} or newer**`))
    assert.ok(faq.answer.includes(`EllesmereUI ${EUI_TESTED_RETAIL}`))
    assert.doesNotMatch(faq.answer, /Classic and other flavors are not supported/)
    assert.ok(LEGACY_FAQ_MARKERS.some(m => m.category === 'general' && m.sortOrder === faq.sortOrder
      && m.marker === 'Classic and other flavors are not supported'))
  })

  it('home and Forever pages read the constants instead of hardcoding versions', () => {
    const home = readFileSync(join(process.cwd(), 'pages/index.vue'), 'utf8')
    assert.match(home, /EUI_MIN_VERSION/)
    assert.doesNotMatch(home, /EllesmereUI 9\.0\.6/)
    const forever = readFileSync(join(process.cwd(), 'pages/forever/index.vue'), 'utf8')
    assert.match(forever, /EUI_TESTED_FOREVER/)
  })
})
