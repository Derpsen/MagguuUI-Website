import type { Ref } from 'vue'
import { copyTextToClipboard } from '~/utils/clipboard'

/** Makes every `.guide-cmd` inside `root` (slash commands in CMS text, see utils/guideSteps.ts) copyable by click, Enter and Space. */
export function useCommandCodes(root: Ref<HTMLElement | null>) {
  const toast = useToast()

  function enhance() {
    root.value?.querySelectorAll<HTMLElement>('.guide-cmd:not([role])').forEach((el) => {
      el.setAttribute('role', 'button')
      el.setAttribute('tabindex', '0')
      el.setAttribute('aria-label', `Copy ${el.textContent}`)
    })
  }

  async function copy(el: HTMLElement) {
    const command = el.textContent?.trim() ?? ''
    if (await copyTextToClipboard(command)) {
      el.dataset.copied = 'true'
      setTimeout(() => { delete el.dataset.copied }, 1800)
      toast.add({ title: `Copied ${command}`, color: 'success', duration: 1800 })
    } else {
      toast.add({ title: 'Copy failed', description: `Type ${command} in game chat.`, color: 'error', duration: 2500 })
    }
  }

  function onClick(event: MouseEvent) {
    const el = (event.target as HTMLElement).closest<HTMLElement>('.guide-cmd')
    if (el) copy(el)
  }
  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const el = (event.target as HTMLElement).closest<HTMLElement>('.guide-cmd')
    if (!el) return
    event.preventDefault()
    copy(el)
  }

  let bound: HTMLElement | null = null
  onMounted(() => {
    bound = root.value
    bound?.addEventListener('click', onClick)
    bound?.addEventListener('keydown', onKey)
    enhance()
  })
  onUpdated(enhance)
  onBeforeUnmount(() => {
    bound?.removeEventListener('click', onClick)
    bound?.removeEventListener('keydown', onKey)
  })
}
