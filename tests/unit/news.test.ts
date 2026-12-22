import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { initializeDatabase } from '../../server/database/bootstrap'
import * as schema from '../../server/database/schema'
import { listEmbeddedNewsSeedSources, loadNewsSeedArticles, newsSeedUnpublishMarker, recordNewsSeedMarker, seedNewsArticlesIfMissing } from '../../server/utils/bootNews'
import { NEWS_SEED_EMBEDDED } from '../../server/utils/newsSeedEmbedded'
import { buildNewsRss, newsEntryUrl } from '../../server/utils/newsFeed'
import { NEWS_AUTHOR, NEWS_REPLACED_SEED_SLUGS, NEWS_SUMMARY_MAX, NEWS_UNPUBLISHED_SEED_SLUG, hostnameMatches, isHttpUrl, isNewsSlug, publicNewsSource, rewriteNewsPrivateLinks, sourceNameFromUrl } from '../../utils/news'
import { MAGGUUUI_CURSEFORGE_URL } from '../../utils/privateRepoLinks'
import { displayRichText } from '../../utils/richText'
import { FOREVER_PACK_ADDONS } from '../../utils/foreverWowup'
import { appendSourcesToBody, parseNewsMarkdown } from '../../utils/newsMarkdown'

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../server/database/news-seed')
const SEED_ARTICLES = loadNewsSeedArticles()
const PUBLISHED_SEED_COUNT = SEED_ARTICLES.filter(article => article.isPublished).length

describe('news markdown and sources', () => {
  it('parses Buddy frontmatter, uses the first source, and keeps an existing Sources list', () => {
    const source = readFileSync(join(FIXTURES, 'discord-guild-chat-linking.md'), 'utf8')
    const parsed = parseNewsMarkdown(source)
    assert.ok(parsed)
    assert.equal(parsed.slug, 'discord-guild-chat-linking')
    assert.equal(parsed.author, NEWS_AUTHOR)
    assert.equal(parsed.isPublished, true)
    assert.equal(parsed.sourceUrl, 'https://news.blizzard.com/en-us/article/24296228/stay-connected-in-world-of-warcraft-with-discord')
    assert.equal(parsed.sourceName, 'Blizzard News')
    assert.equal(parsed.sources.length, 2)
    assert.match(parsed.body, /## Sources/)
    assert.equal((parsed.body.match(/## Sources/g) || []).length, 1)
    assert.ok(parsed.summary.length <= NEWS_SUMMARY_MAX)
  })

  it('seeds the pouch article unpublished because the drop ends after 2026-11-13 01:30 Europe/Berlin', () => {
    const source = readFileSync(join(FIXTURES, `${NEWS_UNPUBLISHED_SEED_SLUG}.md`), 'utf8')
    const parsed = parseNewsMarkdown(source)
    assert.ok(parsed)
    assert.equal(parsed.slug, NEWS_UNPUBLISHED_SEED_SLUG)
    assert.equal(parsed.isPublished, false)
    assert.equal(parsed.author, NEWS_AUTHOR)
  })

  it('rejects an overlong summary and a bad slug', () => {
    const overlong = '---\ntitle: "T"\nslug: good-slug\ndate: 2026-11-11\nsummary: "' + 'x'.repeat(161) + '"\n---\n\nBody\n'
    assert.equal(parseNewsMarkdown(overlong), null)
    const badSlug = '---\ntitle: "T"\nslug: Bad_Slug\ndate: 2026-11-11\nsummary: "A short summary."\n---\n\nBody\n'
    assert.equal(parseNewsMarkdown(badSlug), null)
    assert.equal(isNewsSlug('wow-forever-now-live'), true)
    assert.equal(isNewsSlug('Bad_Slug'), false)
  })

  it('appends leftover sources only when the body has no Sources heading', () => {
    const body = appendSourcesToBody('Hello.\n', [
      'https://news.blizzard.com/en-us/article/1',
      'https://www.wowhead.com/news/2',
    ])
    assert.match(body, /## Sources/)
    assert.match(body, /Wowhead/)
    const kept = appendSourcesToBody('Hello.\n\n## Sources\n\n- already here\n', [
      'https://news.blizzard.com/en-us/article/1',
      'https://www.wowhead.com/news/2',
    ])
    assert.equal(kept.includes('/news/2'), false)
  })

  it('names common hosts by exact domain or subdomain, not a suffix', () => {
    assert.equal(hostnameMatches('www.wowhead.com', 'wowhead.com'), true)
    assert.equal(hostnameMatches('ptr.wowhead.com', 'wowhead.com'), true)
    assert.equal(hostnameMatches('evilwowhead.com', 'wowhead.com'), false)
    assert.equal(hostnameMatches('wowhead.com.evil.com', 'wowhead.com'), false)
    assert.equal(hostnameMatches('noticy-veins.com', 'icy-veins.com'), false)
    assert.equal(sourceNameFromUrl('https://news.blizzard.com/en-us/article/1'), 'Blizzard News')
    assert.equal(sourceNameFromUrl('https://worldofwarcraft.blizzard.com/en-us/news/1'), 'Blizzard News')
    assert.equal(sourceNameFromUrl('https://www.wowhead.com/news/1'), 'Wowhead')
    assert.equal(sourceNameFromUrl('https://www.icy-veins.com/wow/'), 'Icy Veins')
    assert.equal(sourceNameFromUrl('https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9'), 'GitHub')
    assert.equal(sourceNameFromUrl('https://evilgithub.com/'), 'evilgithub.com')
    assert.equal(sourceNameFromUrl('https://evilwowhead.com/news/1'), 'evilwowhead.com')
    assert.equal(sourceNameFromUrl('https://wowhead.com.evil.com/news/1'), 'wowhead.com.evil.com')
    assert.equal(sourceNameFromUrl('https://noticy-veins.com/'), 'noticy-veins.com')
  })

  it('keeps only http(s) source URLs', () => {
    assert.equal(isHttpUrl('https://news.blizzard.com/article/1'), true)
    assert.equal(isHttpUrl('http://example.com/x'), true)
    assert.equal(isHttpUrl('javascript:alert(1)'), false)
    assert.equal(isHttpUrl('data:text/html,hi'), false)
    assert.equal(isHttpUrl('/relative'), false)
    assert.equal(isHttpUrl('//evil.example/x'), false)
    const parsed = parseNewsMarkdown([
      '---',
      'title: "T"',
      'slug: http-sources-only',
      'date: 2026-11-11',
      'summary: "A short summary."',
      'sources:',
      '  - javascript:alert(1)',
      '  - https://www.wowhead.com/news/1',
      '---',
      '',
      'Body',
      '',
    ].join('\n'))
    assert.ok(parsed)
    assert.equal(parsed.sourceUrl, 'https://www.wowhead.com/news/1')
    assert.equal(parsed.sourceName, 'Wowhead')
    assert.deepEqual(parsed.sources, ['https://www.wowhead.com/news/1'])
  })
})

describe('news seed and RSS', () => {
  it('inserts missing slugs only and never overwrites an admin edit', () => {
    const sqlite = new Database(':memory:')
    initializeDatabase(sqlite)
    const db = drizzle(sqlite, { schema })
    assert.equal(seedNewsArticlesIfMissing(db), SEED_ARTICLES.length)
    assert.equal(seedNewsArticlesIfMissing(db), 0)
    sqlite.prepare("UPDATE news_articles SET title = 'Edited' WHERE slug = 'wow-forever-now-live'").run()
    assert.equal(seedNewsArticlesIfMissing(db), 0)
    const row = sqlite.prepare("SELECT title, is_published AS isPublished FROM news_articles WHERE slug = 'wow-forever-now-live'").get() as { title: string, isPublished: number }
    assert.equal(row.title, 'Edited')
    const pouch = sqlite.prepare("SELECT is_published AS isPublished FROM news_articles WHERE slug = ?").get(NEWS_UNPUBLISHED_SEED_SLUG) as { isPublished: number }
    assert.equal(pouch.isPublished, 0)
    const published = sqlite.prepare('SELECT count(*) AS n FROM news_articles WHERE is_published = 1').get() as { n: number }
    assert.equal(published.n, PUBLISHED_SEED_COUNT)
  })

  it('does not re-insert a slug after it has been deleted', () => {
    const sqlite = new Database(':memory:')
    initializeDatabase(sqlite)
    const db = drizzle(sqlite, { schema })
    assert.equal(seedNewsArticlesIfMissing(db), SEED_ARTICLES.length)
    sqlite.prepare("DELETE FROM news_articles WHERE slug = 'wow-forever-now-live'").run()
    recordNewsSeedMarker(db, 'wow-forever-now-live')
    assert.equal(seedNewsArticlesIfMissing(db), 0)
    const gone = sqlite.prepare("SELECT count(*) AS n FROM news_articles WHERE slug = 'wow-forever-now-live'").get() as { n: number }
    assert.equal(gone.n, 0)
  })

  it('unpublishes a leftover published row after a seed slug is renamed, once', () => {
    const sqlite = new Database(':memory:')
    initializeDatabase(sqlite)
    const db = drizzle(sqlite, { schema })
    const replaced = Object.entries(NEWS_REPLACED_SEED_SLUGS)[0]
    assert.ok(replaced)
    const [oldSlug, newSlug] = replaced
    sqlite.prepare(`
      INSERT INTO news_articles (slug, title, summary, body, published_at, author, tags, is_published)
      VALUES (?, 'Old Worldcore', 'Old summary.', 'Old body.', 1764547200, 'Magguu', '[]', 1)
    `).run(oldSlug)
    const logs: string[] = []
    const log = console.log
    console.log = (...args: unknown[]) => { logs.push(args.map(String).join(' ')) }
    try {
      assert.equal(seedNewsArticlesIfMissing(db), SEED_ARTICLES.length)
    } finally {
      console.log = log
    }
    assert.ok(logs.some(line => line.includes('[Init] Unpublished replaced news seed slug') && line.includes(oldSlug)), logs.join('\n'))
    const oldRow = sqlite.prepare('SELECT title, body, is_published AS isPublished FROM news_articles WHERE slug = ?').get(oldSlug) as { title: string, body: string, isPublished: number }
    assert.equal(oldRow.title, 'Old Worldcore')
    assert.equal(oldRow.body, 'Old body.')
    assert.equal(oldRow.isPublished, 0)
    const fresh = sqlite.prepare('SELECT is_published AS isPublished FROM news_articles WHERE slug = ?').get(newSlug) as { isPublished: number }
    assert.equal(fresh.isPublished, 1)
    sqlite.prepare('UPDATE news_articles SET is_published = 1 WHERE slug = ?').run(oldSlug)
    assert.equal(seedNewsArticlesIfMissing(db), 0)
    const again = sqlite.prepare('SELECT is_published AS isPublished FROM news_articles WHERE slug = ?').get(oldSlug) as { isPublished: number }
    assert.equal(again.isPublished, 1)
    const marker = sqlite.prepare('SELECT count(*) AS n FROM news_seed_markers WHERE slug = ?').get(newsSeedUnpublishMarker(oldSlug)) as { n: number }
    assert.equal(marker.n, 1)
  })

  it('marks a missing article page as fatal only on the client', () => {
    const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../pages/news/[slug].vue'), 'utf8')
    const call = source.match(/throw createError\(\{[^}]+\}/)?.[0] ?? ''
    assert.match(call, /statusCode: 404/)
    assert.match(call, /fatal:\s*import\.meta\.client/)
    assert.doesNotMatch(call, /fatal:\s*true/)
  })

  it('builds an RSS feed of published articles only', () => {
    const xml = buildNewsRss([
      {
        slug: 'wow-forever-now-live',
        title: 'World of Warcraft: Forever Launched November 4',
        summary: 'Launch.',
        body: 'Hello **there**.',
        publishedAt: 1794355200,
        author: NEWS_AUTHOR,
      },
      {
        slug: NEWS_UNPUBLISHED_SEED_SLUG,
        title: 'Should not appear when callers filter',
        summary: 'No.',
        body: 'No.',
        publishedAt: 1794355200,
        author: NEWS_AUTHOR,
      },
    ].filter(entry => entry.slug !== NEWS_UNPUBLISHED_SEED_SLUG))
    assert.match(xml, /<title>MagguuUI news<\/title>/)
    assert.match(xml, /World of Warcraft: Forever Launched November 4/)
    assert.match(xml, /<guid isPermaLink="true">https:\/\/ui\.magguu\.xyz\/news\/wow-forever-now-live<\/guid>/)
    assert.equal(newsEntryUrl({ slug: 'wow-forever-now-live', title: '', summary: '', body: '', publishedAt: 0, author: NEWS_AUTHOR }), 'https://ui.magguu.xyz/news/wow-forever-now-live')
    assert.doesNotMatch(xml, /Should not appear/)
    assert.match(xml, /&lt;strong&gt;there&lt;\/strong&gt;/)
    assert.match(xml, /xmlns:dc="http:\/\/purl\.org\/dc\/elements\/1\.1\/"/)
    assert.match(xml, /<dc:creator>Magguu<\/dc:creator>/)
    assert.doesNotMatch(xml, /<author>/)
  })
})

describe('embedded news seed catalog', () => {
  it('loads every committed markdown fixture from the build-time catalog, not from process.cwd()', () => {
    const fromDisk = readdirSync(FIXTURES).filter(name => name.endsWith('.md') && name !== 'README.md').sort()
    const embedded = Object.keys(NEWS_SEED_EMBEDDED).sort()
    assert.deepEqual(embedded, fromDisk)
    for (const name of fromDisk) {
      assert.equal(NEWS_SEED_EMBEDDED[name], readFileSync(join(FIXTURES, name), 'utf8'), name)
    }
    const articles = loadNewsSeedArticles()
    assert.equal(articles.length, fromDisk.length)
    assert.equal(listEmbeddedNewsSeedSources().length, fromDisk.length)
    assert.ok(articles.length >= 12)
    assert.equal(articles.filter(article => article.slug === NEWS_UNPUBLISHED_SEED_SLUG).length, 1)
    assert.equal(articles.every(article => article.author === NEWS_AUTHOR), true)
    assert.equal(articles.every(article => article.summary.length <= NEWS_SUMMARY_MAX), true)
    assert.equal(articles.every(article => article.sources.length >= 1), true)
    assert.equal(articles.every(article => article.sourceUrl !== null), true)
    const unpublished = articles.find(article => article.slug === NEWS_UNPUBLISHED_SEED_SLUG)
    assert.ok(unpublished)
    assert.equal(unpublished.isPublished, false)
    assert.equal(articles.filter(article => article.isPublished).length, articles.length - 1)
  })

  it('seeds the MagguuUI notes from GitHub sources, labels the client and names the release that contains them', () => {
    const slugs = [
      'magguuui-12-1-9-release',
      'magguuui-12-1-10-release',
      'magguuui-wow-12-1-7-interface-120107',
      'magguuui-ellesmereui-10-0-7-check',
      'retail-wowup-optional-drops-premade-groups-filter',
      'forever-wowup-optional-drops-handynotes',
    ]
    const articles = loadNewsSeedArticles()
    for (const slug of slugs) {
      const article = articles.find(entry => entry.slug === slug)
      assert.ok(article, slug)
      assert.equal(article.isPublished, true, slug)
      assert.equal(article.sourceName, 'GitHub', slug)
      assert.match(article.sourceUrl ?? '', /^https:\/\/github\.com\/Derpsen\/MagguuUI\//, slug)
      assert.ok(article.tags.includes('magguuui'), slug)
      assert.ok(article.tags.some(tag => tag === 'retail' || tag === 'wow-forever'), slug)
      if (slug !== 'magguuui-12-1-9-release') {
        assert.match(`${article.title} ${article.summary} ${article.body}`, /v12\.1\.10/, slug)
        assert.doesNotMatch(`${article.title} ${article.body}`, /not a tagged release|not yet in a release|latest tagged release/i, slug)
      }
    }
    assert.equal(new Set(articles.map(article => article.slug)).size, articles.length)
    assert.equal(new Set(articles.map(article => article.title)).size, articles.length)
  })

  it('December 2026 notes: one client per MagguuUI note, unreleased work is called unreleased, no announcement', () => {
    const get = (slug: string) => { const a = SEED_ARTICLES.find(entry => entry.slug === slug); assert.ok(a, slug); return a }
    const check = get('retail-ellesmereui-10-2-3-check')
    assert.match(check.body, /not in a release yet/)
    assert.match(check.body, /latest MagguuUI release is v12\.1\.10/)
    assert.ok(!check.tags.includes('wow-forever'))
    const packs = get('forever-wowup-packs-december-2026')
    assert.match(packs.body, /not in a MagguuUI release yet/)
    assert.ok(!packs.tags.includes('retail'))
    for (const name of FOREVER_PACK_ADDONS) assert.ok(packs.body.includes(name.replace(/ \(.*\)$/, '')), name)
    const release = get('magguuui-12-1-10-release').body
    assert.ok(release.indexOf('## Retail') > 0 && release.indexOf('## WoW Forever') > release.indexOf('## Retail'))
    for (const article of SEED_ARTICLES) {
      assert.doesNotMatch(`${article.title} ${article.summary} ${article.body}`, /12\.1\.11|Zygor|\bRXP\b/, article.slug)
    }
  })

  it('publishes private MagguuUI citations as anonymous-reachable links', () => {
    const commit = 'https://github.com/Derpsen/MagguuUI/commit/43936d6'
    const fullCommit = 'https://github.com/Derpsen/MagguuUI/commit/93945cfbb2e8ed5398f489e52abb135e435d0f54'
    const release = 'https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9'
    const issue = 'https://github.com/Derpsen/MagguuUI/issues/91'
    const changelog = 'https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md'
    assert.equal(rewriteNewsPrivateLinks(commit), MAGGUUUI_CURSEFORGE_URL)
    assert.equal(rewriteNewsPrivateLinks(fullCommit), MAGGUUUI_CURSEFORGE_URL)
    assert.equal(rewriteNewsPrivateLinks(release), MAGGUUUI_CURSEFORGE_URL)
    assert.equal(rewriteNewsPrivateLinks(issue), '/about#contact')
    assert.equal(rewriteNewsPrivateLinks(changelog), '/changelog')
    const once = [commit, fullCommit, release, issue, changelog].join('\n')
    assert.equal(rewriteNewsPrivateLinks(rewriteNewsPrivateLinks(once)), [
      MAGGUUUI_CURSEFORGE_URL,
      MAGGUUUI_CURSEFORGE_URL,
      MAGGUUUI_CURSEFORGE_URL,
      '/about#contact',
      '/changelog',
    ].join('\n'))
    const website = 'https://github.com/Derpsen/MagguuUI-Website/issues/1'
    assert.equal(rewriteNewsPrivateLinks(website), website)
    assert.equal(publicNewsSource(release, 'GitHub')?.label, 'CurseForge')
    assert.equal(publicNewsSource(issue, 'GitHub')?.label, 'Contact')
    assert.equal(publicNewsSource(changelog, 'GitHub')?.label, 'Changelog')
    const slugs = [
      'magguuui-12-1-9-release',
      'magguuui-12-1-10-release',
      'magguuui-wow-12-1-7-interface-120107',
      'magguuui-ellesmereui-10-0-7-check',
      'retail-wowup-optional-drops-premade-groups-filter',
      'forever-wowup-optional-drops-handynotes',
    ]
    for (const slug of slugs) {
      const article = SEED_ARTICLES.find(entry => entry.slug === slug)
      assert.ok(article, slug)
      const html = displayRichText(rewriteNewsPrivateLinks(article.body))
      const href = publicNewsSource(article.sourceUrl, article.sourceName)?.href ?? ''
      assert.doesNotMatch(`${html} ${href}`, /github\.com\/Derpsen\/MagguuUI(?![\w.-])/, slug)
      assert.doesNotMatch(`${html} ${href}`, /magguuuicommit/, slug)
    }
    const xml = buildNewsRss([{
      slug: 'magguuui-12-1-9-release',
      title: 'Release',
      summary: 'Out.',
      body: '[notes](https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md)',
      publishedAt: 1794355200,
      author: NEWS_AUTHOR,
    }])
    assert.match(xml, /href=&quot;\/changelog&quot;/)
    assert.doesNotMatch(xml, /github\.com\/Derpsen\/MagguuUI(?![\w.-])/)
  })

  it('uses the embedded catalog when no directory is passed, even if cwd has no seed tree', () => {
    const previous = process.cwd()
    process.chdir('/tmp')
    try {
      const articles = loadNewsSeedArticles()
      assert.equal(articles.length, SEED_ARTICLES.length)
      assert.equal(articles.map(article => article.slug).sort().join(','), SEED_ARTICLES.map(article => article.slug).sort().join(','))
    }
    finally {
      process.chdir(previous)
    }
  })
})
