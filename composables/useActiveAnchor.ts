/** Id of the last listed element that has reached the top of the window (table of contents, marks where the reader is). */
export function useActiveAnchor(ids: () => string[]) {
  const active = ref('')
  let frame = 0

  function update() {
    frame = 0
    const present = ids().filter(id => document.getElementById(id))
    const line = window.innerHeight * 0.3
    const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
    active.value = atEnd
      ? present.at(-1) ?? ''
      : present.filter(id => document.getElementById(id)!.getBoundingClientRect().top <= line).at(-1) ?? present[0] ?? ''
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    cancelAnimationFrame(frame)
  })
  return active
}
