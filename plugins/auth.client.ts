/**
 * Client-side session restore from the HttpOnly cookie, on every page load including public pages: without it the admin
 * bar and the edit links on public pages disappear after a full reload.
 *
 * Public HTML is always the anonymous page (it is cached for everybody), so the first client render has to be anonymous
 * too. The session is asked for only once hydration is done; asking before it made every page a hydration mismatch for a
 * logged-in admin. /admin/** keeps the session before the first render: those pages are not server-rendered, and the
 * login page looks the same either way.
 */
export default defineNuxtPlugin(async (nuxtApp) => {
  const { restoreSession } = useAuth()
  if (useRoute().path.startsWith('/admin') || !nuxtApp.isHydrating) {
    await restoreSession()
    return
  }
  nuxtApp.hooks.hookOnce('app:suspense:resolve', () => { void restoreSession() })
})
