/**
 * Characterization tests for the website boot (server/plugins/init.ts split).
 * Records today's seed / migration / marker behaviour, call order, and
 * idempotency on a second start. Uses an in-memory database only — never
 * opens the process data file. Does not exercise admin seed, force-reset,
 * passkey or lockout.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { initializeDatabase } from '../../server/database/bootstrap'
import * as schema from '../../server/database/schema'
import { DEFAULT_FAQS, DEFAULT_SITE_CONTENT } from '../../server/database/defaultContent'
import { CURRENT_ADDON_CHANGELOG, PREVIOUS_ADDON_CHANGELOGS } from '../../server/database/defaultAddonChangelog'
import { SITE_SETTINGS_DEFAULTS } from '../../utils/siteSettingsDefaults'
import { DEFAULT_CONTENT_LOCALE } from '../../server/utils/contentLocales'
import { BOOT_INDEX_STATEMENTS } from '../../server/utils/bootMigrations'
import { FOREVER_SEARCH_COPY, FOREVER_SEARCH_COPY_MARKER, LEGACY_CONTENT_MARKERS, LEGACY_FAQ_MARKERS } from '../../server/utils/bootContentMarkers'
import { rewriteNewsPrivateLinks } from '../../utils/news'
import { runWebsiteBoot } from '../../server/utils/websiteBoot'
import { CHANGELOG_STATE_KEY } from '../../server/utils/changelogRelease'
import { NEWS_REVISED_SEED_HASHES, loadNewsSeedArticles, newsTextHash } from '../../server/utils/bootNews'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '../..')

function fresh() {
  const sqlite = new Database(':memory:')
  initializeDatabase(sqlite)
  const db = drizzle(sqlite, { schema })
  return { sqlite, db }
}

function boot(db: ReturnType<typeof fresh>['db'], sqlite: Database.Database, sync = false) {
  const logs: string[] = []
  const log = console.log
  console.log = (...args: unknown[]) => {
    logs.push(args.map(String).join(' '))
  }
  try {
    runWebsiteBoot(db, sqlite, { shouldSyncSeededContent: sync })
  } finally {
    console.log = log
  }
  return logs
}

function snapshot(sqlite: Database.Database) {
  return {
    content: sqlite.prepare(
      'SELECT page, section, key, locale, value, type, sort_order AS sortOrder FROM site_content ORDER BY page, section, key, locale',
    ).all(),
    settings: sqlite.prepare('SELECT key, value FROM settings ORDER BY key').all(),
    faqs: sqlite.prepare(
      'SELECT category, question, answer, sort_order AS sortOrder, is_visible AS isVisible FROM faqs ORDER BY category, sort_order',
    ).all(),
    changelogs: sqlite.prepare(
      'SELECT version, content, content_en AS contentEn, is_published AS isPublished FROM changelogs ORDER BY version',
    ).all(),
    news: sqlite.prepare(
      'SELECT slug, title, is_published AS isPublished FROM news_articles ORDER BY slug',
    ).all(),
    indexes: sqlite.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name",
    ).all(),
  }
}

function indexNames() {
  return BOOT_INDEX_STATEMENTS.map((sql) => {
    const match = sql.match(/INDEX IF NOT EXISTS (\w+)/)
    assert.ok(match?.[1], sql)
    return match[1]
  }).sort()
}

function firstBootLogs(logs: string[]) {
  const idx = (prefix: string) => logs.findIndex(line => line.startsWith(prefix))
  return {
    indexes: idx('[Init] Ensured 12 performance indexes'),
    content: idx('[Init] Default site content seeded'),
    settings: idx('[Init] Added '),
    syncSkip: idx('[Init] Content sync skipped'),
    faqs: idx(`[Init] ${DEFAULT_FAQS.length} default FAQ entries seeded`),
    current: idx(`[Init] Added current addon changelog ${CURRENT_ADDON_CHANGELOG.version}`),
  }
}

describe('website boot characterization', () => {
  it('boot helpers do not import the process database module', () => {
    const dir = join(repoRoot, 'server/utils')
    for (const name of ['websiteBoot.ts', 'bootSeed.ts', 'bootNews.ts', 'bootMigrations.ts', 'bootContentMarkers.ts', 'changelogRelease.ts', 'websiteBootTypes.ts']) {
      const src = readFileSync(join(dir, name), 'utf8')
      assert.doesNotMatch(src, /from ['"]~\/server\/database['"]/)
      assert.doesNotMatch(src, /from ['"]\.\.\/database['"]/)
    }
  })

  it('seeds content, settings, FAQs, changelogs and indexes on an empty database, in order', () => {
    const { sqlite, db } = fresh()
    const logs = boot(db, sqlite)
    const n = (sql: string) => (sqlite.prepare(sql).get() as { n: number }).n

    assert.equal(n('SELECT count(*) AS n FROM site_content'), DEFAULT_SITE_CONTENT.length)
    assert.equal(n('SELECT count(*) AS n FROM faqs'), DEFAULT_FAQS.length)
    assert.equal(n('SELECT count(*) AS n FROM changelogs'), 1 + PREVIOUS_ADDON_CHANGELOGS.length)
    const newsSeeds = loadNewsSeedArticles()
    assert.equal(n('SELECT count(*) AS n FROM news_articles'), newsSeeds.length)
    assert.equal(n("SELECT count(*) AS n FROM news_articles WHERE slug = 'pouch-of-violet-dust-launch-celebration' AND is_published = 0"), 1)
    assert.equal(n('SELECT count(*) AS n FROM news_articles WHERE is_published = 1'), newsSeeds.filter(article => article.isPublished).length)
    const settingKeys = (sqlite.prepare('SELECT key FROM settings').all() as Array<{ key: string }>).map(row => row.key).sort()
    assert.deepEqual(settingKeys, [...Object.keys(SITE_SETTINGS_DEFAULTS), CHANGELOG_STATE_KEY].sort())

    const present = (sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'").all() as Array<{ name: string }>).map(row => row.name)
    for (const name of indexNames()) {
      assert.ok(present.includes(name), name)
    }

    const current = sqlite.prepare('SELECT content, is_published AS isPublished FROM changelogs WHERE version = ?').get(CURRENT_ADDON_CHANGELOG.version) as { content: string, isPublished: number }
    assert.equal(current.content, CURRENT_ADDON_CHANGELOG.content)
    assert.equal(current.isPublished, 1)

    const pos = firstBootLogs(logs)
    for (const [name, value] of Object.entries(pos)) {
      assert.ok(value >= 0, `missing log for ${name}`)
    }
    assert.ok(pos.indexes < pos.content)
    assert.ok(pos.content < pos.syncSkip)
    assert.ok(pos.syncSkip < pos.faqs)
    assert.ok(pos.faqs < pos.current)
    if (pos.settings >= 0) {
      assert.ok(pos.content < pos.settings)
      assert.ok(pos.settings < pos.syncSkip)
    }
    assert.ok(logs.every(line => !line.includes('[Init] Startup complete')))
    assert.ok(!logs.some(line => line.includes('Admin ')))
  })

  it('is idempotent on a second start (same rows, no extra seed logs)', () => {
    const { sqlite, db } = fresh()
    const first = boot(db, sqlite)
    const afterFirst = snapshot(sqlite)
    const second = boot(db, sqlite)
    const afterSecond = snapshot(sqlite)

    assert.deepEqual(afterSecond, afterFirst)
    assert.ok(first.some(line => line === '[Init] Default site content seeded'))
    assert.ok(first.some(line => line.startsWith(`[Init] ${DEFAULT_FAQS.length} default FAQ entries seeded`)))
    assert.ok(first.some(line => line.startsWith('[Init] Added current addon changelog')))
    assert.ok(!second.some(line => line === '[Init] Default site content seeded'))
    assert.ok(!second.some(line => line.includes('default FAQ entries seeded')))
    assert.ok(!second.some(line => line.startsWith('[Init] Added current addon changelog')))
    assert.ok(!second.some(line => line.startsWith('[Init] Added addon changelog')))
    assert.ok(first.some(line => line === `[Init] Seeded ${loadNewsSeedArticles().length} news articles`))
    assert.ok(!second.some(line => line.startsWith('[Init] Seeded ')))
    // Today's changelog repair may still match a stale-text predicate on the
    // current default body, so a second start can log an update while writing
    // the same bytes (snapshot above must stay equal). Do not tighten this.
    assert.ok(!second.some(line => line.startsWith('[Init] Repaired ')))
    assert.equal(second.filter(line => line === '[Init] Ensured 12 performance indexes').length, 1)
    assert.ok(second.some(line => line.startsWith('[Init] Content sync skipped')))
    assert.ok(second.some(line => line.startsWith('[Init] FAQ sync skipped')))
  })

  it('repairs a known-stale content marker and leaves unmarked admin text alone', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const marker = LEGACY_CONTENT_MARKERS.find(item => item.page === 'home' && item.section === 'hero' && item.key === 'title' && !('locale' in item && item.locale) && !('exact' in item && item.exact))
    assert.ok(marker)
    const expected = DEFAULT_SITE_CONTENT.find(entry =>
      entry.page === 'home' && entry.section === 'hero' && entry.key === 'title' && entry.locale === DEFAULT_CONTENT_LOCALE,
    )
    assert.ok(expected)

    sqlite.prepare(
      "UPDATE site_content SET value = ? WHERE page = 'home' AND section = 'hero' AND key = 'title' AND locale = ?",
    ).run(`Intro ${marker.marker} close`, DEFAULT_CONTENT_LOCALE)
    sqlite.prepare(
      "UPDATE site_content SET value = ? WHERE page = 'home' AND section = 'features_heading' AND key = 'title' AND locale = ?",
    ).run('Our own heading', DEFAULT_CONTENT_LOCALE)

    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === '[Init] Repaired 1 outdated default content entries'))

    const title = sqlite.prepare(
      "SELECT value FROM site_content WHERE page = 'home' AND section = 'hero' AND key = 'title' AND locale = ?",
    ).get(DEFAULT_CONTENT_LOCALE) as { value: string }
    const heading = sqlite.prepare(
      "SELECT value FROM site_content WHERE page = 'home' AND section = 'features_heading' AND key = 'title' AND locale = ?",
    ).get(DEFAULT_CONTENT_LOCALE) as { value: string }
    assert.equal(title.value, expected.value)
    assert.equal(heading.value, 'Our own heading')
  })

  it('exact markers replace only the verbatim old default', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const exact = LEGACY_CONTENT_MARKERS.find(item => 'exact' in item && item.exact && item.key === 'title2')
    assert.ok(exact)
    const locale = 'locale' in exact && exact.locale ? exact.locale : DEFAULT_CONTENT_LOCALE
    const expected = DEFAULT_SITE_CONTENT.find(entry =>
      entry.page === exact.page && entry.section === exact.section && entry.key === exact.key && entry.locale === locale,
    )
    assert.ok(expected)

    sqlite.prepare(
      'UPDATE site_content SET value = ? WHERE page = ? AND section = ? AND key = ? AND locale = ?',
    ).run(`prefix ${exact.marker}`, exact.page, exact.section, exact.key, locale)
    boot(db, sqlite)
    const kept = sqlite.prepare(
      'SELECT value FROM site_content WHERE page = ? AND section = ? AND key = ? AND locale = ?',
    ).get(exact.page, exact.section, exact.key, locale) as { value: string }
    assert.equal(kept.value, `prefix ${exact.marker}`)

    sqlite.prepare(
      'UPDATE site_content SET value = ? WHERE page = ? AND section = ? AND key = ? AND locale = ?',
    ).run(`  ${exact.marker}  `, exact.page, exact.section, exact.key, locale)
    boot(db, sqlite)
    const replaced = sqlite.prepare(
      'SELECT value FROM site_content WHERE page = ? AND section = ? AND key = ? AND locale = ?',
    ).get(exact.page, exact.section, exact.key, locale) as { value: string }
    assert.equal(replaced.value, expected.value)
  })

  it('repairs a FAQ marker and leaves an unmarked FAQ alone', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const marker = LEGACY_FAQ_MARKERS[0]
    assert.ok(marker)
    const replacement = DEFAULT_FAQS.find(faq => faq.category === marker.category && faq.sortOrder === marker.sortOrder)
    assert.ok(replacement)
    const other = DEFAULT_FAQS.find(faq => faq.category !== marker.category || faq.sortOrder !== marker.sortOrder)
    assert.ok(other)

    sqlite.prepare(
      'UPDATE faqs SET question = ?, answer = ? WHERE category = ? AND sort_order = ?',
    ).run(`Old ${marker.marker}`, 'old answer', marker.category, marker.sortOrder)
    sqlite.prepare(
      'UPDATE faqs SET question = ? WHERE category = ? AND sort_order = ?',
    ).run('Custom admin question', other.category, other.sortOrder)

    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line.startsWith('[Init] FAQ synced (inserted: 0, updated:')))

    const repaired = sqlite.prepare(
      'SELECT question, answer FROM faqs WHERE category = ? AND sort_order = ?',
    ).get(marker.category, marker.sortOrder) as { question: string, answer: string }
    const custom = sqlite.prepare(
      'SELECT question FROM faqs WHERE category = ? AND sort_order = ?',
    ).get(other.category, other.sortOrder) as { question: string }
    assert.equal(repaired.question, replacement.question)
    assert.equal(repaired.answer, replacement.answer)
    assert.equal(custom.question, 'Custom admin question')
  })

  it('repairs the stored five-button Setup lists in the guide step and the FAQ', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    sqlite.prepare("UPDATE site_content SET value = ? WHERE page = 'guide' AND section = 'steps' AND key = 'step_4' AND locale = ?")
      .run('Intro\n- Setup import buttons: BigWigs, Northern Sky, EXBoss, Whisper Messenger, Smart Reminders\n\nOutro', DEFAULT_CONTENT_LOCALE)
    sqlite.prepare("UPDATE faqs SET answer = ? WHERE category = 'addons' AND sort_order = 3")
      .run('Old. Optional Setup buttons: BigWigs, Northern Sky, EXBoss, Whisper Messenger, Smart Reminders. Waypoint UI apply with Apply Magguu profiles.')

    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === '[Init] Repaired 1 outdated default content entries'), logs.join('\n'))
    const step = sqlite.prepare("SELECT value FROM site_content WHERE page = 'guide' AND section = 'steps' AND key = 'step_4' AND locale = ?")
      .get(DEFAULT_CONTENT_LOCALE) as { value: string }
    const faq = sqlite.prepare("SELECT answer FROM faqs WHERE category = 'addons' AND sort_order = 3").get() as { answer: string }
    const expectedStep = DEFAULT_SITE_CONTENT.find(e => e.page === 'guide' && e.key === 'step_4' && e.locale === DEFAULT_CONTENT_LOCALE)!
    assert.equal(step.value, expectedStep.value)
    assert.equal(faq.answer, DEFAULT_FAQS.find(f => f.category === 'addons' && f.sortOrder === 3)!.answer)
    for (const text of [step.value, faq.answer]) {
      assert.match(text, /BigWigs, Northern Sky, EXBoss, Smart Reminders, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack/)
    }

    const again = boot(db, sqlite)
    assert.ok(!again.some(line => line.includes('outdated default content')))
  })

  it('repairs a stored current changelog that still lists Northern Sky in the Forever Starter', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const stale = CURRENT_ADDON_CHANGELOG.content.replace(
      /- \*\*WoW Forever WowUp:\*\*[^\n]*/,
      '- **WoW Forever WowUp:** Starter EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky Raid Tools. Optional Auctionator, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber.',
    )
    assert.notEqual(stale, CURRENT_ADDON_CHANGELOG.content)
    sqlite.prepare('UPDATE changelogs SET content = ?, content_en = ? WHERE version = ?').run(stale, stale, CURRENT_ADDON_CHANGELOG.version)

    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === `[Init] Updated current addon changelog ${CURRENT_ADDON_CHANGELOG.version}`), logs.join('\n'))
    const row = sqlite.prepare('SELECT content FROM changelogs WHERE version = ?').get(CURRENT_ADDON_CHANGELOG.version) as { content: string }
    assert.equal(row.content, CURRENT_ADDON_CHANGELOG.content)
    assert.match(row.content, /Starter EllesmereUI, MagguuUI, BigWigs, BigWigs Forever, LittleWigs\. Optional Auctionator, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber, Polestar Guides, OneForAll - Forever, Layer-Swap\./)
  })

  it('updates the stored 4-addon Forever Starter line, but not in notes edited in the admin', () => {
    const line = 'BigWigs, BigWigs Forever, LittleWigs. Optional'
    const now = CURRENT_ADDON_CHANGELOG.content
    assert.ok(now.includes(line))
    assert.match(now, /the copy buttons in v12\.1\.10 still have the older lists/)
    const old = now.replace(line, 'BigWigs, LittleWigs. Optional').replace(' These are the current packs on this site; the copy buttons in v12.1.10 still have the older lists.', '')
    for (const edit of ['', '\n- Added in the admin.']) {
      const { sqlite, db } = fresh()
      const get = () => (sqlite.prepare('SELECT content FROM changelogs WHERE version = ?').get(CURRENT_ADDON_CHANGELOG.version) as { content: string }).content
      const current = CURRENT_ADDON_CHANGELOG as { content: string }
      try {
        current.content = old
        boot(db, sqlite)
      }
      finally { current.content = now }
      assert.equal(get(), old)
      if (edit) sqlite.prepare('UPDATE changelogs SET content = ?, content_en = ? WHERE version = ?').run(old + edit, old + edit, CURRENT_ADDON_CHANGELOG.version)
      boot(db, sqlite)
      assert.equal(get(), edit ? old + edit : now)
    }
  })

  it('corrects both stored Forever pack news to 5 Starter addons, only while unedited', () => {
    const old = JSON.parse(readFileSync(join(repoRoot, 'tests/fixtures/news-seed-before-2026-12-25.json'), 'utf8')) as Record<string, { title: string, summary: string, body: string }>
    assert.equal(Object.keys(old).length, 2)
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const get = (slug: string) => (sqlite.prepare('SELECT body FROM news_articles WHERE slug = ?').get(slug) as { body: string }).body
    for (const [slug, text] of Object.entries(old)) {
      const set = sqlite.prepare('UPDATE news_articles SET title = ?, summary = ?, body = ? WHERE slug = ?')
      set.run(text.title, text.summary, `${text.body} Edited.`, slug)
      boot(db, sqlite)
      assert.equal(get(slug), rewriteNewsPrivateLinks(`${text.body} Edited.`))
      set.run(text.title, text.summary, text.body, slug)
      boot(db, sqlite)
      assert.match(get(slug), /BigWigs, BigWigs Forever and LittleWigs\./)
    }
  })

  it('no substring marker matches the current default, or an admin edit would be reset on every start', () => {
    for (const item of LEGACY_FAQ_MARKERS) {
      if ('exact' in item && item.exact) continue
      const now = DEFAULT_FAQS.find(f => f.category === item.category && f.sortOrder === item.sortOrder)
      assert.ok(!`${now?.question}\n${now?.answer}`.includes(item.marker), `${item.category}:${item.sortOrder} ${item.marker}`)
    }
    for (const item of LEGACY_CONTENT_MARKERS) {
      if ('exact' in item && item.exact) continue
      const locale = 'locale' in item && item.locale ? item.locale : DEFAULT_CONTENT_LOCALE
      const now = DEFAULT_SITE_CONTENT.find(e => e.page === item.page && e.section === item.section && e.key === item.key && e.locale === locale)
      assert.ok(!now?.value.includes(item.marker), `${item.section}:${item.key} ${item.marker}`)
    }
  })

  it('every exact marker replaces the untouched old default and keeps an edited one', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const content = LEGACY_CONTENT_MARKERS.filter(item => 'exact' in item && item.exact)
    const answers = LEGACY_FAQ_MARKERS.filter(item => 'exact' in item && item.exact)
    for (const key of ['badge', 'text', 'step_1', 'step_5']) assert.ok(content.some(item => item.key === key), key)
    assert.equal(answers.length, 10)
    const setContent = sqlite.prepare('UPDATE site_content SET value = ? WHERE page = ? AND section = ? AND key = ? AND locale = ?')
    const getContent = sqlite.prepare('SELECT value FROM site_content WHERE page = ? AND section = ? AND key = ? AND locale = ?')
    const setFaq = sqlite.prepare('UPDATE faqs SET answer = ? WHERE category = ? AND sort_order = ?')
    const getFaq = sqlite.prepare('SELECT answer FROM faqs WHERE category = ? AND sort_order = ?')
    for (const item of content) {
      const locale = 'locale' in item && item.locale ? item.locale : DEFAULT_CONTENT_LOCALE
      const where = [item.page, item.section, item.key, locale] as const
      const now = DEFAULT_SITE_CONTENT.find(e => e.page === item.page && e.section === item.section && e.key === item.key && e.locale === locale)!.value
      assert.notEqual(now, item.marker)
      for (const [stored, expected] of [[item.marker, now], [`${item.marker} Edited in the admin.`, `${item.marker} Edited in the admin.`]] as const) {
        setContent.run(stored, ...where)
        boot(db, sqlite)
        assert.equal((getContent.get(...where) as { value: string }).value, expected, `${item.section}:${item.key}:${locale}`)
      }
      setContent.run(now, ...where)
    }
    for (const item of answers) {
      const now = DEFAULT_FAQS.find(f => f.category === item.category && f.sortOrder === item.sortOrder)!.answer
      assert.notEqual(now, item.marker)
      for (const [stored, expected] of [[item.marker, now], [`${item.marker} Edited in the admin.`, `${item.marker} Edited in the admin.`]] as const) {
        setFaq.run(stored, item.category, item.sortOrder)
        boot(db, sqlite)
        assert.equal((getFaq.get(item.category, item.sortOrder) as { answer: string }).answer, expected, `${item.category}:${item.sortOrder}`)
      }
      setFaq.run(now, item.category, item.sortOrder)
    }
  })

  it('corrects an outdated news seed only while its text is unedited, and keeps date and published flag', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const slug = 'magguuui-ellesmereui-10-0-7-check'
    const old = JSON.parse(readFileSync(join(repoRoot, 'tests/fixtures/news-seed-before-2026-12-22.json'), 'utf8')) as { title: string, summary: string, body: string }
    assert.ok(NEWS_REVISED_SEED_HASHES[slug]!.includes(newsTextHash(old)))
    const set = sqlite.prepare('UPDATE news_articles SET title = ?, summary = ?, body = ?, published_at = 5, is_published = 0 WHERE slug = ?')
    const get = () => sqlite.prepare('SELECT title, body, published_at AS publishedAt, is_published AS isPublished FROM news_articles WHERE slug = ?').get(slug) as { title: string, body: string, publishedAt: number, isPublished: number }

    set.run(old.title, old.summary, `${old.body} Edited.`, slug)
    boot(db, sqlite)
    assert.equal(get().title, old.title)

    set.run(old.title, old.summary, old.body, slug)
    const logs = boot(db, sqlite)
    assert.ok(logs.includes(`[Init] Corrected news seed article: ${slug}`), logs.join('\n'))
    const seed = loadNewsSeedArticles().find(article => article.slug === slug)!
    assert.equal(get().title, seed.title)
    assert.match(get().body, /^\*\*Update, December 22, 2026:\*\*/)
    assert.deepEqual([get().publishedAt, get().isPublished], [5, 0])
    assert.ok(!boot(db, sqlite).some(line => line.includes('Corrected news')))
    for (const [revised, hashes] of Object.entries(NEWS_REVISED_SEED_HASHES)) {
      const current = loadNewsSeedArticles().find(article => article.slug === revised)
      assert.ok(current, revised)
      assert.ok(!hashes.includes(newsTextHash(current)), revised)
    }
  })

  it('hides the retired PremadeGroupsFilter profile once, keeps the row and respects a later publish', () => {
    const { sqlite, db } = fresh()
    const add = sqlite.prepare("INSERT INTO profiles (addon, profile, string, is_visible) VALUES (?, 'Default', 'x', 1)")
    add.run('PremadeGroupsFilter')
    add.run('BigWigs')
    const visible = () => sqlite.prepare('SELECT addon, is_visible AS v FROM profiles ORDER BY addon').all()
    assert.ok(boot(db, sqlite).includes('[Init] Unpublished 1 retired addon profile'))
    assert.deepEqual(visible(), [{ addon: 'BigWigs', v: 1 }, { addon: 'PremadeGroupsFilter', v: 0 }])
    sqlite.prepare("UPDATE profiles SET is_visible = 1 WHERE addon = 'PremadeGroupsFilter'").run()
    boot(db, sqlite)
    assert.deepEqual(visible(), [{ addon: 'BigWigs', v: 1 }, { addon: 'PremadeGroupsFilter', v: 1 }])
  })

  it('NUXT_SYNC_SEEDED_CONTENT overwrites matching keys; without the flag unmarked copy stays', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    sqlite.prepare(
      "UPDATE site_content SET value = 'Custom hero' WHERE page = 'home' AND section = 'hero' AND key = 'title' AND locale = ?",
    ).run(DEFAULT_CONTENT_LOCALE)

    boot(db, sqlite, false)
    const without = sqlite.prepare(
      "SELECT value FROM site_content WHERE page = 'home' AND section = 'hero' AND key = 'title' AND locale = ?",
    ).get(DEFAULT_CONTENT_LOCALE) as { value: string }
    assert.equal(without.value, 'Custom hero')

    const logs = boot(db, sqlite, true)
    assert.ok(logs.some(line => line.startsWith('[Init] home synced')))
    const expected = DEFAULT_SITE_CONTENT.find(entry =>
      entry.page === 'home' && entry.section === 'hero' && entry.key === 'title' && entry.locale === DEFAULT_CONTENT_LOCALE,
    )
    assert.ok(expected)
    const withSync = sqlite.prepare(
      "SELECT value FROM site_content WHERE page = 'home' AND section = 'hero' AND key = 'title' AND locale = ?",
    ).get(DEFAULT_CONTENT_LOCALE) as { value: string }
    assert.equal(withSync.value, expected.value)
  })

  it('drops retired imprint settings and repairs only the retired contact address', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    sqlite.prepare("INSERT INTO settings (key, value) VALUES ('imprint_name', 'n'), ('imprint_city', 'c')").run()
    sqlite.prepare("UPDATE settings SET value = 'contact@magguui.com' WHERE key = 'contact_email'").run()
    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === '[Init] Removed 2 retired imprint settings'))
    assert.ok(logs.some(line => line === '[Init] Updated retired contact email'))
    const leftover = (sqlite.prepare("SELECT count(*) AS n FROM settings WHERE key LIKE 'imprint_%'").get() as { n: number }).n
    assert.equal(leftover, 0)
    const email = sqlite.prepare("SELECT value FROM settings WHERE key = 'contact_email'").get() as { value: string }
    assert.equal(email.value, SITE_SETTINGS_DEFAULTS.contact_email)

    sqlite.prepare("UPDATE settings SET value = 'other@example.com' WHERE key = 'contact_email'").run()
    const again = boot(db, sqlite)
    assert.ok(!again.some(line => line === '[Init] Updated retired contact email'))
    const kept = sqlite.prepare("SELECT value FROM settings WHERE key = 'contact_email'").get() as { value: string }
    assert.equal(kept.value, 'other@example.com')
  })

  it('names WoW Forever in the three search texts once, only where the old text is unchanged', () => {
    // The state of the live database: old texts stored, this step never ran.
    const prepare = () => {
      const site = fresh()
      boot(site.db, site.sqlite)
      site.sqlite.prepare('DELETE FROM news_seed_markers WHERE slug = ?').run(FOREVER_SEARCH_COPY_MARKER)
      const set = (key: string, value: string) => site.sqlite.prepare('UPDATE settings SET value = ?, updated_at = 1700000000 WHERE key = ?').run(value, key)
      const all = () => site.sqlite.prepare('SELECT key, value, updated_at FROM settings ORDER BY key').all() as Array<{ key: string, value: string }>
      for (const { key, value } of FOREVER_SEARCH_COPY) set(key, value)
      return { ...site, set, all, get: (key: string) => all().find(row => row.key === key)?.value }
    }

    const live = prepare()
    const others = () => live.all().filter(row => !FOREVER_SEARCH_COPY.some(({ key }) => key === row.key))
    const othersBefore = others()
    boot(live.db, live.sqlite)
    assert.equal(live.get('meta_title'), 'MagguuUI – EllesmereUI setup for WoW Retail & WoW Forever')
    assert.equal(live.get('meta_description'), 'MagguuUI is a native EllesmereUI companion for WoW Retail and WoW Forever with curated profiles, class layouts and one-click setup.')
    assert.equal(live.get('site_description'), 'Native EllesmereUI companion for WoW Retail and WoW Forever.')
    assert.deepEqual(others(), othersBefore)
    const settled = live.all()
    boot(live.db, live.sqlite)
    assert.deepEqual(live.all(), settled)
    // Entered again on purpose later: it stays.
    for (const { key, value } of FOREVER_SEARCH_COPY) live.set(key, value)
    boot(live.db, live.sqlite)
    for (const { key, value } of FOREVER_SEARCH_COPY) assert.equal(live.get(key), value)

    // A different text stays, also when it only differs by one character; the other two are still replaced.
    for (const edited of FOREVER_SEARCH_COPY) {
      const site = prepare()
      site.set(edited.key, `${edited.value} `)
      boot(site.db, site.sqlite)
      for (const { key, replacement } of FOREVER_SEARCH_COPY) {
        assert.equal(site.get(key), key === edited.key ? `${edited.value} ` : replacement)
      }
    }
  })

  it('fills a blank CurseForge setting from the default and leaves a custom URL alone', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    sqlite.prepare("UPDATE settings SET value = '   ' WHERE key = 'curseforge_url'").run()
    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === '[Init] Added the default MagguuUI CurseForge link'))
    const filled = sqlite.prepare("SELECT value FROM settings WHERE key = 'curseforge_url'").get() as { value: string }
    assert.equal(filled.value, SITE_SETTINGS_DEFAULTS.curseforge_url)

    sqlite.prepare("UPDATE settings SET value = 'https://example.invalid/curse' WHERE key = 'curseforge_url'").run()
    const again = boot(db, sqlite)
    assert.ok(!again.some(line => line === '[Init] Added the default MagguuUI CurseForge link'))
    const custom = sqlite.prepare("SELECT value FROM settings WHERE key = 'curseforge_url'").get() as { value: string }
    assert.equal(custom.value, 'https://example.invalid/curse')
  })

  it('rewrites only private MagguuUI URLs in stored news articles', () => {
    const { sqlite, db } = fresh()
    boot(db, sqlite)
    const insert = sqlite.prepare(`INSERT INTO news_articles (slug, title, summary, body, source_url, source_name, published_at, is_published)
      VALUES (?, ?, ?, ?, ?, ?, 1800000000, 1)`)
    const body = 'Fixed in [7fcfdd2](https://github.com/Derpsen/MagguuUI/commit/7fcfdd2), see [notes](https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md) '
      + 'and [#91](https://github.com/Derpsen/MagguuUI/issues/91). Website: https://github.com/Derpsen/MagguuUI-Website. Download from CurseForge, Wago, WoWInterface.'
    insert.run('private-links', 'Title with github.com/Derpsen/MagguuUI kept', 'See https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9', body,
      'https://github.com/Derpsen/MagguuUI/commit/ae261f19faba', 'GitHub')
    insert.run('changelog-source', 'T', 'S', 'B', 'https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md', 'GitHub')
    insert.run('public-source', 'T', 'S', 'B', 'https://news.blizzard.com/en-us/article/1', 'Blizzard News')

    const logs = boot(db, sqlite)
    assert.ok(logs.some(line => line === '[Init] Rewrote 4 private MagguuUI links in news articles'), logs.join('\n'))
    const row = (slug: string) => sqlite.prepare('SELECT title, summary, body, source_url AS sourceUrl, source_name AS sourceName FROM news_articles WHERE slug = ?').get(slug) as Record<string, string>
    const a = row('private-links')
    assert.equal(a.title, 'Title with github.com/Derpsen/MagguuUI kept')
    assert.equal(a.summary, 'See https://www.curseforge.com/wow/addons/magguuui')
    assert.equal(a.body, 'Fixed in [7fcfdd2](https://www.curseforge.com/wow/addons/magguuui), see [notes](/changelog) '
      + 'and [#91](/about#contact). Website: https://github.com/Derpsen/MagguuUI-Website. Download from CurseForge, Wago, WoWInterface.')
    assert.deepEqual([a.sourceUrl, a.sourceName], ['https://www.curseforge.com/wow/addons/magguuui', 'CurseForge'])
    const c = row('changelog-source')
    assert.deepEqual([c.sourceUrl, c.sourceName], ['https://ui.magguu.xyz/changelog', 'Changelog'])
    const p = row('public-source')
    assert.deepEqual([p.sourceUrl, p.sourceName], ['https://news.blizzard.com/en-us/article/1', 'Blizzard News'])

    const again = boot(db, sqlite)
    assert.ok(!again.some(line => line.includes('private MagguuUI links in news')))
  })
})
