import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { labelClientItems, notesForClient, parseChangelogClient, releaseTeaser, releasesForClient } from '../../utils/changelogClient'

const NOTES = `Ready for WoW 12.1.7.

### What's new

- **Retail** - **DoT Coverage** for every DoT class: a count like 3/5.
  Pick the debuffs per spec.
- **WoW Forever** - Polestar settings.

### Bug fixes

- **Retail** - Two-tone names switch right away.

### Install notes

- Open \`/mui\`.
- **WoW Forever WowUp:** Starter EllesmereUI.
- **Exports name Retail or WoW Forever at the top**: one line.`

describe('changelog by client', () => {
  it('accepts only the two known clients', () => {
    assert.equal(parseChangelogClient('retail'), 'retail')
    assert.equal(parseChangelogClient('forever'), 'forever')
    assert.equal(parseChangelogClient('classic'), null)
    assert.equal(parseChangelogClient(['retail']), null)
  })

  it('Forever: drops Retail items with their continuation lines and the heading that is left empty', () => {
    const out = notesForClient(NOTES, 'forever')
    assert.doesNotMatch(out, /DoT Coverage|Pick the debuffs|Two-tone|### Bug fixes/)
    assert.match(out, /### What's new\n\n- \*\*WoW Forever\*\* - Polestar settings\./)
    assert.match(out, /WoW Forever WowUp:/)
  })

  it('Retail: drops Forever items, keeps unmarked ones even when they name a client later in the text', () => {
    const out = notesForClient(NOTES, 'retail')
    assert.doesNotMatch(out, /Polestar|Forever WowUp/)
    assert.match(out, /DoT Coverage[\s\S]*Pick the debuffs[\s\S]*### Bug fixes[\s\S]*Two-tone/)
    assert.match(out, /Open `\/mui`\.[\s\S]*Exports name Retail/)
  })

  it('the Forever list ends at the first release that has a Forever line; the input is not changed', () => {
    const releases = [{ version: 'v3', content: '- Both.' }, { version: 'v2', content: NOTES }, { version: 'v1', content: '- Retail only times.' }]
    assert.deepEqual(releasesForClient(releases, 'forever').map(r => r.version), ['v3', 'v2'])
    assert.deepEqual(releasesForClient(releases, 'retail').map(r => r.version), ['v3', 'v2', 'v1'])
    assert.deepEqual(releasesForClient(releases, null), releases)
    assert.equal(releases[1]!.content, NOTES)
    assert.deepEqual(releasesForClient([{ content: '- Old.' }], 'forever'), [])
  })

  it('teaser: first clause of the first item, version numbers stay whole', () => {
    assert.equal(releaseTeaser(NOTES), 'DoT Coverage for every DoT class')
    assert.equal(releaseTeaser('### Breaking\n\n- **Required ElvUI version bumped to 15.12.** Earlier releases fail.'), 'Required ElvUI version bumped to 15.12')
    assert.equal(releaseTeaser('- Added **Keystone List** — a new tracker'), 'Added Keystone List')
    assert.equal(releaseTeaser('No list here.'), '')
  })

  it('turns the leading marker into a label and leaves other bold text alone', () => {
    assert.equal(labelClientItems('<li><strong>Retail</strong> - <strong>X</strong></li>'), '<li><span class="changelog-client">Retail:</span> <strong>X</strong></li>')
    assert.equal(labelClientItems('<p>marked <strong>Retail</strong> - only</p>'), '<p>marked <strong>Retail</strong> - only</p>')
  })
})
