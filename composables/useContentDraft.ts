import { changedItems, publishedMap, type DraftItem } from '~/utils/contentDrafts'

interface DraftsResponse {
  items: Array<DraftItem & { updatedAt: number }>
  count: number
  updatedAt: number | null
}

/**
 * Draft / publish state for an admin content editor.
 *
 * Editors save a draft (only the cells that differ from the live content are
 * stored), see the unpublished state, and then Publish or Discard it. Public
 * pages only ever read the published content.
 */
export function useContentDraft(pages: string[]) {
  const { apiFetch } = useApi()
  const draftCount = ref(0)
  const draftUpdatedAt = ref<number | null>(null)
  const publishing = ref(false)
  const discarding = ref(false)
  let published = new Map<string, string>()

  const hasDraft = computed(() => draftCount.value > 0)
  const query = `pages=${encodeURIComponent(pages.join(','))}`

  /** Remember what the live site currently shows (items built from the published content only). */
  function setPublished(items: DraftItem[]) {
    published = publishedMap(items)
  }

  async function fetchDrafts(): Promise<DraftItem[]> {
    try {
      const data = await apiFetch<DraftsResponse>(`/api/v1/admin/content/drafts?${query}`)
      draftCount.value = data.count
      draftUpdatedAt.value = data.updatedAt
      return data.items
    } catch {
      draftCount.value = 0
      draftUpdatedAt.value = null
      return []
    }
  }

  async function saveDraft(items: DraftItem[]): Promise<number> {
    const changed = changedItems(items, published)
    await apiFetch('/api/v1/admin/content/drafts', { method: 'POST', body: { pages, items: changed } })
    draftCount.value = changed.length
    draftUpdatedAt.value = changed.length ? Math.floor(Date.now() / 1000) : null
    return changed.length
  }

  async function publish(): Promise<number> {
    publishing.value = true
    try {
      const res = await apiFetch<{ published: number }>('/api/v1/admin/content/publish', { method: 'POST', body: { pages } })
      draftCount.value = 0
      draftUpdatedAt.value = null
      return res.published
    } finally {
      publishing.value = false
    }
  }

  async function discard(): Promise<void> {
    discarding.value = true
    try {
      await apiFetch(`/api/v1/admin/content/drafts?${query}`, { method: 'DELETE' })
      draftCount.value = 0
      draftUpdatedAt.value = null
    } finally {
      discarding.value = false
    }
  }

  return { draftCount, draftUpdatedAt, hasDraft, publishing, discarding, setPublished, fetchDrafts, saveDraft, publish, discard }
}

interface ContentEditorOptions {
  /** Content pages this editor owns; draft, publish and discard cover all of them. */
  pages: string[]
  /** The form as text; a different text means unsaved edits. */
  serialize: () => string
  /** What the form would store right now. */
  buildItems: () => DraftItem[]
  /** Fill the form: live content first, then `draft.setPublished()`, then the stored draft on top. */
  read: (draft: ReturnType<typeof useContentDraft>) => Promise<void>
}

/** The save cycle of every content page: edit, save as draft, publish or discard. `<AdminContentEditor>` renders it. */
export function useContentEditor({ pages, serialize, buildItems, read }: ContentEditorOptions) {
  const toast = useToast()
  const draft = useContentDraft(pages)
  const loading = ref(true)
  const saving = ref(false)
  /** The form as it was last loaded or saved. */
  const original = ref('')
  /** Goes up after a publish, so the history reloads. */
  const published = ref(0)
  const dirty = computed(() => !loading.value && original.value !== '' && serialize() !== original.value)

  const snapshot = () => nextTick(() => { original.value = serialize() })

  async function load() {
    loading.value = true
    try {
      await read(draft)
    } finally {
      loading.value = false
      void snapshot()
    }
  }

  /** One action at a time, one toast for the outcome. Resolves to false when it failed. */
  async function run(action: () => Promise<{ title: string, description?: string }>, failed: string): Promise<boolean> {
    saving.value = true
    try {
      toast.add({ ...await action(), color: 'success' })
      return true
    } catch (error) {
      toast.add({ title: errorMessage(error, failed), color: 'error' })
      return false
    } finally {
      saving.value = false
    }
  }

  const save = () => run(async () => {
    await draft.saveDraft(buildItems())
    void snapshot()
    return { title: 'Draft saved', description: 'Not live yet. Publish to show it to visitors.' }
  }, 'Could not save the draft')

  const publish = () => run(async () => {
    if (dirty.value) await draft.saveDraft(buildItems())
    const count = await draft.publish()
    await load()
    published.value++
    return { title: 'Published', description: `${count} ${count === 1 ? 'field is' : 'fields are'} live now.` }
  }, 'Publish failed')

  const discard = () => run(async () => {
    await draft.discard()
    await load()
    return { title: 'Draft discarded' }
  }, 'Could not discard the draft')

  onMounted(load)
  useUnsavedGuard(() => dirty.value)

  return reactive({
    loading, saving, original, published, dirty,
    draftCount: draft.draftCount, draftUpdatedAt: draft.draftUpdatedAt, publishing: draft.publishing, discarding: draft.discarding,
    load, save, publish, discard,
  })
}

export type ContentEditor = ReturnType<typeof useContentEditor>
