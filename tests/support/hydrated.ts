import type { Page } from '@playwright/test'

/**
 * Resolves once the page is hydrated (Nuxt has attached its event handlers) and the network is quiet.
 * A cold `nuxt dev` server (CI, fresh browser context) can need well over the 5 s default assertion timeout to
 * hydrate, and a key press or an axe run before that either does nothing or runs into a navigation. Waiting on the
 * actual state is the fix, not a longer sleep.
 */
export async function hydrated(page: Page) {
  await page.waitForFunction(() => (window as unknown as { useNuxtApp?: () => { isHydrating: boolean } }).useNuxtApp?.().isHydrating === false, undefined, { timeout: 60_000 })
  await page.waitForLoadState('networkidle')
}

/**
 * Collects Vue's hydration mismatch messages of a page (one per mismatched node, `nuxt dev` prints them in full).
 * A mismatch means the server HTML and the first client render differ; Vue then throws the server markup away.
 */
export function hydrationMismatches(page: Page): string[] {
  const found: string[] = []
  page.on('console', (message) => {
    const text = message.text()
    if (/hydrat/i.test(text) && /mismatch/i.test(text)) found.push(`${new URL(page.url()).pathname}: ${text.replace(/\s+/g, ' ').slice(0, 220)}`)
  })
  return found
}
