/**
 * "Unreleased" addon notes have to disappear once their version is out, in whatever order the addon push, the GitHub
 * release and the website deploy arrive. In-memory database; a website deploy is a start with other shipped notes.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, describe, it } from 'node:test'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { initializeDatabase } from '../../server/database/bootstrap'
import { CURRENT_ADDON_CHANGELOG, PREVIOUS_ADDON_CHANGELOGS } from '../../server/database/defaultAddonChangelog'
import * as schema from '../../server/database/schema'
import { STALE_CURRENT_CHANGELOG_MARKERS } from '../../server/utils/bootContentMarkers'
import { parseAddonChangelog } from '../../server/utils/parseAddonChangelog'
import { applyAddonChangelog, settleUnreleasedChangelog } from '../../server/utils/changelogRelease'
import { runWebsiteBoot } from '../../server/utils/websiteBoot'

const shipped = { ...CURRENT_ADDON_CHANGELOG }
const NEXT = 'v99.1.0'
const LATER = 'v99.2.0'
const NOTES = '- Notes from GitHub, straight from the addon changelog.'
const SITE_NOTES = 'Notes for players, shipped with the website.'
const OLD_STAMP = 1_700_000_000

const file = (...sections: Array<[string, string]>) =>
  ['# Changelog', ...sections.map(([heading, notes]) => `## ${heading}\n\n${notes}\n`), `## ${shipped.version} (2026-12-03)\n\n- Raw notes of the current release.\n`].join('\n\n')
const PUSHED = file([`${NEXT} (2027-01-10)`, NOTES])

function site() {
  const sqlite = new Database(':memory:')
  initializeDatabase(sqlite)
  const db = drizzle(sqlite, { schema })
  const start = () => {
    const log = console.log
    console.log = () => {}
    try { runWebsiteBoot(db, sqlite, { shouldSyncSeededContent: false }) }
    finally { console.log = log }
  }
  type Row = { id: number, version: string, content: string, published: number, updatedAt: number, publishedAt: number }
  const rows = () => sqlite.prepare('SELECT id, version, content, is_published AS published, updated_at AS updatedAt, published_at AS publishedAt FROM changelogs ORDER BY id').all() as Row[]
  start()
  return {
    start,
    rows,
    row: (version: string) => rows().find(row => row.version === version),
    /** What /changelog shows below the releases. */
    unreleased: () => rows().filter(row => row.version === 'Unreleased' && row.published).map(row => row.content),
    push: (markdown: string) => applyAddonChangelog(db, markdown, 'main'),
    /** Same two steps as the release webhook and the admin pull: record the tag, then read the file at that tag. */
    release: (tag: string, markdown: string) => { checkRelease(tag); applyAddonChangelog(db, markdown, 'release') },
    /** The nightly run only records the latest release. */
    checkRelease,
    deploy: (version: string) => {
      Object.assign(CURRENT_ADDON_CHANGELOG, { version, content: SITE_NOTES, publishedAt: new Date('2027-01-10T00:00:00Z') })
      start()
    },
    edit: (version: string, content: string) => sqlite.prepare('UPDATE changelogs SET content = ?, content_en = ? WHERE version = ?').run(content, content, version),
    age: () => sqlite.prepare('UPDATE changelogs SET updated_at = ?').run(OLD_STAMP),
    add: (version: string, content: string) => sqlite.prepare('INSERT INTO changelogs (version, content, content_en, is_published, published_at) VALUES (?, ?, ?, 1, 1)').run(version, content, content),
  }
  function checkRelease(tag: string) {
    sqlite.prepare("DELETE FROM settings WHERE key = 'github_latest_version'").run()
    db.insert(schema.settings).values({ key: 'github_latest_version', value: tag.replace(/^v/, '') }).run()
    settleUnreleasedChangelog(db)
  }
}

afterEach(() => { Object.assign(CURRENT_ADDON_CHANGELOG, shipped) })

describe('unreleased addon notes disappear with their release', () => {
  it('addon push, then website deploy, then release', () => {
    const s = site()
    s.push(PUSHED)
    assert.deepEqual(s.unreleased(), [NOTES])
    s.deploy(NEXT)
    assert.deepEqual(s.unreleased(), [])
    s.release(NEXT, PUSHED)
    assert.deepEqual(s.unreleased(), [])
    assert.equal(s.row(NEXT)?.content, SITE_NOTES)
  })

  it('addon push, then release, then website deploy: the notes become the release entry until the site ships its own', () => {
    const s = site()
    s.push(PUSHED)
    s.release(NEXT, PUSHED)
    assert.deepEqual(s.unreleased(), [])
    assert.equal(s.row(NEXT)?.content, NOTES)
    s.start()
    assert.deepEqual(s.unreleased(), [], 'a restart of the older website must not bring it back')
    assert.equal(s.row(NEXT)?.content, NOTES)
    s.deploy(NEXT)
    assert.equal(s.row(NEXT)?.content, SITE_NOTES)
    assert.equal(s.rows().filter(row => row.version === NEXT).length, 1)
  })

  it('website deploy first, then push and release: never unreleased, and the shipped text stays', () => {
    const s = site()
    s.deploy(NEXT)
    s.push(PUSHED)
    assert.deepEqual(s.unreleased(), [])
    s.release(NEXT, PUSHED)
    assert.deepEqual(s.unreleased(), [])
    assert.equal(s.row(NEXT)?.content, SITE_NOTES)
  })

  it('a missed release webhook is caught up by the nightly release check', () => {
    const s = site()
    s.push(PUSHED)
    s.checkRelease(shipped.version)
    assert.deepEqual(s.unreleased(), [NOTES])
    s.checkRelease(NEXT)
    assert.deepEqual(s.unreleased(), [])
    assert.equal(s.row(NEXT)?.content, NOTES)
  })

  it('a -Dev heading is settled by its release', () => {
    const s = site()
    s.push(file([`${NEXT}-Dev`, NOTES]))
    assert.deepEqual(s.unreleased(), [NOTES])
    s.checkRelease(NEXT)
    assert.deepEqual(s.unreleased(), [])
    assert.equal(s.row(NEXT)?.content, NOTES)
  })

  it('removes the v12.1.10 notes stored before the site remembered the version, and only that exact text', () => {
    const section = readFileSync(new URL('./fixtures/addon-changelog-v12.1.10.md', import.meta.url), 'utf8')
    const text = section.slice(section.indexOf('\n', section.indexOf('## v12.1.10'))).replace(/^---\s*$/gm, '').trim()
    const s = site()
    const release = s.row(shipped.version)
    s.add('Unreleased', text)
    s.start()
    assert.deepEqual(s.unreleased(), [])
    assert.deepEqual(s.row(shipped.version), release)

    s.add('Unreleased', `${text}\n- One more line.`)
    s.start()
    assert.equal(s.unreleased().length, 1, 'any other text is not ours to judge')
  })
})

describe('really unreleased notes stay', () => {
  it('through restarts, release checks and a pull of the current release', () => {
    const s = site()
    s.push(PUSHED)
    s.start()
    s.checkRelease(shipped.version)
    s.release(shipped.version, file())
    s.start()
    assert.deepEqual(s.unreleased(), [NOTES])
  })

  it('when an older version than theirs is released', () => {
    const s = site()
    s.push(file([`${LATER} (2027-02-01)`, NOTES]))
    s.release(NEXT, file([`${NEXT} (2027-01-10)`, '- Hotfix.']))
    assert.deepEqual(s.unreleased(), [NOTES])
    s.checkRelease(LATER)
    assert.deepEqual(s.unreleased(), [])
  })

  it('when they were written by hand in the admin', () => {
    const s = site()
    s.add('Unreleased', 'By hand.')
    s.start()
    s.push(file())
    s.push(PUSHED)
    assert.deepEqual(s.unreleased(), ['By hand.'])
  })

  it('but go when the addon withdraws them on main', () => {
    const s = site()
    s.push(PUSHED)
    s.push(file())
    assert.deepEqual(s.unreleased(), [])
  })
})

describe('texts edited in the admin are not overwritten', () => {
  it('neither by a start nor by a push', () => {
    const s = site()
    s.edit(shipped.version, 'Edited in the admin.')
    s.start()
    s.push(file())
    s.start()
    assert.equal(s.row(shipped.version)?.content, 'Edited in the admin.')
  })

  it('edited unreleased notes leave the page with the release and stay as a draft', () => {
    const s = site()
    s.push(PUSHED)
    s.edit('Unreleased', 'Edited notes.')
    s.push(file([`${NEXT} (2027-01-10)`, '- Changed again.']))
    assert.deepEqual(s.unreleased(), ['Edited notes.'])
    s.deploy(NEXT)
    assert.deepEqual(s.unreleased(), [])
    const draft = s.row(`Unreleased (${NEXT})`)
    assert.equal(draft?.content, 'Edited notes.')
    assert.equal(draft?.published, 0)
  })

  it('the notes shipped with the website survive a push of the raw addon notes, also for older versions', () => {
    const s = site()
    s.push(file())
    assert.equal(s.row(shipped.version)?.content, shipped.content)
    s.deploy(NEXT)
    s.push(file())
    assert.equal(s.row(shipped.version)?.content, shipped.content)
  })
})

describe('v12.1.9 overwritten by the old sync with the raw GitHub notes', () => {
  const VERSION = 'v12.1.9'
  const ours = PREVIOUS_ADDON_CHANGELOGS.find(entry => entry.version === VERSION)!.content
  const section = readFileSync(new URL('./fixtures/addon-changelog-v12.1.9.md', import.meta.url), 'utf8')
  const raw = parseAddonChangelog(section)[0]!.content

  it('gets the shipped notes back once; date, other entries and the second start stay untouched', () => {
    const s = site()
    s.edit(VERSION, raw)
    s.age()
    const before = s.rows()
    s.start()
    const after = s.rows()
    const row = after.find(entry => entry.version === VERSION)!
    assert.equal(row.content, ours)
    assert.equal(row.publishedAt, before.find(entry => entry.version === VERSION)!.publishedAt)
    assert.notEqual(row.updatedAt, OLD_STAMP)
    assert.deepEqual(after.filter(entry => entry.version !== VERSION), before.filter(entry => entry.version !== VERSION))

    s.age()
    const settled = s.rows()
    s.start()
    assert.deepEqual(s.rows(), settled)
  })

  it('keeps any other wording, also the raw text in another version', () => {
    const s = site()
    s.edit(VERSION, `${raw}\n- Added in the admin.`)
    s.edit('v12.1.7', raw)
    s.age()
    const before = s.rows()
    s.start()
    assert.deepEqual(s.rows(), before)
  })
})

describe('a start without changes writes nothing', () => {
  it('keeps every changelog row and timestamp', () => {
    const s = site()
    s.push(PUSHED)
    s.age()
    const before = s.rows()
    s.start()
    s.start()
    assert.deepEqual(s.rows(), before)
  })

  it('still ships a corrected text for the current release', () => {
    const s = site()
    Object.assign(CURRENT_ADDON_CHANGELOG, { content: `${shipped.content}\n- Corrected.` })
    s.start()
    assert.match(s.row(shipped.version)!.content, /- Corrected\.$/)
  })

  it('no marker for outdated notes matches the current text, or every start would rewrite it', () => {
    for (const { marker } of STALE_CURRENT_CHANGELOG_MARKERS) assert.ok(!shipped.content.includes(marker), marker)
  })
})
