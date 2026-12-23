import { PUBLIC_SITE_SETTINGS_DEFAULTS } from '~/utils/siteSettingsDefaults'

/**
 * IMPORTANT: This composable is intentionally NOT async.
 *
 * `useFetch` is already reactive and Nuxt waits for in-flight SSR fetches
 * before serializing the page, so there is no need to await it manually.
 * Awaiting useFetch here previously caused "[nuxt] instance unavailable"
 * errors on pages that called other composables (useRoute, additional
 * useFetch) after `await usePublicPageSeo(...)`, because Nuxt 4 can drop
 * the AsyncLocalStorage instance context across nested awaits.
 *
 * Same rule for public pages: never await useFetch / await useAsyncData
 * in script setup — it intermittently 500s SSR (hard reload / cold nav).
 */
export function usePublicSiteSettings() {
  const siteSettings = useState<Record<string, string>>('site-settings', () => ({ ...PUBLIC_SITE_SETTINGS_DEFAULTS }))

  const request = useFetch<{ success: boolean, data: Record<string, string> }>('/api/v1/settings', {
    key: 'public-site-settings',
    default: () => ({ success: true, data: {} as Record<string, string> }),
  })

  const mirror = () => {
    const payload = request.data.value?.data
    if (payload && typeof payload === 'object') {
      siteSettings.value = {
        ...PUBLIC_SITE_SETTINGS_DEFAULTS,
        ...payload,
      }
    }
  }

  // Mirror the fetch result into shared state. An effect runs only once on the server, at setup. The layout is the first
  // caller, so at that point nothing is loaded yet: it was rendered with the defaults, while the browser started with the
  // real settings (a site notice was missing in the HTML and every page hydrated with a mismatch). The prefetch hook
  // copies the settings after they arrived and before the component is rendered.
  watchEffect(mirror)
  onServerPrefetch(async () => {
    await request
    mirror()
  })

  return siteSettings
}
