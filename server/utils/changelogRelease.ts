/**
 * When do addon notes stop being "Unreleased"? One place for the GitHub sync, the release check and the website start.
 *
 * The addon push, the GitHub release and the website deploy arrive in any order. So the site remembers in one settings
 * row which version heading the "Unreleased" row came from, and settles it as soon as that version is out: known to
 * GitHub as a release, or shipped with this website. It also remembers a fingerprint of every text it wrote itself, so
 * it can replace its own text later without touching one that was edited in the admin.
 *
 * Takes the db as a parameter (see websiteBootTypes.ts): unit tests run it on an in-memory database.
 */
import { createHash } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { CURRENT_ADDON_CHANGELOG, scrubPublishedChangelog } from '~/server/database/defaultAddonChangelog'
import { changelogs, settings } from '~/server/database/schema'
import {
  UNRELEASED_CHANGELOG_VERSION,
  compareAddonVersions,
  isAddonReleaseVersion,
  isUnreleasedAddonVersion,
  parseAddonChangelog,
  pickLatestAddonChangelog,
} from '~/server/utils/parseAddonChangelog'
import type { WebsiteBootDb } from './websiteBootTypes'

export const CHANGELOG_STATE_KEY = 'addon_changelog_state'

/**
 * Notes stored as "Unreleased" before the site remembered their version: SHA-256 of the exact text -> its release.
 * v12.1.10 was pushed while the site still shipped v12.1.9.
 */
const RELEASED_NOTES_BY_HASH: Record<string, string> = {
  '5b89153a4509b167a6d5cf9e728592c977966916be16232ce4d1bda3f1a5dd3a': 'v12.1.10',
}

/**
 * Release entries the old sync overwrote with the raw GitHub notes: version -> SHA-256 of that exact text. The start puts
 * the notes shipped with the website back; afterwards the hash no longer matches, and any other wording is left alone.
 */
const RAW_RELEASE_NOTES_HASH: Record<string, string> = {
  'v12.1.9': 'c9789a542092bd11eb630882a8bc8614f0d762695c297a319d01ffc26403aa5a',
}

interface ChangelogState {
  /** The "Unreleased" row this site wrote, the heading it came from, and its text at that time. */
  unreleased?: { id: number, version: string, text: string }
  /** version -> fingerprint of the release text this site wrote. */
  written: Record<string, string>
}

type ChangelogText = { content: string, contentEn: string | null }

export interface AddonChangelogSyncStats {
  inserted: number
  updated: number
  skipped: number
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

function fingerprint(row: ChangelogText): string {
  return sha256(`${scrubPublishedChangelog(row.content)}\0${scrubPublishedChangelog(row.contentEn ?? row.content)}`)
}

/** True when a release entry still holds the raw GitHub notes the old sync wrote over ours, in both language fields. */
export function isRawReleaseChangelog(version: string, row: ChangelogText): boolean {
  return (row.contentEn === null || row.contentEn === row.content) && RAW_RELEASE_NOTES_HASH[version] === sha256(row.content)
}

function readState(db: WebsiteBootDb): ChangelogState {
  const value = db.select().from(settings).where(eq(settings.key, CHANGELOG_STATE_KEY)).get()?.value
  try {
    const state = JSON.parse(value || '{}') as Partial<ChangelogState>
    return { ...state, written: state.written ?? {} }
  }
  catch {
    return { written: {} }
  }
}

function writeState(db: WebsiteBootDb, state: ChangelogState): void {
  const written = Object.fromEntries(Object.entries(state.written)
    .filter(([version]) => compareAddonVersions(version, CURRENT_ADDON_CHANGELOG.version) >= 0))
  const value = JSON.stringify({ ...state, written })
  const existing = db.select().from(settings).where(eq(settings.key, CHANGELOG_STATE_KEY)).get()
  if (existing?.value === value) return
  if (existing) db.update(settings).set({ value, updatedAt: new Date() }).where(eq(settings.id, existing.id)).run()
  else db.insert(settings).values({ key: CHANGELOG_STATE_KEY, value }).run()
}

/** The newest version players can download: GitHub's latest release or the one this website ships, whichever is newer. */
export function releasedAddonVersion(db: WebsiteBootDb): string {
  const shipped = CURRENT_ADDON_CHANGELOG.version
  const recorded = db.select().from(settings).where(eq(settings.key, 'github_latest_version')).get()?.value
  if (!recorded || !isAddonReleaseVersion(recorded)) return shipped
  return compareAddonVersions(recorded, shipped) > 0 ? recorded : shipped
}

/** True when the stored release text is exactly what this site wrote, so it may be replaced. */
export function isSiteWrittenChangelog(db: WebsiteBootDb, version: string, row: ChangelogText): boolean {
  return readState(db).written[version] === fingerprint(row)
}

export function rememberWrittenChangelog(db: WebsiteBootDb, version: string, row: ChangelogText): void {
  const state = readState(db)
  state.written[version] = fingerprint(row)
  writeState(db, state)
}

/** Without `row` the wording did not come from the sync; it then counts as edited. */
export function rememberUnreleasedChangelog(db: WebsiteBootDb, id: number, version: string, row?: ChangelogText): void {
  writeState(db, { ...readState(db), unreleased: { id, version, text: row ? fingerprint(row) : '' } })
}

/**
 * Once the version behind "Unreleased" is out, its notes become the release entry, or go away if that entry exists.
 * A row of unknown origin stays as it is. Returns the settled version.
 */
export function settleUnreleasedChangelog(db: WebsiteBootDb): string | null {
  return db.transaction(() => {
    const state = readState(db)
    const row = db.select().from(changelogs).where(eq(changelogs.version, UNRELEASED_CHANGELOG_VERSION)).get()
    if (!row) return null
    const own = state.unreleased?.id === row.id ? state.unreleased : undefined
    const known = row.contentEn === null || row.contentEn === row.content ? RELEASED_NOTES_BY_HASH[sha256(row.content)] : undefined
    const source = own?.version ?? known
    if (!source || compareAddonVersions(source, releasedAddonVersion(db)) > 0) return null

    const version = source.replace(/-dev$/i, '')
    const untouched = own ? own.text === fingerprint(row) : true
    const target = eq(changelogs.id, row.id)
    if (!db.select().from(changelogs).where(eq(changelogs.version, version)).get()) {
      db.update(changelogs).set({ version, updatedAt: new Date() }).where(target).run()
      if (untouched) state.written[version] = fingerprint(row)
    }
    else if (untouched) {
      db.delete(changelogs).where(target).run()
    }
    else {
      // Edited in the admin: no longer public, but the text is kept as a draft.
      db.update(changelogs).set({ version: `${UNRELEASED_CHANGELOG_VERSION} (${version})`, isPublished: false, updatedAt: new Date() }).where(target).run()
    }
    delete state.unreleased
    writeState(db, state)
    return version
  })
}

/**
 * Store the newest CHANGELOG.md heading: as "Unreleased" while that version is not out, else as its release entry.
 * Texts this site did not write (admin edits, the notes shipped with the website) are never overwritten.
 * `from`: only `main` can tell that unreleased notes were withdrawn; a release tag does not know about newer ones.
 */
export function applyAddonChangelog(db: WebsiteBootDb, markdown: string, from: 'main' | 'release'): AddonChangelogSyncStats {
  const entries = parseAddonChangelog(markdown)
  const latest = pickLatestAddonChangelog(entries)
  const stats: AddonChangelogSyncStats = { inserted: 0, updated: 0, skipped: Math.max(0, entries.length - (latest ? 1 : 0)) }
  if (!latest) return stats

  db.transaction(() => {
    settleUnreleasedChangelog(db)
    const text = { content: latest.content, contentEn: latest.content }
    const values = { ...text, isPublished: true, publishedAt: latest.publishedAt }
    const released = releasedAddonVersion(db)
    const pending = db.select().from(changelogs).where(eq(changelogs.version, UNRELEASED_CHANGELOG_VERSION)).get()
    const own = readState(db).unreleased
    const pendingIsOurs = !!pending && (pending.content === latest.content || (own?.id === pending.id && own.text === fingerprint(pending)))

    if (isUnreleasedAddonVersion(latest.version, released)) {
      if (!pending) {
        const row = db.insert(changelogs).values({ version: UNRELEASED_CHANGELOG_VERSION, ...values }).returning().get()
        rememberUnreleasedChangelog(db, row.id, latest.version, text)
        stats.inserted++
      }
      else if (!pendingIsOurs) {
        stats.skipped++
      }
      else {
        if (pending.content === latest.content) stats.skipped++
        else {
          db.update(changelogs).set({ ...values, updatedAt: new Date() }).where(eq(changelogs.id, pending.id)).run()
          stats.updated++
        }
        rememberUnreleasedChangelog(db, pending.id, latest.version, text)
      }
      return
    }

    if (from === 'main' && pending && pendingIsOurs) {
      db.delete(changelogs).where(eq(changelogs.id, pending.id)).run()
    }

    const existing = db.select().from(changelogs).where(eq(changelogs.version, latest.version)).get()
    const newerThanSite = compareAddonVersions(latest.version, CURRENT_ADDON_CHANGELOG.version) > 0
    if (!existing) {
      db.insert(changelogs).values({ version: latest.version, ...values }).run()
      rememberWrittenChangelog(db, latest.version, text)
      stats.inserted++
    }
    else if (
      newerThanSite
      && isSiteWrittenChangelog(db, latest.version, existing)
      && (existing.content !== latest.content || existing.publishedAt?.getTime() !== latest.publishedAt.getTime())
    ) {
      db.update(changelogs).set({ ...values, updatedAt: new Date() }).where(eq(changelogs.id, existing.id)).run()
      rememberWrittenChangelog(db, latest.version, text)
      stats.updated++
    }
    else {
      stats.skipped++
    }
  })
  return stats
}
