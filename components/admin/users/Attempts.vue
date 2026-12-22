<!-- Users page: the last 100 login attempts with search and filter. -->
<template>
  <div class="space-y-4">
    <AdminStats :items="stats" :loading="loading && !attempts.length" />

    <div>
      <div class="admin-toolbar">
        <UInput v-model="search" placeholder="Search by user or IP" icon="i-heroicons-magnifying-glass" class="admin-toolbar__search" />
        <USelect v-model="filter" :items="filterOptions" value-key="value" class="w-full sm:w-40" aria-label="Filter attempts" />
      </div>

      <p v-if="loading && !attempts.length" class="admin-loading">Loading…</p>
      <table v-else-if="shown.length" class="admin-table">
        <thead>
          <tr><th>User</th><th>Result</th><th>IP address</th><th>Browser</th><th>Flag</th><th>Time</th></tr>
        </thead>
        <tbody>
          <tr v-for="attempt in shown" :key="attempt.id">
            <td class="admin-table__main">{{ attempt.username }}</td>
            <td><UBadge :color="attempt.success ? 'success' : 'error'" variant="subtle" size="sm">{{ attempt.success ? 'Success' : 'Failed' }}</UBadge></td>
            <td class="font-mono">{{ attempt.ip_address || '–' }}</td>
            <td>{{ attempt.browser || 'Unknown' }}</td>
            <td :class="attempt.is_flagged ? 'text-mg-warn' : ''">{{ attempt.is_flagged ? FLAG_LABEL[attempt.flag_reason ?? ''] ?? 'Flagged' : '–' }}</td>
            <td class="whitespace-nowrap">{{ timeAgo(attempt.created_at) }}</td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else :title="search || filter !== 'all' ? 'No matching attempts' : 'No login attempts yet'" />

      <AdminPager v-model="page" :total="totalPages" />
    </div>
  </div>
</template>

<script setup lang="ts">
interface LoginAttempt {
  id: number
  username: string
  ip_address: string
  browser: string
  success: boolean
  is_flagged: boolean
  flag_reason: string | null
  created_at: string | number
}
interface AttemptTotals { totalAttempts: number, failedAttempts: number, flaggedAttempts: number, recentFailed: number }

const FLAG_LABEL: Record<string, string> = { brute_force: 'Brute force', new_ip: 'New IP', new_device: 'New device' }
const PAGE_SIZE = 25
const filterOptions = [
  { label: 'All attempts', value: 'all' },
  { label: 'Success', value: 'success' },
  { label: 'Failed', value: 'failed' },
]

const toast = useToast()
const attempts = ref<LoginAttempt[]>([])
const totals = ref<AttemptTotals | null>(null)
const loading = ref(true)
const search = ref('')
const filter = ref('all')
const page = ref(1)

const stats = computed(() => [
  { label: 'Attempts', value: totals.value?.totalAttempts ?? '–' },
  { label: 'Failed', value: totals.value?.failedAttempts ?? '–' },
  { label: 'Failed, 7 days', value: totals.value?.recentFailed ?? '–' },
  { label: 'Flagged', value: totals.value?.flaggedAttempts ?? '–', alert: Boolean(totals.value?.flaggedAttempts) },
])

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return attempts.value.filter(a =>
    (filter.value === 'all' || a.success === (filter.value === 'success'))
    && (!query || a.username.toLowerCase().includes(query) || (a.ip_address || '').toLowerCase().includes(query)))
})
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const shown = computed(() => filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
watch([filter, search], () => { page.value = 1 })

onMounted(async () => {
  try {
    // Not apiFetch: the totals are in `meta`, which it drops.
    const response = await $fetch<{ data?: LoginAttempt[], meta?: { stats?: AttemptTotals } }>('/api/v1/admin/sessions/login-attempts?limit=100', { credentials: 'include' })
    attempts.value = response.data ?? []
    totals.value = response.meta?.stats ?? null
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Could not load the login attempts'), color: 'error' })
  } finally {
    loading.value = false
  }
})
</script>
