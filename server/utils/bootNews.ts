/**
 * First-run seed of Buddy news fixtures. Inserts a slug only once —
 * never overwrites admin edits, and never brings back a deleted slug
 * (see news_seed_markers).
 *
 * Production reads the build-time catalog in newsSeedEmbedded.ts, so a
 * missing /app/server/database/news-seed directory in the runtime image
 * cannot silently skip seeding. An optional directory argument remains
 * for tests that need a custom fixture tree.
 */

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

export const DEFAULT_NEWS_SEED_DIR = join(process.cwd(), 'server/database/news-seed')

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
