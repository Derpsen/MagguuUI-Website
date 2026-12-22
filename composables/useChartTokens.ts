/** Design tokens as plain colours for the canvas charts; read again when the theme changes. */
export function useChartTokens() {
  const isDark = useIsDark()
  const tokens = shallowRef({ text: '', fg: '', line: '', surface: '', accent: '' })

  function read() {
    const shell = document.querySelector('.admin-shell')
    if (!shell) return
    const style = getComputedStyle(shell)
    const token = (name: string) => style.getPropertyValue(name).trim()
    tokens.value = { text: token('--mg-fg-muted'), fg: token('--mg-fg'), line: token('--mg-line'), surface: token('--mg-surface-2'), accent: token('--mg-accent') }
  }

  onMounted(read)
  // The theme class lands on <html> in the same tick.
  watch(isDark, () => requestAnimationFrame(read))
  return tokens
}
