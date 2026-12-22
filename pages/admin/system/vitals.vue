<template>
  <div class="admin-page">
    <AdminPageHeader title="Web Vitals" description="Anonymous real-user measurements, 75th percentile per page. No cookies, IPs or user agents are stored.">
      <template v-if="!loading" #meta><span>{{ total }} samples</span></template>
    </AdminPageHeader>

    <div>
      <div class="admin-toolbar">
        <USelect v-model="days" :items="dayOptions" value-key="value" class="w-40" aria-label="Time range" />
      </div>
      <p v-if="loading" class="admin-loading">Loading…</p>
      <AdminEmptyState v-else-if="!pages.length" title="No samples yet" data-testid="vitals-empty" />
      <div v-else class="overflow-x-auto" tabindex="0" role="region" aria-label="Web Vitals">
        <table class="admin-table admin-table--scroll" data-testid="vitals-table">
          <caption class="sr-only">Web Vitals p75 per page</caption>
          <thead>
            <tr><th scope="col">Page</th><th v-for="m in metrics" :key="m" scope="col">{{ m }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in pages" :key="row.path">
              <th scope="row" class="font-mono">{{ row.path }}</th>
              <td v-for="m in metrics" :key="m" class="whitespace-nowrap tabular-nums">
                <template v-if="row.cells[m]">
                  {{ formatValue(m, row.cells[m]!.p75) }}
                  <span :class="row.cells[m]!.rating === 'poor' ? 'text-mg-danger' : row.cells[m]!.rating === 'good' ? 'text-mg-fg-muted' : 'text-mg-warn'">{{ row.cells[m]!.rating }}</span>
                  <span class="text-mg-fg-muted"> n={{ row.cells[m]!.samples }}</span>
                </template>
                <template v-else>–</template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })

interface VitalRow { path: string, metric: string, p75: number, samples: number, rating: string }

const { apiFetch } = useApi()
const metrics = ['LCP', 'INP', 'CLS', 'TTFB'] as const
const dayOptions = [
  { label: 'Last 7 days', value: 7 },
  { label: 'Last 28 days', value: 28 },
  { label: 'Last 90 days', value: 90 },
]
const days = ref(28)
const loading = ref(true)
const rows = ref<VitalRow[]>([])
const total = ref(0)

const pages = computed(() => {
  const byPath = new Map<string, Record<string, VitalRow>>()
  for (const r of rows.value) {
    if (!byPath.has(r.path)) byPath.set(r.path, {})
    byPath.get(r.path)![r.metric] = r
  }
  return [...byPath.entries()].map(([path, cells]) => ({ path, cells }))
})

function formatValue(metric: string, value: number) {
  return metric === 'CLS' ? (value / 1000).toFixed(3) : `${value} ms`
}

async function load() {
  loading.value = true
  try {
    const res = await apiFetch<{ total: number, rows: VitalRow[] }>(`/api/v1/admin/vitals?days=${days.value}`)
    rows.value = res.rows
    total.value = res.total
  } catch {
    rows.value = []
  } finally {
    loading.value = false
  }
}

watch(days, load)
onMounted(load)
</script>
