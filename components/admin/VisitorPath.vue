<!-- One visit unfolded: technical facts, pages in order, clicks. -->
<template>
  <p v-if="loading" class="admin-loading">Loading…</p>
  <p v-else-if="!detail" class="text-mg-danger" role="alert">The path could not be loaded.</p>
  <div v-else class="space-y-3">
    <p class="text-mg-fg-muted">
      Screen {{ row.screen || '–' }} · language {{ row.language || '–' }} · time zone {{ row.timezone || '–' }} · <span class="break-all font-mono">{{ row.userAgent || 'no user agent' }}</span>
      <template v-if="row.referrerUrl"> · referrer <span class="break-all font-mono">{{ row.referrerUrl }}</span></template>
    </p>
    <table class="admin-table admin-table--compact max-w-3xl" :data-testid="`visitor-hits-${row.id}`">
      <caption class="sr-only">Page sequence</caption>
      <thead><tr><th scope="col">#</th><th scope="col">Page</th><th scope="col">Time</th><th scope="col" class="admin-table__num">Dwell</th><th scope="col" class="admin-table__num">Scroll depth</th></tr></thead>
      <tbody>
        <tr v-for="(h, i) in detail.hits" :key="i">
          <td>{{ i + 1 }}</td>
          <td class="font-mono">{{ h.path }}</td>
          <td>{{ clock(h.at) }}</td>
          <td class="admin-table__num">{{ h.dwellS === null ? '–' : visitDuration(h.dwellS) }}</td>
          <td class="admin-table__num">{{ h.scrollMax ? `${h.scrollMax}%` : '–' }}</td>
        </tr>
      </tbody>
    </table>
    <table v-if="detail.events.length" class="admin-table admin-table--compact max-w-3xl" :data-testid="`visitor-events-${row.id}`">
      <caption class="sr-only">Clicks</caption>
      <thead><tr><th scope="col">Click</th><th scope="col">Target</th><th scope="col">On page</th><th scope="col">Time</th></tr></thead>
      <tbody>
        <tr v-for="(e, i) in detail.events" :key="i"><td>{{ e.kind }}</td><td class="break-all font-mono">{{ e.target }}</td><td class="font-mono">{{ e.path }}</td><td>{{ clock(e.at) }}</td></tr>
      </tbody>
    </table>
    <p v-else class="text-mg-fg-muted">No clicks on marked buttons, downloads or external links.</p>
  </div>
</template>

<script setup lang="ts">
import type { VisitorDetail, VisitorListRow } from '~/utils/visitorView'

const props = defineProps<{ row: VisitorListRow }>()
const { apiFetch } = useApi()
const detail = ref<VisitorDetail | null>(null)
const loading = ref(true)
const clock = (ts: number) => new Date(ts * 1000).toLocaleTimeString('en-GB')

onMounted(async () => {
  try {
    detail.value = await apiFetch<VisitorDetail>(`/api/v1/admin/visitors/${props.row.id}`)
  } catch {
    detail.value = null
  } finally {
    loading.value = false
  }
})
</script>
