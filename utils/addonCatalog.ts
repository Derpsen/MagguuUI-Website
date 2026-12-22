import { PROFILE_KEY_BY_SLUG, profileHrefForSlug } from './addonChipMeta'

/**
 * Catalogue text for /addons without what the row already shows: the group says Required / Optional and which WowUp pack,
 * the profile column says whether MagguuUI has a profile. Anything else an admin writes stays.
 */
export function addonCatalogText(description: string | null | undefined): string {
  const text = (description || '')
    .replace(/^\s*(?:required|optional)\b\.?\s*/i, '')
    .replace(/\s*Listed with the WowUp (?:starter|optional) addons in Setup\./gi, '')
    .replace(/\s*MagguuUI applies its [^.]*? when [^.]*? is installed\./gi, '')
    .trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
}

export interface AddonProfileLink { label: string, href: string }

/** Addons whose Magguu settings come with another addon's profile. */
const PROFILE_FROM: Record<string, { slug: string, name: string }> = {
  littlewigs: { slug: 'bigwigs', name: 'BigWigs' },
  'handynotes-mapnotes': { slug: 'handynotes', name: 'HandyNotes' },
}

/** Link to the Magguu profile of an addon on /strings, or null when MagguuUI has none for it. */
export function addonProfileLink(slug: string): AddonProfileLink | null {
  if (PROFILE_KEY_BY_SLUG[slug]) return { label: 'Magguu profile', href: profileHrefForSlug(slug) }
  const from = PROFILE_FROM[slug]
  return from ? { label: `${from.name} profile`, href: profileHrefForSlug(from.slug) } : null
}

/** Name of the page a catalogue URL leads to. */
export function addonSourceLabel(url: string | null | undefined): string {
  if (!url) return ''
  try {
    const host = new URL(url).hostname
    if (/(^|\.)curseforge\.com$/.test(host)) return 'CurseForge'
    if (/(^|\.)wago\.io$/.test(host)) return 'Wago'
    if (/(^|\.)wowinterface\.com$/.test(host)) return 'WoWInterface'
  } catch { /* not a URL */ }
  return 'Download'
}
