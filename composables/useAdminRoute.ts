/**
 * Query-driven state of admin pages. The admin layout keeps a page mounted while only the query changes (so typed text,
 * focus and unsaved edits survive), which means a page has to follow the query itself. These helpers are the one way to.
 */

/** A tab or filter mirrored in the URL. Unknown or missing values fall back, so a plain sidebar link shows the default. */
export function useRouteTab<T extends string>(values: readonly T[], fallback: T, key = 'tab'): Ref<T> {
  const route = useRoute()
  const router = useRouter()
  const path = route.path
  const read = (): T => values.find(v => v === route.query[key]) ?? fallback
  const tab = ref(read()) as Ref<T>
  watch(() => route.query[key], () => { if (route.path === path) tab.value = read() })
  watch(tab, (value) => { if (value !== read()) router.replace({ query: { ...route.query, [key]: value } }) })
  return tab
}

/** `?action=create` (command palette) opens the form, then leaves the URL so a reload or a second call works. */
export function useCreateAction(open: () => void) {
  const route = useRoute()
  const router = useRouter()
  const path = route.path
  function run() {
    if (route.path !== path || route.query.action !== 'create') return
    const query = { ...route.query }
    delete query.action
    void router.replace({ query })
    nextTick(open)
  }
  onMounted(run)
  watch(() => route.query.action, run)
}

/** Ask before leaving a page with unsaved edits. */
export function useUnsavedGuard(dirty: () => boolean) {
  onBeforeRouteLeave(() => !dirty() || window.confirm('You have unsaved changes. Leave anyway?'))
}
