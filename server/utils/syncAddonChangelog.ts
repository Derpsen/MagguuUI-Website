import { db } from '~/server/database'
import { applyAddonChangelog, type AddonChangelogSyncStats } from '~/server/utils/changelogRelease'

export type { AddonChangelogSyncStats }

/**
 * Store the newest CHANGELOG.md heading (rules in changelogRelease.ts).
 * Older ## versions stay on GitHub; admin can still keep historical rows.
 */
export function syncAddonChangelog(markdown: string, from: 'main' | 'release'): AddonChangelogSyncStats {
  return applyAddonChangelog(db, markdown, from)
}
