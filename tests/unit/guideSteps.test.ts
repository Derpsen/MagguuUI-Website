import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addonCatalogText, addonProfileLink, addonSourceLabel } from '../../utils/addonCatalog'
import { guideStepAid, guideStepHtml, guideStepTitle } from '../../utils/guideSteps'

describe('guide steps from the admin', () => {
  it('drops a typed number only when it is the number the page shows', () => {
    assert.equal(guideStepTitle('1. Install EllesmereUI', 0), 'Install EllesmereUI')
    assert.equal(guideStepTitle('3. Moved step', 0), '3. Moved step')
    assert.equal(guideStepTitle('5 man groups', 4), '5 man groups')
    assert.equal(guideStepTitle('', 2), 'Step 3')
  })

  it('marks slash commands, in markdown and in editor HTML, and nothing else', () => {
    assert.match(guideStepHtml('Open `/mui qol` at `0.58`'), /<code class="guide-cmd">\/mui qol<\/code> at <code>0\.58<\/code>/)
    assert.match(guideStepHtml('<p>Open <code>/mui</code></p>'), /<code class="guide-cmd">\/mui<\/code>/)
  })

  it('stays sanitized', () => {
    assert.doesNotMatch(guideStepHtml('<p>x</p><script>alert(1)</script><img src=x onerror=alert(1)>'), /script|onerror/)
  })

  it('finds the help for a step from its text', () => {
    assert.equal(guideStepAid('1. Install EllesmereUI', ''), 'ellesmereui')
    assert.equal(guideStepAid('2. Install MagguuUI', ''), 'magguuui')
    assert.equal(guideStepAid('3. Add optional raid tools', 'paste in WowUp'), 'packs')
    assert.equal(guideStepAid('4. Open Setup and Apply Magguu profiles', 'Open with `/mui`'), 'setup')
    assert.equal(guideStepAid('6. Commands and tools', '`/mui`'), null)
  })
})

describe('addon catalogue rows', () => {
  it('leaves out what the row already shows and keeps the rest', () => {
    assert.equal(addonCatalogText('Optional boss timers. MagguuUI applies its BigWigs profile when BigWigs is installed.'), 'Boss timers.')
    assert.equal(addonCatalogText('Optional map icons for HandyNotes. Listed with the WowUp optional addons in Setup. Magguu settings apply with HandyNotes.'), 'Map icons for HandyNotes. Magguu settings apply with HandyNotes.')
    assert.equal(addonCatalogText('Required. Install it. MagguuUI needs EllesmereUI 9.0.6 or newer.'), 'Install it. MagguuUI needs EllesmereUI 9.0.6 or newer.')
    assert.equal(addonCatalogText(null), '')
  })

  it('links the own profile, the shared one, or none', () => {
    assert.deepEqual(addonProfileLink('bigwigs'), { label: 'Magguu profile', href: '/strings?addon=BigWigs' })
    assert.deepEqual(addonProfileLink('littlewigs'), { label: 'BigWigs profile', href: '/strings?addon=BigWigs' })
    assert.equal(addonProfileLink('auctionator'), null)
  })

  it('names the download page by its host', () => {
    assert.equal(addonSourceLabel('https://www.curseforge.com/wow/addons/x'), 'CurseForge')
    assert.equal(addonSourceLabel('https://curseforge.com.evil.example/x'), 'Download')
    assert.equal(addonSourceLabel('nope'), 'Download')
  })
})
