/** "Updated 2m ago" next to a refresh button; call `touch()` after each successful load. */
export function useLastUpdated() {
  const at = ref<number | null>(null)
  const now = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  const text = computed(() => {
    if (at.value === null) return ''
    const seconds = Math.max(0, Math.floor((now.value - at.value) / 1000))
    if (seconds < 10) return 'Updated just now'
    if (seconds < 60) return `Updated ${seconds}s ago`
    if (seconds < 3600) return `Updated ${Math.floor(seconds / 60)}m ago`
    return `Updated ${Math.floor(seconds / 3600)}h ago`
  })

  function touch() {
    at.value = now.value = Date.now()
  }

  onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 10_000) })
  onUnmounted(() => clearInterval(timer))
  return { text, touch }
}
