/**
 * News article contract (SQLite rows and public /news API).
 * Author is always Magguu. Summary is at most 160 characters.
 */

import { MAGGUUUI_CURSEFORGE_URL } from './privateRepoLinks'

export const NEWS_AUTHOR = 'Magguu'
export const NEWS_SUMMARY_MAX = 160
export const NEWS_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** Time-sensitive seed that must stay unpublished; the Twitch drop ended 2026-11-13 01:30 Europe/Berlin. */
export const NEWS_UNPUBLISHED_SEED_SLUG = 'pouch-of-violet-dust-launch-celebration'
/** Old seed slugs replaced by a later fixture. Boot unpublishes a leftover published row once. */
export const NEWS_REPLACED_SEED_SLUGS: Record<string, string> = {
  'echoes-of-the-worldcore-announced': 'echoes-of-the-worldcore-december-1',
}

export type NewsArticle = {
  id: number
  slug: string
  title: string
  summary: string
  body: string
  sourceUrl: string | null
  sourceName: string | null
  publishedAt: number
  author: typeof NEWS_AUTHOR
  tags: string[]
  isPublished: boolean
}

export type NewsArticleListItem = Omit<NewsArticle, 'body'>

export function isNewsSlug(value: string): boolean {
  return NEWS_SLUG_PATTERN.test(value) && value.length <= 120
}

/** Accept only absolute http(s) URLs with a hostname. */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname)
  }
  catch {
    return false
  }
}

export function parseNewsTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map(item => String(item).trim().toLowerCase()).filter(Boolean))]
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      return parseNewsTags(JSON.parse(raw))
    } catch {
      return [...new Set(raw.split(',').map(item => item.trim().toLowerCase()).filter(Boolean))]
    }
  }
  return []
}

/**
 * True when `host` is exactly `domain` or a subdomain of it.
 * `evilwowhead.com` and `wowhead.com.evil.com` must not match `wowhead.com`
 * (CodeQL js/incomplete-url-substring-sanitization).
 */
export function hostnameMatches(host: string, domain: string): boolean {
  const h = host.replace(/^www\./, '').toLowerCase()
  const d = domain.replace(/^www\./, '').toLowerCase()
  if (!h || !d) return false
  return h === d || h.endsWith(`.${d}`)
}

/**
 * Derpsen/MagguuUI is private. GitHub answers an anonymous request with 404
 * (not 403) so the repo's existence stays hidden. News still cites those
 * objects, but public hrefs go to a page an anonymous visitor can open:
 * changelog blob → /changelog, issues → /about#contact, every other private
 * URL (commits, tags, releases) → the public CurseForge addon page.
 * The whole URL is replaced. A prefix swap would glue `commit/…` onto CurseForge.
 */
const PRIVATE_NEWS_URL = /https?:\/\/(?:www\.)?github\.com\/Derpsen\/MagguuUI(?![\w.-])[^\s)<>"']*/gi

export function rewriteNewsPrivateLinks(text: string): string {
  if (!text || !/github\.com\/Derpsen\/MagguuUI(?![\w.-])/i.test(text)) return text
  return text.replace(PRIVATE_NEWS_URL, (url) => {
    if (/\/blob\/\S*CHANGELOG\.md/i.test(url)) return '/changelog'
    if (/\/issues(?:[/?#]|$)/i.test(url)) return '/about#contact'
    return MAGGUUUI_CURSEFORGE_URL
  })
}

export function publicNewsSource(
  sourceUrl: string | null | undefined,
  sourceName: string | null | undefined,
): { href: string, label: string } | null {
  const raw = sourceUrl?.trim() || ''
  if (!raw) return null
  const href = rewriteNewsPrivateLinks(raw)
  if (href === raw) return { href, label: sourceName?.trim() || sourceNameFromUrl(raw) }
  if (href === '/changelog') return { href, label: 'Changelog' }
  if (href.startsWith('/about')) return { href, label: 'Contact' }
  return { href, label: 'CurseForge' }
}

export function sourceNameFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname
    if (hostnameMatches(host, 'blizzard.com')) return 'Blizzard News'
    if (hostnameMatches(host, 'wowhead.com')) return 'Wowhead'
    if (hostnameMatches(host, 'icy-veins.com')) return 'Icy Veins'
    if (hostnameMatches(host, 'github.com')) return 'GitHub'
    const bare = host.replace(/^www\./, '').toLowerCase()
    return bare || 'Source'
  } catch {
    return 'Source'
  }
}

export function publishedAtFromDate(value: string | number | Date): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? Math.floor(value / 1000) : Math.floor(value)
  }
  const date = value instanceof Date ? value : new Date(`${String(value).trim()}T00:00:00.000Z`)
  const ms = date.getTime()
  return Number.isNaN(ms) ? null : Math.floor(ms / 1000)
}
