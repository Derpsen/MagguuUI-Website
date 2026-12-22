/** One-time boot repairs for published addon profiles. */
import { and, eq } from 'drizzle-orm'
import { newsSeedMarkers, profiles } from '~/server/database/schema'
import type { WebsiteBootDb } from './websiteBootTypes'

/** Addons that left MagguuUI but whose last synced profile is still stored. */
export const UNPUBLISHED_PROFILE_ADDONS = ['PremadeGroupsFilter'] as const

/** Boot markers share one table; the prefix keeps this key apart from news slugs. */
export function profileUnpublishMarker(addon: string): string {
  return `unpublish-profile:${addon}`
}

/** Hides the profiles once and keeps the rows. Publishing one again in the admin is left alone. */
export function unpublishRetiredProfilesOnce(db: WebsiteBootDb): number {
  let hidden = 0
  for (const addon of UNPUBLISHED_PROFILE_ADDONS) {
    const marker = profileUnpublishMarker(addon)
    if (db.select().from(newsSeedMarkers).where(eq(newsSeedMarkers.slug, marker)).get()) continue
    const result = db.update(profiles).set({ isVisible: false, updatedAt: new Date() })
      .where(and(eq(profiles.addon, addon), eq(profiles.isVisible, true)))
      .run()
    hidden += result.changes ?? 0
    db.insert(newsSeedMarkers).values({ slug: marker }).onConflictDoNothing().run()
  }
  if (hidden > 0) console.log(`[Init] Unpublished ${hidden} retired addon profile${hidden === 1 ? '' : 's'}`)
  return hidden
}
