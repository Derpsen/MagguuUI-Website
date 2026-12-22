<!-- GitHub page: recorded sync jobs. The API pages them, search and filter work on the page shown. -->
<template>
  <AdminPanel title="Sync history">
    <div class="admin-toolbar">
      <AdminTabs v-model="filter" :tabs="tabs" label="Filter by result" />
      <UInput v-model="search" icon="i-heroicons-magnifying-glass" placeholder="Search trigger or details" class="admin-toolbar__search" />
    </div>

    <p v-if="loading && !syncs.length" class="admin-loading">Loading…</p>
    <table v-else-if="shown.length" class="admin-table">
      <thead>
        <tr><th>Trigger</th><th>Result</th><th>Details</th><th>Time</th></tr>
      </thead>
      <tbody>
        <tr v-for="sync in shown" :key="sync.id">
          <td class="admin-table__main whitespace-nowrap">{{ sync.trigger }}</td>
          <td><UBadge :color="BADGE[sync.status] ?? 'neutral'" variant="subtle" size="sm">{{ sync.status }}</UBadge></td>
          <td class="admin-table__wide break-words text-mg-fg-muted">{{ sync.details || '–' }}</td>
          <td class="whitespace-nowrap">{{ adminDateTime(sync.createdAt) }}</td>
        </tr>
      </tbody>
    </table>
    <AdminEmptyState v-else :title="search || filter !== 'all' ? 'No matching sync jobs' : 'No sync jobs yet'" />

    <AdminPager v-model="page" :total="totalPages" />
  </AdminPanel>
</template>

<script setup lang="ts">
export interface SyncEntry {
  id: number
  trigger: string
  status: string
  details: string | null
  createdAt: string | number
}

const props = defineProps<{ syncs: SyncEntry[], loading: boolean, totalPages: number }>()
const page = defineModel<number>('page', { required: true })

const BADGE: Record<string, 'success' | 'error' | 'warning'> = { success: 'success', error: 'error', partial: 'warning' }
type Filter = 'all' | 'success' | 'error' | 'info'
const kindOf = (sync: SyncEntry): Filter => sync.status === 'success' || sync.status === 'error' ? sync.status : 'info'

const filter = ref<Filter>('all')
const search = ref('')
const tabs = computed(() => ([['all', 'All'], ['success', 'Success'], ['error', 'Error'], ['info', 'Info']] as Array<[Filter, string]>).map(([id, label]) => ({
  id, label, count: id === 'all' ? props.syncs.length : props.syncs.filter(s => kindOf(s) === id).length,
})))
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  return props.syncs.filter(sync =>
    (filter.value === 'all' || kindOf(sync) === filter.value)
    && (!query || `${sync.trigger} ${sync.details ?? ''}`.toLowerCase().includes(query)))
})
</script>
