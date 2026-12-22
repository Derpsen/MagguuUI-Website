interface ConfirmOptions<T> {
  /** The confirmed action. A rejection keeps the dialog open and shows `failed`. */
  run: (target: T) => Promise<unknown>
  /** Success toast. */
  done: string | ((target: T) => string)
  /** Error toast when the API sends no message. */
  failed: string
}

/** State behind `<AdminConfirm>`: which entry is asked about, whether the action is running, one toast for the outcome. */
export function useConfirm<T>({ run, done, failed }: ConfirmOptions<T>) {
  const toast = useToast()
  const open = ref(false)
  const busy = ref(false)
  const target = shallowRef<T | null>(null)

  function ask(value: T) {
    target.value = value
    open.value = true
  }

  async function confirm() {
    if (target.value === null || busy.value) return
    busy.value = true
    try {
      const title = typeof done === 'string' ? done : done(target.value)
      await run(target.value)
      toast.add({ title, color: 'success' })
      open.value = false
    } catch (error) {
      toast.add({ title: errorMessage(error, failed), color: 'error' })
    } finally {
      busy.value = false
    }
  }

  return reactive({ open, busy, target, ask, confirm })
}
