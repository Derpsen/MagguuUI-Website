<template>
  <div class="admin-page">
    <AdminPageHeader title="Activity" description="What changed in the admin, newest first. The audit log has the before/after diff and undo." />

    <AdminStats :items="stats" :loading="loading && !items.length" />

    <div>
      <div class="admin-toolbar">
        <UInput v-model="searchQuery" placeholder="Search..." icon="i-heroicons-magnifying-glass" class="admin-toolbar__search" />
        <USelect v-model="filterAction" :items="actionOptions" value-key="value" class="w-32" aria-label="Filter by action" />
        <USelect v-model="filterType" :items="typeOptions" value-key="value" class="w-40" aria-label="Filter by type" />
        <UInput v-model="dateFrom" type="date" class="w-36" aria-label="From date" />
        <UInput v-model="dateTo" type="date" class="w-36" aria-label="To date" />
        <UButton :icon="sortOrder === 'desc' ? 'i-heroicons-bars-arrow-down' : 'i-heroicons-bars-arrow-up'" variant="ghost" color="neutral" @click="toggleSort">
          {{ sortOrder === 'desc' ? 'Newest' : 'Oldest' }}
        </UButton>
        <UButton v-if="hasActiveFilters" variant="ghost" color="neutral" icon="i-heroicons-x-mark" @click="clearFilters">Clear</UButton>
      </div>

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <table v-else-if="groupedEntries.length" class="admin-table" :class="loading ? 'opacity-60' : ''">
        <thead>
          <tr><th class="w-20">Time</th><th class="w-24">Action</th><th>Entry</th><th>Type</th><th class="admin-table__actions">Details</th></tr>
        </thead>
        <tbody v-for="group in groupedEntries" :key="group.dateKey">
          <tr class="admin-table__group"><th colspan="5" scope="rowgroup">{{ group.label }}</th></tr>
          <template v-for="item in group.items" :key="item.id">
            <tr>
              <td class="tabular-nums text-mg-fg-muted">{{ formatTime(item.createdAt) }}</td>
              <td :class="item.action === 'deleted' ? 'text-mg-danger' : ''">{{ item.action }}</td>
              <td class="admin-table__main admin-table__wide">{{ item.entityName }} <span v-if="item.entityId" class="text-mg-fg-muted">#{{ item.entityId }}</span></td>
              <td>{{ entityTypeLabel(item.entityType) }}</td>
              <td class="admin-table__actions">
                <UButton v-if="item.details" size="xs" variant="ghost" color="neutral" :aria-expanded="expandedId === item.id" :aria-label="`Details of ${item.entityName}`" @click="toggleDetail(item.id)">{{ expandedId === item.id ? 'Hide' : 'Show' }}</UButton>
              </td>
            </tr>
            <tr v-if="item.details && expandedId === item.id" class="admin-table__detail">
              <td colspan="5">
                <dl v-if="parsedDetails(item.details)" class="admin-facts">
                  <div v-for="(val, key) in parsedDetails(item.details)" :key="String(key)"><dt>{{ humanizeKey(String(key)) }}</dt><dd>{{ formatValue(val) }}</dd></div>
                </dl>
                <pre v-else class="admin-code">{{ formatDetailsRaw(item.details) }}</pre>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <AdminEmptyState v-else :title="hasActiveFilters ? 'No matching entries' : 'No activity yet'" :description="hasActiveFilters ? 'Try broader filters or clear the search.' : 'Administrative changes will appear here.'" />

      <AdminPager v-model="page" :total="totalPages" />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "admin" })

const { apiFetch } = useApi()
const route = useRoute()
const router = useRouter()

interface Activity {
  id: number
  action: string
  entityType: string
  entityId: number | null
  entityName: string
  details: string | null
  userId: number | null
  createdAt: string
}

interface DayGroup {
  label: string
  dateKey: string
  items: Activity[]
}

const items = ref<Activity[]>([])
const loading = ref(true)
const total = ref(0)
const totalPages = ref(1)
const expandedId = ref<number | null>(null)
const quickStats = ref<{ created: number; updated: number; deleted: number } | null>(null)

const stats = computed(() => [
  { label: hasActiveFilters.value ? "Matching entries" : "Entries", value: total.value },
  { label: "Created, 7 days", value: quickStats.value?.created ?? "–" },
  { label: "Updated, 7 days", value: quickStats.value?.updated ?? "–" },
  { label: "Deleted, 7 days", value: quickStats.value?.deleted ?? "–" },
])

const page = ref(Number(route.query.page) || 1)
const filterAction = ref((route.query.action as string) || "all")
const filterType = ref((route.query.type as string) || "all")
const sortOrder = ref<"asc" | "desc">((route.query.sort as "asc" | "desc") || "desc")
const dateFrom = ref((route.query.dateFrom as string) || "")
const dateTo = ref((route.query.dateTo as string) || "")
const searchQuery = ref((route.query.search as string) || "")

const hasActiveFilters = computed(() => !!((filterAction.value && filterAction.value !== "all") || (filterType.value && filterType.value !== "all") || dateFrom.value || dateTo.value || searchQuery.value))

const actionOptions = [
  { label: "All actions", value: "all" },
  { label: "Created", value: "created" },
  { label: "Updated", value: "updated" },
  { label: "Deleted", value: "deleted" },
]

const typeOptions = entityTypeOptions(["profile", "wowup", "layout", "changelog", "content", "addon", "faq", "user", "field", "setting"])

// Group items by day with relative labels
const groupedEntries = computed<DayGroup[]>(() => {
  if (!items.value.length) return []

  const now = new Date()
  const todayKey = toDateKey(now)
  const yesterdayKey = toDateKey(new Date(now.getTime() - 86400000))

  const groups = new Map<string, Activity[]>()

  for (const item of items.value) {
    const date = typeof item.createdAt === "number" ? new Date((item.createdAt as unknown as number) * 1000) : new Date(item.createdAt)
    const key = toDateKey(date)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }

  const result: DayGroup[] = []
  for (const [key, groupItems] of groups) {
    let label: string
    if (key === todayKey) label = "Today"
    else if (key === yesterdayKey) label = "Yesterday"
    else {
      const [y, m, d] = key.split("-")
      const date = new Date(Number(y), Number(m) - 1, Number(d))
      label = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    }
    result.push({ label, dateKey: key, items: groupItems })
  }

  return result
})

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function clearFilters() {
  filterAction.value = "all"
  filterType.value = "all"
  dateFrom.value = ""
  dateTo.value = ""
  searchQuery.value = ""
}

function toggleSort() {
  sortOrder.value = sortOrder.value === "desc" ? "asc" : "desc"
}

function toggleDetail(id: number) {
  expandedId.value = expandedId.value === id ? null : id
}

// Parse details JSON into key-value object, return null if not a flat object
function parsedDetails(details: string | null): Record<string, unknown> | null {
  if (!details) return null
  try {
    const parsed = JSON.parse(details)
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>
    return null
  } catch {
    return null
  }
}

function formatDetailsRaw(details: string | null): string {
  if (!details) return ""
  try {
    return JSON.stringify(JSON.parse(details), null, 2)
  } catch {
    return details
  }
}

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "-"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function syncQueryParams() {
  const query: Record<string, string> = {}
  if (filterAction.value && filterAction.value !== "all") query.action = filterAction.value
  if (filterType.value && filterType.value !== "all") query.type = filterType.value
  if (page.value > 1) query.page = String(page.value)
  if (sortOrder.value !== "desc") query.sort = sortOrder.value
  if (dateFrom.value) query.dateFrom = dateFrom.value
  if (dateTo.value) query.dateTo = dateTo.value
  if (searchQuery.value) query.search = searchQuery.value
  router.replace({ query })
}

// Following the plain sidebar link while filters are set shows the unfiltered log again.
const path = route.path
watch(() => route.query, (query) => {
  if (route.path === path && !Object.keys(query).length && (hasActiveFilters.value || page.value > 1)) { clearFilters(); page.value = 1 }
})

let searchTimeout: ReturnType<typeof setTimeout>

watch(searchQuery, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    page.value = 1
    syncQueryParams()
    load()
  }, 300)
})

watch([filterAction, filterType, sortOrder, dateFrom, dateTo], () => {
  page.value = 1
  syncQueryParams()
  load()
})

watch(page, () => {
  syncQueryParams()
  window.scrollTo({ top: 0, behavior: "smooth" })
  load()
})

async function load() {
  loading.value = true

  try {
    const params = new URLSearchParams({ page: String(page.value), limit: "25", sort: sortOrder.value })
    if (filterAction.value && filterAction.value !== "all") params.set("action", filterAction.value)
    if (filterType.value && filterType.value !== "all") params.set("type", filterType.value)
    if (dateFrom.value) params.set("dateFrom", dateFrom.value)
    if (dateTo.value) params.set("dateTo", dateTo.value)
    if (searchQuery.value) params.set("search", searchQuery.value)

    interface ActivityResponse { items?: Activity[], total?: number, totalPages?: number }
    const response = await apiFetch<ActivityResponse>(`/api/v1/admin/activity?${params}`)
    items.value = response?.items || []
    total.value = response?.total || 0
    totalPages.value = response?.totalPages || 1
  } catch {
    items.value = []
  } finally {
    loading.value = false
  }
}

async function loadQuickStats() {
  try {
    const response = await apiFetch<{ created: number, updated: number, deleted: number }>("/api/v1/admin/activity/stats")
    if (response) quickStats.value = response
  } catch {
    quickStats.value = null
  }
}

function formatTime(value: string | number) {
  if (!value) return "-"
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value)
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
}

onMounted(() => {
  load()
  loadQuickStats()
})
</script>
