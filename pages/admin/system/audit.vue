<template>
  <div class="admin-page">
    <AdminPageHeader title="Audit log" description="Who changed what, with a before/after diff. Content pages, changelog and FAQ entries can be undone while nothing has changed since.">
      <template v-if="!loading || items.length" #meta>
        <span>{{ total }} {{ total === 1 ? 'entry' : 'entries' }}</span>
        <span>Keeps the newest {{ MAX_ROWS }} for up to {{ MAX_DAYS }} days, secrets are redacted before writing</span>
      </template>
    </AdminPageHeader>

    <div>
      <div class="admin-toolbar" data-testid="audit-filters">
        <UInput v-model="search" placeholder="Search entity or text" icon="i-heroicons-magnifying-glass" class="admin-toolbar__search" aria-label="Search the audit log" data-testid="audit-search" />
        <USelect v-model="filterAction" :items="actionOptions" value-key="value" class="w-32" aria-label="Filter by action" />
        <USelect v-model="filterType" :items="typeOptions" value-key="value" class="w-40" aria-label="Filter by type" />
        <UInput v-model="actor" placeholder="Actor" class="w-28" aria-label="Filter by actor" />
        <UInput v-model="dateFrom" type="date" class="w-36" aria-label="From date" />
        <UInput v-model="dateTo" type="date" class="w-36" aria-label="To date" />
        <UButton v-if="hasFilters" variant="ghost" color="neutral" icon="i-heroicons-x-mark" @click="clearFilters">Clear</UButton>
      </div>

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <table v-else-if="items.length" class="admin-table" :class="loading ? 'opacity-60' : ''" data-testid="audit-list">
        <thead>
          <tr><th class="w-24">Action</th><th>Entry</th><th>Type</th><th>By</th><th>Time</th><th class="admin-table__actions">Actions</th></tr>
        </thead>
        <tbody>
          <template v-for="entry in items" :key="entry.id">
            <tr :data-testid="`audit-entry-${entry.id}`">
              <td :class="entry.action === 'deleted' ? 'text-mg-danger' : ''">{{ entry.action }}</td>
              <td class="admin-table__main admin-table__wide">
                {{ entry.entityName }} <span v-if="entry.entityId" class="text-mg-fg-muted">#{{ entry.entityId }}</span>
                <p v-if="entry.undoOf || entry.undoneBy" class="admin-table__sub">
                  <template v-if="entry.undoOf">undo of #{{ entry.undoOf }} </template><template v-if="entry.undoneBy">undone by #{{ entry.undoneBy }}</template>
                </p>
              </td>
              <td>{{ entityTypeLabel(entry.entityType) }}</td>
              <td>{{ entry.actorName || 'system' }}</td>
              <td class="whitespace-nowrap">{{ adminDateTime(entry.createdAt) }}</td>
              <td class="admin-table__actions">
                <UButton size="xs" variant="ghost" color="neutral" :aria-expanded="openId === entry.id" :data-testid="`audit-toggle-${entry.id}`" @click="toggle(entry.id)">{{ openId === entry.id ? 'Hide diff' : 'Show diff' }}</UButton>
                <UButton v-if="entry.undoable" size="xs" variant="soft" color="neutral" :data-testid="`audit-undo-${entry.id}`" @click="undo.ask(entry)">Undo</UButton>
              </td>
            </tr>
            <tr v-if="openId === entry.id" class="admin-table__detail">
              <td colspan="6" :data-testid="`audit-diff-${entry.id}`">
                <p v-if="!changesFor(entry).length" class="text-mg-fg-muted">No visible field changes.</p>
                <div v-for="change in changesFor(entry)" :key="change.field" class="admin-diff">
                  <p><strong>{{ change.field }}</strong> <span class="text-mg-fg-muted">{{ change.kind }}</span></p>
                  <pre class="admin-code"><span v-for="(line, i) in change.lines" :key="i" class="admin-diff__line" :data-diff="line.type">{{ linePrefix(line.type) }}{{ line.text }}</span></pre>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <AdminEmptyState v-else :title="hasFilters ? 'No matching entries' : 'No audited changes yet'" :description="hasFilters ? 'Try broader filters or clear the search.' : 'Content, changelog, FAQ, settings and strings changes will appear here.'" />

      <AdminPager v-model="page" :total="totalPages" />
    </div>

    <AdminConfirm v-model:open="undo.open" title="Restore the state before this change?" confirm-label="Restore" :busy="undo.busy" :testid="`audit-undo-confirm-${undo.target?.id}`" @confirm="undo.confirm">
      <strong>{{ undo.target?.entityName }}</strong> goes back to its earlier version. The undo is logged as a new entry.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
import { diffSnapshots } from '~/utils/auditDiff'

definePageMeta({ layout: 'admin' })

interface AuditEntry {
  id: number
  action: 'created' | 'updated' | 'deleted' | 'exported'
  entityType: string
  entityId: number | null
  entityName: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  actorName: string | null
  undoOf: number | null
  undoneBy: number | null
  createdAt: number
  undoable: boolean
}

const MAX_ROWS = 5000
const MAX_DAYS = 90
const { apiFetch } = useApi()

const items = ref<AuditEntry[]>([])
const loading = ref(true)
const total = ref(0)
const totalPages = ref(1)
const page = ref(1)
const openId = ref<number | null>(null)

const search = ref('')
const actor = ref('')
const filterType = ref('all')
const filterAction = ref('all')
const dateFrom = ref('')
const dateTo = ref('')

const typeOptions = entityTypeOptions(['content', 'changelog', 'faq', 'setting', 'profile', 'wowup', 'layout', 'status_notice', 'community_preset', 'visitor_export'])
const actionOptions = [
  { label: 'All actions', value: 'all' },
  { label: 'Created', value: 'created' },
  { label: 'Updated', value: 'updated' },
  { label: 'Deleted', value: 'deleted' },
  { label: 'Exported', value: 'exported' },
]

const hasFilters = computed(() => !!(search.value || actor.value || dateFrom.value || dateTo.value || filterType.value !== 'all' || filterAction.value !== 'all'))

function clearFilters() {
  search.value = ''
  actor.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  filterType.value = 'all'
  filterAction.value = 'all'
}

const linePrefix = (t: string) => (t === 'add' ? '+ ' : t === 'del' ? '- ' : '  ')

const toggle = (id: number) => { openId.value = openId.value === id ? null : id }
const changesFor = (e: AuditEntry) => diffSnapshots(e.before, e.after)

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams({ page: String(page.value), limit: '25' })
    if (search.value) params.set('search', search.value)
    if (actor.value) params.set('actor', actor.value)
    if (filterType.value !== 'all') params.set('type', filterType.value)
    if (filterAction.value !== 'all') params.set('action', filterAction.value)
    if (dateFrom.value) params.set('dateFrom', dateFrom.value)
    if (dateTo.value) params.set('dateTo', dateTo.value)
    const res = await apiFetch<{ items: AuditEntry[], total: number, totalPages: number }>(`/api/v1/admin/audit?${params}`)
    items.value = res.items
    total.value = res.total
    totalPages.value = res.totalPages
  } catch {
    items.value = []
  } finally {
    loading.value = false
  }
}

const undo = useConfirm<AuditEntry>({
  run: async (entry) => { await apiFetch(`/api/v1/admin/audit/${entry.id}/undo`, { method: 'POST' }); await load() },
  done: 'Restored',
  failed: 'Undo failed',
})

let timer: ReturnType<typeof setTimeout> | undefined
watch([search, actor, filterType, filterAction, dateFrom, dateTo], () => {
  page.value = 1
  clearTimeout(timer)
  timer = setTimeout(load, 250)
})
watch(page, load)
onBeforeUnmount(() => clearTimeout(timer))
onMounted(load)
</script>
