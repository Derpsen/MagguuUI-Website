<template>
  <div class="admin-page">
    <AdminPageHeader title="Changelog" description="Release notes on the public changelog. Drafts are only visible here.">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">New Entry</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <div class="admin-toolbar">
        <AdminTabs v-model="statusFilter" :tabs="tabs" label="Filter by status" />
        <UInput v-model="searchQuery" icon="i-heroicons-magnifying-glass" placeholder="Search..." class="admin-toolbar__search" />
      </div>

      <div v-if="selectedIds.size" class="admin-bulkbar">
        <span>{{ selectedIds.size }} selected</span>
        <UButton size="sm" variant="soft" color="neutral" icon="i-heroicons-eye" @click="bulkPublish(true)">Publish</UButton>
        <UButton size="sm" variant="soft" color="neutral" icon="i-heroicons-eye-slash" @click="bulkPublish(false)">Unpublish</UButton>
        <UButton size="sm" variant="soft" color="error" icon="i-heroicons-trash" @click="bulkRemoval.ask(selectedIds.size)">Delete</UButton>
        <UButton size="sm" variant="ghost" color="neutral" @click="selectedIds = new Set()">Clear selection</UButton>
      </div>

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <table v-else-if="paginatedItems.length" class="admin-table">
        <thead>
          <tr>
            <th class="w-8"><input type="checkbox" aria-label="Select this page" :checked="allPageSelected" :indeterminate="somePageSelected && !allPageSelected" @change="toggleSelectAll"></th>
            <th>Entry</th>
            <th>Status</th>
            <th>Date</th>
            <th class="admin-table__actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedItems" :key="item.id">
            <td><input type="checkbox" :aria-label="`Select ${entryTitle(item)}`" :checked="selectedIds.has(item.id)" @change="toggleSelect(item.id)"></td>
            <td class="admin-table__main">
              <button type="button" class="admin-link" @click="openEdit(item)">{{ entryTitle(item) }}</button>
              <p class="admin-table__sub line-clamp-1">{{ plainTextPreview(item.content) }}</p>
            </td>
            <td><UBadge size="sm" variant="subtle" :color="item.isPublished ? 'success' : 'warning'">{{ item.isPublished ? 'Live' : 'Draft' }}</UBadge></td>
            <td class="whitespace-nowrap">{{ adminDate(item.publishedAt || item.createdAt) }}</td>
            <td class="admin-table__actions">
              <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${entryTitle(item)}`" @click="openEdit(item)" />
              <AdminIconButton :icon="item.isPublished ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'" :label="`${item.isPublished ? 'Unpublish' : 'Publish'} ${entryTitle(item)}`" @click="togglePublish(item)" />
              <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${entryTitle(item)}`" @click="removal.ask(item)" />
            </td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else-if="isFiltering" title="No matches" description="No entry matches the search or filter.">
        <template #actions><UButton icon="i-heroicons-x-mark" color="neutral" variant="ghost" @click="resetFilters">Clear filters</UButton></template>
      </AdminEmptyState>
      <AdminEmptyState v-else title="No changelog entries" description="Create the first release note." />

      <AdminPager v-model="currentPage" :total="totalPages" />
    </div>

    <AdminDialog v-model:open="modalOpen" :title="editing ? 'Edit Entry' : 'New Entry'" :submit-label="editing ? 'Save Changes' : 'Create Entry'" :busy="saving" :error="formError" wide @submit="save">
      <AdminField label="Version"><UInput v-model="form.version" placeholder="e.g. 2.1.0 or auto" :disabled="saving" /></AdminField>
      <AdminField label="Content" group><TipTapEditor v-model="form.content" placeholder="What changed in this version..." min-height="260px" /></AdminField>
      <AdminSwitch v-model="form.isPublished" label="Publish" description="Show the entry on the public changelog." :disabled="saving" />
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete entry?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target ? entryTitle(removal.target) : '' }}</strong> will be permanently deleted.
    </AdminConfirm>
    <AdminConfirm v-model:open="bulkRemoval.open" :title="`Delete ${selectedIds.size} entries?`" confirm-label="Delete All" :busy="bulkRemoval.busy" @confirm="bulkRemoval.confirm">
      This action cannot be undone.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "admin" })

const toast = useToast()
const { apiFetch } = useApi()

interface Changelog {
  id: number
  version: string
  content: string
  contentEn: string | null
  isPublished: boolean
  publishedAt: string | null
  createdAt: string
}

const items = ref<Changelog[]>([])
const loading = ref(true)
const modalOpen = ref(false)
const editing = ref<Changelog | null>(null)
const saving = ref(false)
const formError = ref("")
const form = reactive({ version: "", content: "", isPublished: false })
const statusFilter = ref("all")
const searchQuery = ref("")
const currentPage = ref(1)
const PAGE_SIZE = 10

// Bulk selection
const selectedIds = ref(new Set<number>())

const allPageSelected = computed(() => paginatedItems.value.length > 0 && paginatedItems.value.every(i => selectedIds.value.has(i.id)))
const somePageSelected = computed(() => paginatedItems.value.some(i => selectedIds.value.has(i.id)))

function toggleSelect(id: number) {
  const s = new Set(selectedIds.value)
  if (s.has(id)) {
    s.delete(id)
  } else {
    s.add(id)
  }
  selectedIds.value = s
}

function toggleSelectAll() {
  if (allPageSelected.value) {
    const s = new Set(selectedIds.value)
    for (const item of paginatedItems.value) s.delete(item.id)
    selectedIds.value = s
  } else {
    const s = new Set(selectedIds.value)
    for (const item of paginatedItems.value) s.add(item.id)
    selectedIds.value = s
  }
}

async function bulkPublish(publish: boolean) {
  try {
    for (const id of selectedIds.value) {
      await apiFetch(`/api/v1/admin/changelogs/${id}`, { method: "PUT", body: { isPublished: publish } })
    }
    toast.add({ title: `${selectedIds.value.size} entries ${publish ? 'published' : 'unpublished'}`, color: "success" })
    selectedIds.value = new Set()
    await load()
  } catch {
    toast.add({ title: "Error", color: "error" })
  }
}

const bulkRemoval = useConfirm<number>({
  run: async () => {
    for (const id of selectedIds.value) await apiFetch(`/api/v1/admin/changelogs/${id}`, { method: "DELETE" })
    selectedIds.value = new Set()
    await load()
  },
  done: count => `${count} entries deleted`,
  failed: "Could not delete all entries",
})

// Filters
const filteredItems = computed(() => {
  if (statusFilter.value === "all") return items.value
  if (statusFilter.value === "published") return items.value.filter(i => i.isPublished && i.version !== "auto")
  if (statusFilter.value === "draft") return items.value.filter(i => !i.isPublished)
  if (statusFilter.value === "auto") return items.value.filter(i => i.version === "auto")
  return items.value
})

const filteredAndSearched = computed(() => {
  if (!searchQuery.value.trim()) return filteredItems.value
  const q = searchQuery.value.toLowerCase().trim()
  return filteredItems.value.filter(i => i.version.toLowerCase().includes(q) || stripHtml(i.content).toLowerCase().includes(q))
})

const isFiltering = computed(() => statusFilter.value !== "all" || searchQuery.value.trim().length > 0)

function resetFilters() {
  statusFilter.value = "all"
  searchQuery.value = ""
}

const tabs = computed(() => [
  { id: "all", label: "All", count: items.value.length },
  { id: "published", label: "Live", count: items.value.filter(i => i.isPublished && i.version !== "auto").length },
  { id: "draft", label: "Draft", count: items.value.filter(i => !i.isPublished).length },
  { id: "auto", label: "Auto", count: items.value.filter(i => i.version === "auto").length },
])

const totalPages = computed(() => Math.max(1, Math.ceil(filteredAndSearched.value.length / PAGE_SIZE)))
const paginatedItems = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredAndSearched.value.slice(start, start + PAGE_SIZE)
})

watch([statusFilter, searchQuery], () => { currentPage.value = 1 })
watch(filteredAndSearched, () => {
  if (currentPage.value > totalPages.value) currentPage.value = Math.max(1, totalPages.value)
})

// Helpers
function entryTitle(item: Changelog) {
  if (item.version !== "auto") return `Version ${item.version}`
  const day = item.content?.match(/Changes\s+(\d{4}-\d{2}-\d{2})/)?.[1]
  return day ? `Changes ${adminDate(day)}` : "Auto-generated changes"
}

// CRUD
async function load() {
  loading.value = true
  try { items.value = await apiFetch("/api/v1/admin/changelogs") }
  catch { toast.add({ title: "Error", color: "error" }) }
  finally { loading.value = false }
}

onMounted(load)
useCreateAction(openCreate)

function openCreate() {
  editing.value = null
  formError.value = ""
  Object.assign(form, { version: "", content: "", isPublished: false })
  modalOpen.value = true
}

function openEdit(item: Changelog) {
  editing.value = item
  formError.value = ""
  Object.assign(form, { version: item.version, content: item.content, isPublished: item.isPublished })
  modalOpen.value = true
}

async function save() {
  if (!form.version.trim() || !form.content.trim()) { formError.value = "Version and content are required"; return }
  saving.value = true
  formError.value = ""
  try {
    const body = { ...form, contentEn: form.content }
    if (editing.value) {
      await apiFetch(`/api/v1/admin/changelogs/${editing.value.id}`, { method: "PUT", body })
      toast.add({ title: "Entry updated", color: "success" })
    } else {
      await apiFetch("/api/v1/admin/changelogs", { method: "POST", body })
      toast.add({ title: "Entry created", color: "success" })
    }
    modalOpen.value = false
    await load()
  } catch (error: unknown) {
    formError.value = errorMessage(error, "Error")
  } finally {
    saving.value = false
  }
}

async function togglePublish(item: Changelog) {
  try {
    await apiFetch(`/api/v1/admin/changelogs/${item.id}`, { method: "PUT", body: { isPublished: !item.isPublished } })
    await load()
    toast.add({ title: item.isPublished ? "Unpublished" : "Published", color: "success" })
  } catch { toast.add({ title: "Error", color: "error" }) }
}

const removal = useConfirm<Changelog>({
  run: async (item) => { await apiFetch(`/api/v1/admin/changelogs/${item.id}`, { method: "DELETE" }); selectedIds.value.delete(item.id); await load() },
  done: "Entry deleted",
  failed: "Could not delete the entry",
})
</script>
