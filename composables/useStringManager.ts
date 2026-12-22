/** State and API calls behind `<AdminStringManager>` (profiles, WowUp, layouts). */

export interface StringItem {
  id: number
  isVisible: boolean
  sortOrder: number
  [key: string]: unknown
}

export interface StringManagerConfig<T extends StringItem> {
  apiBase: string
  entityName: string
  entityNamePlural: string
  /** Key of T whose value is the import string to copy to clipboard */
  stringField: keyof T & string
  defaultForm: () => Partial<T>
}

export function useStringManager<T extends StringItem = StringItem>(config: StringManagerConfig<T>) {
  const { apiFetch } = useApi()
  const toast = useToast()

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const items = ref<T[]>([]) as Ref<T[]>
  const loading = ref(true)
  const search = ref('')
  const selected = reactive(new Set<number>())

  // Modal state
  const modalOpen = ref(false)
  const form = ref<Partial<T>>(config.defaultForm()) as Ref<Partial<T>>
  const formError = ref('')
  const saving = ref(false)
  const editingItem = ref<T | null>(null) as Ref<T | null>

  const { text: lastUpdatedText, touch } = useLastUpdated()

  // Drag-drop
  const dragIdx = ref<number | null>(null)
  const dragOverIdx = ref<number | null>(null)

  // ---------------------------------------------------------------------------
  // Selection helpers (on the filtered list)
  // ---------------------------------------------------------------------------

  function isAllSelected(filteredItems: T[]): boolean {
    return filteredItems.length > 0 && filteredItems.every(item => selected.has(item.id))
  }

  function isSomeSelected(filteredItems: T[]): boolean {
    return filteredItems.some(item => selected.has(item.id))
  }

  function toggleSelect(id: number) {
    if (selected.has(id)) {
      selected.delete(id)
    } else {
      selected.add(id)
    }
  }

  function toggleSelectAll(filteredItems: T[]) {
    if (isAllSelected(filteredItems)) {
      filteredItems.forEach(item => selected.delete(item.id))
    } else {
      filteredItems.forEach(item => selected.add(item.id))
    }
  }

  // ---------------------------------------------------------------------------
  // CRUD
  // ---------------------------------------------------------------------------

  async function load() {
    loading.value = true
    try {
      items.value = await apiFetch<T[]>(config.apiBase)
      touch()
    } catch {
      toast.add({ title: `Error loading ${config.entityNamePlural}`, color: 'error' })
    } finally {
      loading.value = false
    }
  }

  function openCreate() {
    editingItem.value = null
    formError.value = ''
    form.value = config.defaultForm()
    modalOpen.value = true
  }

  function openEdit(item: T) {
    editingItem.value = item
    formError.value = ''
    const fresh: Partial<T> = {}
    const defaults = config.defaultForm()
    for (const key of Object.keys(defaults) as Array<keyof T & string>) {
      fresh[key] = item[key] !== undefined ? item[key] : defaults[key]
    }
    form.value = fresh
    modalOpen.value = true
  }

  async function save() {
    saving.value = true
    formError.value = ''

    const body = { ...form.value }

    try {
      if (editingItem.value) {
        await apiFetch(`${config.apiBase}/${editingItem.value.id}`, { method: 'PUT', body })
        toast.add({ title: `${capitalize(config.entityName)} updated`, color: 'success' })
      } else {
        await apiFetch(config.apiBase, { method: 'POST', body })
        toast.add({ title: `${capitalize(config.entityName)} created`, color: 'success' })
      }

      modalOpen.value = false
      await load()
    } catch (error: unknown) {
      formError.value = errorMessage(error, `Error saving ${config.entityName}`)
    } finally {
      saving.value = false
    }
  }

  async function toggleVisibility(item: T) {
    try {
      await apiFetch(`${config.apiBase}/${item.id}`, {
        method: 'PATCH',
        body: { isVisible: !item.isVisible },
      })
      item.isVisible = !item.isVisible
    } catch {
      toast.add({ title: `Error toggling visibility`, color: 'error' })
    }
  }

  const removal = useConfirm<T>({
    run: async (item) => { await apiFetch(`${config.apiBase}/${item.id}`, { method: 'DELETE' }); selected.delete(item.id); await load() },
    done: `${capitalize(config.entityName)} deleted`,
    failed: `Error deleting ${config.entityName}`,
  })

  const bulkRemoval = useConfirm<number>({
    run: async () => {
      await apiFetch(`${config.apiBase}/bulk-delete`, { method: 'POST', body: { ids: [...selected] } })
      selected.clear()
      await load()
    },
    done: count => `${count} ${config.entityNamePlural} deleted`,
    failed: `Error deleting ${config.entityNamePlural}`,
  })

  // ---------------------------------------------------------------------------
  // Clipboard
  // ---------------------------------------------------------------------------

  async function copyString(item: T) {
    const text = String(item[config.stringField] ?? '')
    try {
      await navigator.clipboard.writeText(text)
      toast.add({ title: `Copied to clipboard`, color: 'success' })
    } catch {
      // Fallback for older browsers / insecure contexts
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.cssText = 'position:fixed;opacity:0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      toast.add({ title: `Copied to clipboard`, color: 'success' })
    }
  }

  // ---------------------------------------------------------------------------
  // Drag & drop reorder
  // ---------------------------------------------------------------------------

  function onDragStart(event: DragEvent, idx: number) {
    dragIdx.value = idx
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(idx))
    }
  }

  function resetDrag() {
    dragIdx.value = null
    dragOverIdx.value = null
  }

  async function onDrop(event: DragEvent, toIdx: number, filteredItems: T[]) {
    event.preventDefault()
    const fromIdx = dragIdx.value
    resetDrag()
    if (fromIdx === null || fromIdx === toIdx) return

    const fromItem = filteredItems[fromIdx]
    const toItem = filteredItems[toIdx]
    if (!fromItem || !toItem) return

    const full = [...items.value]
    const fromFull = full.findIndex(item => item.id === fromItem.id)
    const toFull = full.findIndex(item => item.id === toItem.id)
    if (fromFull < 0 || toFull < 0) return
    const [moved] = full.splice(fromFull, 1)
    if (!moved) return
    full.splice(toFull, 0, moved)
    items.value = full

    try {
      await apiFetch(`${config.apiBase}/reorder`, {
        method: 'POST',
        body: { items: full.map((item, idx) => ({ id: item.id, sortOrder: idx })) },
      })
    } catch {
      toast.add({ title: 'Error reordering', color: 'error' })
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  onMounted(load)
  useCreateAction(openCreate)

  return {
    items, loading, search, selected, lastUpdatedText,
    modalOpen, form, formError, saving, editingItem,
    dragIdx, dragOverIdx, onDragStart, onDrop, resetDrag,
    isAllSelected, isSomeSelected, toggleSelect, toggleSelectAll,
    openCreate, openEdit, save, toggleVisibility, copyString,
    removal, bulkRemoval,
  }
}
