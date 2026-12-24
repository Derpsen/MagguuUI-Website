/**
 * First-run seed of Buddy news fixtures. Inserts a slug only once —
 * never overwrites admin edits, and never brings back a deleted slug
 * (see news_seed_markers). reviseOutdatedNewsSeeds() corrects a known outdated
 * seed text while it is still unedited.
 *
 * Production reads the build-time catalog in newsSeedEmbedded.ts, so a
 * missing /app/server/database/news-seed directory in the runtime image
 * cannot silently skip seeding. An optional directory argument remains
 * for tests that need a custom fixture tree.
 */

import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import type { WebsiteBootDb, WebsiteBootSqlite } from './websiteBootTypes'
import { newsArticles, newsSeedMarkers } from '~/server/database/schema'
import { parseNewsMarkdown } from '~/utils/newsMarkdown'
import { NEWS_AUTHOR, NEWS_REPLACED_SEED_SLUGS, isHttpUrl, publicNewsSource, rewriteNewsPrivateLinks } from '~/utils/news'
import { PUBLIC_SITE_ORIGIN } from '~/utils/siteSettingsDefaults'
import { isPrivateRepoUrl } from '~/utils/privateRepoLinks'
import { NEWS_SEED_EMBEDDED } from './newsSeedEmbedded'

export type NewsSeedSource = { name: string, source: string }

function isSeedMarkdownName(name: string): boolean {
  return name.endsWith('.md') && name !== 'README.md'
}

export function listEmbeddedNewsSeedSources(): NewsSeedSource[] {
  return Object.entries(NEWS_SEED_EMBEDDED)
    .filter(([name]) => isSeedMarkdownName(name))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, source]) => ({ name, source }))
}

export function listNewsSeedSources(dir?: string): NewsSeedSource[] {
  if (!dir) return listEmbeddedNewsSeedSources()
  try {
    return readdirSync(dir)
      .filter(isSeedMarkdownName)
      .sort()
      .map(name => ({ name, source: readFileSync(join(dir, name), 'utf8') }))
  }
  catch {
    return []
  }
}

export function loadNewsSeedArticles(dir?: string) {
  const articles = []
  for (const { source } of listNewsSeedSources(dir)) {
    const parsed = parseNewsMarkdown(source)
    if (parsed) articles.push(parsed)
  }
  return articles
}

export function recordNewsSeedMarker(db: WebsiteBootDb, slug: string): void {
  db.insert(newsSeedMarkers).values({ slug }).onConflictDoNothing().run()
}

export function newsSeedUnpublishMarker(slug: string): string {
  return `unpublish:${slug}`
}

/**
 * One-time unpublish of a leftover published row after a seed slug was renamed.
 * Does not change the body or title. A later admin publish is left alone.
 */
export function unpublishReplacedNewsSeedSlugs(db: WebsiteBootDb): string[] {
  const unpublished: string[] = []
  const remembered = new Set(db.select({ slug: newsSeedMarkers.slug }).from(newsSeedMarkers).all().map(row => row.slug))
  for (const oldSlug of Object.keys(NEWS_REPLACED_SEED_SLUGS)) {
    const marker = newsSeedUnpublishMarker(oldSlug)
    if (remembered.has(marker)) continue
    const row = db.update(newsArticles).set({
      isPublished: false,
      updatedAt: new Date(),
    }).where(and(
      eq(newsArticles.slug, oldSlug),
      eq(newsArticles.isPublished, true),
    )).returning({ slug: newsArticles.slug }).get()
    if (row) unpublished.push(row.slug)
    recordNewsSeedMarker(db, marker)
  }
  if (unpublished.length > 0) {
    console.log(`[Init] Unpublished replaced news seed slug${unpublished.length === 1 ? '' : 's'}: ${unpublished.join(', ')}`)
  }
  return unpublished
}

export function seedNewsArticlesIfMissing(db: WebsiteBootDb, dir?: string): number {
  unpublishReplacedNewsSeedSlugs(db)
  const existing = new Set(db.select({ slug: newsArticles.slug }).from(newsArticles).all().map(row => row.slug))
  const remembered = new Set(db.select({ slug: newsSeedMarkers.slug }).from(newsSeedMarkers).all().map(row => row.slug))
  let inserted = 0
  for (const article of loadNewsSeedArticles(dir)) {
    if (existing.has(article.slug) || remembered.has(article.slug)) {
      recordNewsSeedMarker(db, article.slug)
      continue
    }
    const sourceUrl = article.sourceUrl && isHttpUrl(article.sourceUrl) ? article.sourceUrl : null
    db.insert(newsArticles).values({
      slug: article.slug,
      title: article.title,
      summary: article.summary,
      body: article.body,
      sourceUrl,
      sourceName: sourceUrl ? article.sourceName : null,
      publishedAt: article.publishedAt,
      author: NEWS_AUTHOR,
      tags: JSON.stringify(article.tags),
      isPublished: article.isPublished,
    }).run()
    recordNewsSeedMarker(db, article.slug)
    existing.add(article.slug)
    remembered.add(article.slug)
    inserted++
  }
  if (inserted > 0) {
    console.log(`[Init] Seeded ${inserted} news article${inserted === 1 ? '' : 's'}`)
  }
  return inserted
}

/**
 * SHA-256 of an earlier seed text (title, summary, body) that turned out wrong or outdated, per slug.
 * Get the value with newsTextHash() from the old fixture BEFORE editing it.
 */
export const NEWS_REVISED_SEED_HASHES: Readonly<Record<string, readonly string[]>> = {
  'magguuui-ellesmereui-10-0-7-check': ['0122fad88d1bf3935336bb290e14faa842ef499c6b5b72280a5d35bbba5b35f9'],
  'magguuui-wow-12-1-7-interface-120107': ['6badb1884263a8472a77bbad7d7c8b1d8ff459cf832f7bf601a622c385d38555'],
  'forever-wowup-optional-drops-handynotes': [
    'ecbbf09077c372c87a525316d812a2c6efac47f42aabeb718db49a52e108b9da',
    '0a0ecfc6b1e4626a452891d41176b70b03155bcf74fd597a9cc6ad65ca588dd2',
  ],
  'forever-wowup-packs-december-2026': ['e0b70725e0247297bfd6fe2ad91a7d2fa00dafbd84b1ef3e953ab919e57845b2'],
  'retail-wowup-optional-drops-premade-groups-filter': ['9a7a1419e7a015041ba2cc07c5338a3a88569f403da01114aa3c9cc824ee40b4'],
  'magguuui-12-1-9-release': ['91661e59d09e8058ad4650452ef48c9a14058e698b131b01f9f437f11ae5f708'],
}

export function newsTextHash(article: { title: string, summary: string, body: string }): string {
  return createHash('sha256')
    .update(JSON.stringify([article.title, rewriteNewsPrivateLinks(article.summary), rewriteNewsPrivateLinks(article.body)]))
    .digest('hex')
}

/**
 * Replaces an outdated seed article with the corrected fixture, but only while the stored text is still
 * exactly the old seed. An article edited in the admin keeps its text. Date and published flag stay.
 */
export function reviseOutdatedNewsSeeds(db: WebsiteBootDb, dir?: string): string[] {
  const revised: string[] = []
  for (const article of loadNewsSeedArticles(dir)) {
    const outdated = NEWS_REVISED_SEED_HASHES[article.slug]
    if (!outdated) continue
    const row = db.select().from(newsArticles).where(eq(newsArticles.slug, article.slug)).get()
    if (!row || !outdated.includes(newsTextHash(row))) continue
    const sourceUrl = article.sourceUrl && isHttpUrl(article.sourceUrl) ? article.sourceUrl : null
    db.update(newsArticles).set({
      title: article.title,
      summary: article.summary,
      body: article.body,
      sourceUrl,
      sourceName: sourceUrl ? article.sourceName : null,
      tags: JSON.stringify(article.tags),
      updatedAt: new Date(),
    }).where(eq(newsArticles.id, row.id)).run()
    revised.push(article.slug)
  }
  if (revised.length > 0) console.log(`[Init] Corrected news seed article${revised.length === 1 ? '' : 's'}: ${revised.join(', ')}`)
  return revised
}

/**
 * Derpsen/MagguuUI is private, so its GitHub URLs 404 for visitors. Rewrite those URLs in stored
 * news (summary, body, source) with the same mapping the page uses at render time. Only the URLs
 * change: titles, other text and other repos stay as written. A rewritten source gets an absolute
 * URL (the admin form requires http/https) and the matching label. Idempotent.
 */
export function rewritePrivateNewsLinksInDb(sqlite: WebsiteBootSqlite): number {
  const rows = sqlite.prepare(
    `SELECT id, summary, body, source_url AS sourceUrl, source_name AS sourceName FROM news_articles
     WHERE summary LIKE '%github.com/Derpsen/MagguuUI%' OR body LIKE '%github.com/Derpsen/MagguuUI%' OR source_url LIKE '%github.com/Derpsen/MagguuUI%'`,
  ).all() as Array<{ id: number, summary: string, body: string, sourceUrl: string | null, sourceName: string | null }>
  const update = sqlite.prepare('UPDATE news_articles SET summary = ?, body = ?, source_url = ?, source_name = ? WHERE id = ?')
  let changed = 0
  for (const row of rows) {
    const summary = rewriteNewsPrivateLinks(row.summary)
    const body = rewriteNewsPrivateLinks(row.body)
    let { sourceUrl, sourceName } = row
    if (isPrivateRepoUrl(sourceUrl)) {
      const source = publicNewsSource(sourceUrl, sourceName)!
      sourceUrl = source.href.startsWith('/') ? `${PUBLIC_SITE_ORIGIN}${source.href}` : source.href
      sourceName = source.label
    }
    const fields = Number(summary !== row.summary) + Number(body !== row.body) + Number(sourceUrl !== row.sourceUrl)
    if (fields === 0) continue
    update.run(summary, body, sourceUrl, sourceName, row.id)
    changed += fields
  }
  return changed
}
