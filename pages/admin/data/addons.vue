<template>
  <div class="admin-page">
    <AdminPageHeader title="Addon Catalogue" description="The public addon list, synced from MagguuUI.toc. A resync never brings retired addons back.">
      <template #actions>
        <UButton :color="stale && !loading ? 'warning' : 'neutral'" :variant="stale && !loading ? 'soft' : 'ghost'" icon="i-heroicons-arrow-path" :loading="syncing" @click="resync">Resync from .toc</UButton>
        <UButton icon="i-heroicons-plus" @click="openCreate">Manual entry</UButton>
      </template>
    </AdminPageHeader>

    <AdminStats :items="stats" :loading="loading && !items.length" />

    <div>
      <div class="admin-toolbar">
        <UInput v-model="search" icon="i-heroicons-magnifying-glass" placeholder="Search addon" class="admin-toolbar__search" />
        <USelect v-model="stateFilter" :items="stateOptions" value-key="value" class="w-full sm:w-40" aria-label="Filter by state" />
        <USelect v-model="categoryFilter" :items="categoryOptions" value-key="value" class="w-full sm:w-48" aria-label="Filter by category" />
        <span class="admin-toolbar__note">Showing {{ filteredAddons.length }} of {{ items.length }}</span>
      </div>

      <p v-if="stale && !loading" class="admin-note admin-note--warn">
        The last sync is older than {{ STALE_SYNC_DAYS }} days. Resync to refresh the companion metadata.
      </p>

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <table v-else-if="filteredAddons.length" class="admin-table">
        <thead>
          <tr><th>Name</th><th>Description</th><th>Category</th><th>Source</th><th>State</th><th class="admin-table__num">Order</th><th class="admin-table__actions">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="addon in filteredAddons" :key="addon.id">
            <td class="admin-table__main">
              <button type="button" class="admin-link" @click="openEdit(addon)"><span v-if="addon.emoji" class="mr-1.5" aria-hidden="true">{{ addon.emoji }}</span>{{ addon.name }}</button>
              <p v-if="addon.tocName && addon.tocName !== addon.name" class="admin-table__sub">.toc: {{ addon.tocName }}</p>
            </td>
            <td class="admin-table__wide"><span class="line-clamp-2 text-mg-fg-muted">{{ addon.description || '–' }}</span></td>
            <td>{{ addon.category }}</td>
            <td>{{ addon.source }}</td>
            <td>
              <UBadge v-if="!addon.isAvailable" color="error" variant="subtle" size="sm">unavailable</UBadge>
              <UBadge v-else-if="!addon.isVisible" color="neutral" variant="subtle" size="sm">hidden</UBadge>
              <UBadge v-else color="success" variant="subtle" size="sm">live</UBadge>
            </td>
            <td class="admin-table__num" data-label="Order">{{ addon.sortOrder }}</td>
            <td class="admin-table__actions">
              <AdminIconButton :icon="addon.isVisible ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'" :label="`${addon.isVisible ? 'Hide' : 'Show'} ${addon.name}`" @click="toggleVisibility(addon)" />
              <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${addon.name}`" @click="openEdit(addon)" />
              <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${addon.name}`" @click="removal.ask(addon)" />
            </td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else-if="items.length" title="No matches" description="No addon matches the search or filters." />
      <AdminEmptyState v-else title="No addons yet" description="Run a resync against the .toc, or add a manual entry." />
    </div>

    <AdminDialog v-model:open="modalOpen" :title="editingItem ? 'Edit Addon' : 'New Addon'" submit-label="Save" :busy="saving" :disabled="!canSubmit" :error="formError" wide @submit="save">
      <div class="admin-form-grid">
        <AdminField label="Slug *"><UInput v-model="form.slug" placeholder="lowercase-kebab-case" :disabled="saving || !!editingItem" /></AdminField>
        <AdminField label=".toc name"><UInput v-model="form.tocName" placeholder="optional" :disabled="saving" /></AdminField>
        <AdminField label="Display name *"><UInput v-model="form.name" :disabled="saving" /></AdminField>
        <AdminField label="Category *"><USelect v-model="form.category" :items="categoryFormOptions" value-key="value" :disabled="saving" /></AdminField>
        <AdminField label="Emoji"><UInput v-model="form.emoji" :disabled="saving" /></AdminField>
        <AdminField label="Sort order"><UInput v-model.number="form.sortOrder" type="number" :disabled="saving" /></AdminField>
      </div>
      <AdminField label="URL"><UInput v-model="form.url" placeholder="https://www.curseforge.com/wow/addons/..." :disabled="saving" /></AdminField>
      <AdminField label="Description"><UTextarea v-model="form.description" :rows="3" :disabled="saving" /></AdminField>
      <div class="admin-form-grid">
        <AdminSwitch v-model="form.isVisible" label="Visible" description="Listed on the public site." :disabled="saving" />
        <AdminSwitch v-if="editingItem" v-model="form.isAvailable" label="Available" description="Off when the addon left the .toc." :disabled="saving" />
      </div>
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete addon?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.name }}</strong> will be removed. If it still appears in MagguuUI.toc, the next sync will recreate it.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })

interface AddonRow {
  id: number
  slug: string
  tocName: string | null
  name: string
  category: 'required' | 'core' | 'optional'
  emoji: string | null
  description: string | null
  url: string | null
  sortOrder: number
  isVisible: boolean
  isAvailable: boolean
  source: 'toc' | 'manual'
  lastSyncedAt: string | number | null
}

interface AddonForm {
  slug: string
  tocName: string
  name: string
  category: 'required' | 'core' | 'optional'
  emoji: string
  description: string
  url: string
  sortOrder: number
  isVisible: boolean
  isAvailable: boolean
}

const { apiFetch } = useApi()
const toast = useToast()

const items = ref<AddonRow[]>([])
const loading = ref(true)
const search = ref('')
const stateFilter = ref<'onsite' | 'all' | 'hidden' | 'unavailable'>('onsite')
const categoryFilter = ref('all')

const modalOpen = ref(false)
const editingItem = ref<AddonRow | null>(null)
const saving = ref(false)
const formError = ref('')
const form = ref<AddonForm>(emptyForm())

const syncing = ref(false)

function emptyForm(): AddonForm {
  return {
    slug: '',
    tocName: '',
    name: '',
    category: 'optional',
    emoji: '',
    description: '',
    url: '',
    sortOrder: 0,
    isVisible: true,
    isAvailable: true,
  }
}

const categoryOptions = [
  { label: 'All categories', value: 'all' },
  { label: 'Required', value: 'required' },
  { label: 'Core', value: 'core' },
  { label: 'Optional', value: 'optional' },
]

const stateOptions = [
  { label: 'On site', value: 'onsite' },
  { label: 'All rows', value: 'all' },
  { label: 'Hidden', value: 'hidden' },
  { label: 'Unavailable', value: 'unavailable' },
]

const categoryFormOptions = categoryOptions.slice(1)

const onSiteAddons = computed(() => items.value.filter(a => a.isVisible && a.isAvailable))

const filteredAddons = computed(() => {
  let result = items.value
  if (stateFilter.value === 'onsite') result = result.filter(a => a.isVisible && a.isAvailable)
  else if (stateFilter.value === 'hidden') result = result.filter(a => !a.isVisible)
  else if (stateFilter.value === 'unavailable') result = result.filter(a => !a.isAvailable)
  if (categoryFilter.value && categoryFilter.value !== 'all') result = result.filter(a => a.category === categoryFilter.value)
  if (search.value.trim()) {
    const q = search.value.toLowerCase().trim()
    result = result.filter(a =>
      a.name.toLowerCase().includes(q)
      || a.slug.toLowerCase().includes(q)
      || (a.tocName && a.tocName.toLowerCase().includes(q)),
    )
  }
  return result
})

const stats = computed(() => {
  const live = onSiteAddons.value
  const base = live.filter(a => a.category !== 'optional').length
  return [
    { label: 'Catalogue', value: items.value.length },
    { label: 'On site', value: live.length },
    { label: 'Required + core', value: base },
    { label: 'Optional', value: live.length - base },
    { label: 'Last .toc sync', value: lastSyncedMs.value ? adminDateTime(lastSyncedMs.value / 1000) : 'never', alert: stale.value },
  ]
})

const canSubmit = computed(() => Boolean(form.value.slug.trim() && form.value.name.trim()))

const STALE_SYNC_DAYS = 14

const lastSyncedMs = computed(() => {
  const stamps = items.value
    .map(a => (typeof a.lastSyncedAt === 'number' ? a.lastSyncedAt * 1000 : a.lastSyncedAt ? Date.parse(String(a.lastSyncedAt)) : 0))
    .filter(n => n > 0)
  if (!stamps.length) return null
  return Math.max(...stamps)
})

const stale = computed(() => !lastSyncedMs.value || Date.now() - lastSyncedMs.value >= STALE_SYNC_DAYS * 86_400_000)

async function load() {
  loading.value = true
  try {
    items.value = await apiFetch<AddonRow[]>('/api/v1/admin/addons')
  } catch (err: unknown) {
    toast.add({ title: errorMessage(err, 'Failed to load addons'), color: 'error' })
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingItem.value = null
  form.value = emptyForm()
  formError.value = ''
  modalOpen.value = true
}

function openEdit(addon: AddonRow) {
  editingItem.value = addon
  form.value = {
    slug: addon.slug,
    tocName: addon.tocName ?? '',
    name: addon.name,
    category: addon.category,
    emoji: addon.emoji ?? '',
    description: addon.description ?? '',
    url: addon.url ?? '',
    sortOrder: addon.sortOrder,
    isVisible: addon.isVisible,
    isAvailable: addon.isAvailable,
  }
  formError.value = ''
  modalOpen.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      slug: form.value.slug.trim(),
      tocName: form.value.tocName.trim() || null,
      name: form.value.name.trim(),
      category: form.value.category,
      emoji: form.value.emoji.trim() || null,
      description: form.value.description.trim() || null,
      url: form.value.url.trim() || null,
      sortOrder: Number.isFinite(form.value.sortOrder) ? form.value.sortOrder : 0,
      isVisible: form.value.isVisible,
      isAvailable: form.value.isAvailable,
    }
    if (editingItem.value) {
      await apiFetch(`/api/v1/admin/addons/${editingItem.value.id}`, { method: 'PATCH', body: payload })
      toast.add({ title: 'Addon updated', color: 'success' })
    } else {
      await apiFetch('/api/v1/admin/addons', { method: 'POST', body: payload })
      toast.add({ title: 'Addon created', color: 'success' })
    }
    modalOpen.value = false
    await load()
  } catch (err: unknown) {
    formError.value = errorMessage(err, 'Save failed')
  } finally {
    saving.value = false
  }
}

async function toggleVisibility(addon: AddonRow) {
  try {
    await apiFetch(`/api/v1/admin/addons/${addon.id}`, { method: 'PATCH', body: { isVisible: !addon.isVisible } })
    addon.isVisible = !addon.isVisible
  } catch (err: unknown) {
    toast.add({ title: errorMessage(err, 'Toggle failed'), color: 'error' })
  }
}

const removal = useConfirm<AddonRow>({
  run: async (addon) => { await apiFetch(`/api/v1/admin/addons/${addon.id}`, { method: 'DELETE' }); await load() },
  done: 'Addon deleted',
  failed: 'Delete failed',
})

async function resync() {
  syncing.value = true
  try {
    const result = await apiFetch<{ inserted: number, updated: number, unavailable: number, total: number }>('/api/v1/admin/addons/resync', { method: 'POST' })
    toast.add({
      title: `Synced — ${result.inserted} new, ${result.updated} updated, ${result.unavailable} removed`,
      color: 'success',
    })
    await load()
  } catch (err: unknown) {
    toast.add({
      title: 'Resync failed',
      description: errorMessage(err, 'GitHub did not return MagguuUI.toc'),
      color: 'error',
    })
  } finally {
    syncing.value = false
  }
}

onMounted(load)
</script>
