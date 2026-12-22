<template>
  <div class="admin-page">
    <AdminPageHeader title="Analytics" description="Anonymous, cookieless counters: page views and copy clicks. No IP or user agent is stored.">
      <template v-if="lastUpdatedText" #meta><span>{{ lastUpdatedText }}</span></template>
      <template #actions>
        <UButton icon="i-heroicons-arrow-path" variant="ghost" color="neutral" :loading="loading" @click="refresh">Refresh</UButton>
      </template>
    </AdminPageHeader>

    <AdminTabs v-model="activeTab" :tabs="tabs" label="Analytics sections" />

    <AdminTrafficRoutes v-if="activeTab === 'routes'" ref="routes" />
    <p v-else-if="loading && !stats" class="admin-loading">Loading…</p>
    <AdminEmptyState v-else-if="!stats" title="Could not load the statistics" />

    <template v-else>
      <AdminStats :items="figures" />

      <template v-if="activeTab === 'overview'">
        <div class="admin-columns">
          <AdminPanel title="Page views, 30 days"><AdminTimeChart :data="daily(stats.dailyPageViews)" /></AdminPanel>
          <AdminPanel title="Copies, 30 days"><AdminTimeChart :data="daily(stats.dailyCopies)" /></AdminPanel>
          <AdminPanel title="Top pages"><AdminShareTable mono :rows="(stats.topPages ?? []).map(p => ({ label: p.path, value: p.views }))" /></AdminPanel>
          <AdminPanel title="Top referrers"><AdminShareTable :rows="(stats.topReferrers ?? []).map(r => ({ label: r.referrer || 'Direct', value: r.visits }))" /></AdminPanel>
        </div>
      </template>

      <template v-else-if="activeTab === 'visitors'">
        <AdminPanel title="Page views by hour, 14 days"><AdminTimeChart type="bar" :data="hourly(stats.hourlyPageViews, 'views')" /></AdminPanel>
        <div class="admin-columns admin-columns--3">
          <AdminPanel title="Devices"><AdminShareTable :rows="(stats.deviceBreakdown ?? []).map(d => ({ label: d.device_type || 'Unknown', value: d.count }))" /></AdminPanel>
          <AdminPanel title="Browsers"><AdminShareTable :rows="(stats.browserBreakdown ?? []).map(b => ({ label: b.browser || 'Unknown', value: b.count }))" /></AdminPanel>
          <AdminPanel title="Operating systems"><AdminShareTable :rows="(stats.osBreakdown ?? []).map(o => ({ label: o.os || 'Unknown', value: o.count }))" /></AdminPanel>
        </div>
      </template>

      <template v-else-if="activeTab === 'copies'">
        <AdminPanel title="Copies by hour, 14 days"><AdminTimeChart type="bar" :data="hourly(stats.hourlyCopies, 'copies')" /></AdminPanel>
        <div class="admin-columns">
          <AdminPanel title="Top copied strings"><AdminShareTable :rows="(stats.topCopied ?? []).map(c => ({ label: `${c.name} (${c.string_type})`, value: c.copies }))" /></AdminPanel>
          <AdminPanel title="Copies by type"><AdminShareTable :rows="(stats.copiesByType ?? []).map(c => ({ label: c.string_type, value: c.copies }))" /></AdminPanel>
        </div>
      </template>

      <template v-else>
        <AdminPanel title="API calls, 30 days"><AdminTimeChart :data="daily(stats.dailyApi)" /></AdminPanel>
        <div class="admin-columns">
          <AdminPanel title="Top endpoints"><AdminShareTable mono :rows="(stats.topEndpoints ?? []).map(e => ({ label: `${e.method} ${e.endpoint}`, value: e.calls }))" /></AdminPanel>
          <AdminPanel title="Average profile string size">
            <ul v-if="stats.avgStringSizes?.length" class="admin-rows">
              <li v-for="item in stats.avgStringSizes" :key="item.addon"><span>{{ item.addon }}</span><span>{{ formatBytes(item.avg_size) }} <small>{{ item.count }} profiles</small></span></li>
            </ul>
            <p v-else class="admin-note">No data yet.</p>
          </AdminPanel>
        </div>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { AdminStat } from '~/utils/adminHelpers'

definePageMeta({ layout: 'admin' })

type TabId = 'overview' | 'visitors' | 'copies' | 'routes' | 'api'

interface DailyPoint { day: string; count: number }
interface HourlyPoint { hour: number; views?: number; copies?: number }

interface StatsData {
  totalPageViews?: number
  uniquePageVisitors?: number
  pageViewsLast7Days?: number
  uniquePageVisitorsLast7Days?: number
  pageViewTrend?: number
  totalCopies?: number
  copiesLast7Days?: number
  copiesLast30Days?: number
  copiedItems30Days?: number
  copyTrend?: number
  totalApiCalls?: number
  apiCallsLast7Days?: number
  apiTrend?: number
  outdatedProfiles?: number
  outdatedLayouts?: number
  dailyPageViews?: DailyPoint[]
  dailyCopies?: DailyPoint[]
  dailyApi?: DailyPoint[]
  hourlyPageViews?: HourlyPoint[]
  hourlyCopies?: HourlyPoint[]
  topReferrers?: Array<{ referrer: string; visits: number }>
  topPages?: Array<{ path: string; views: number; unique_visitors: number }>
  deviceBreakdown?: Array<{ device_type?: string | null; count: number }>
  browserBreakdown?: Array<{ browser?: string | null; count: number }>
  osBreakdown?: Array<{ os?: string | null; count: number }>
  topCopied?: Array<{ name: string; string_type: string; copies: number }>
  copiesByType?: Array<{ string_type: string; copies: number }>
  topEndpoints?: Array<{ method: string; endpoint: string; calls: number }>
  avgStringSizes?: Array<{ addon: string; avg_size: number; count: number }>
}

const toast = useToast()
const { apiFetch } = useApi()
const { text: lastUpdatedText, touch } = useLastUpdated()

const tabs: Array<{ id: TabId, label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'visitors', label: 'Visitors' },
  { id: 'copies', label: 'Copies' },
  { id: 'routes', label: 'Routes' },
  { id: 'api', label: 'API' },
]
const activeTab = useRouteTab<TabId>(tabs.map(t => t.id), 'overview')
const routes = useTemplateRef<{ load: () => Promise<void> }>('routes')

const loading = ref(true)
const stats = ref<StatsData | null>(null)

async function refresh() {
  loading.value = true
  void routes.value?.load()
  try {
    stats.value = await apiFetch<StatsData>('/api/v1/admin/stats')
    touch()
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Could not load the statistics'), color: 'error' })
  } finally {
    loading.value = false
  }
}
onMounted(refresh)

const daily = (points: DailyPoint[] = []) =>
  points.map(p => ({ label: new Date(p.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: p.count }))
const hourly = (points: HourlyPoint[] = [], key: 'views' | 'copies') =>
  Array.from({ length: 24 }, (_, hour) => ({ label: `${String(hour).padStart(2, '0')}:00`, value: Number(points.find(p => p.hour === hour)?.[key] || 0) }))

/** Key figures of the open tab. */
const figures = computed<AdminStat[]>(() => {
  const v = stats.value
  if (!v) return []
  if (activeTab.value === 'overview') {
    return [
      { label: 'Views, 90 days', value: v.totalPageViews || 0 },
      { label: 'Views, 7 days', value: v.pageViewsLast7Days || 0, trend: v.pageViewTrend },
      { label: 'Daily visitors, 30 days', value: v.uniquePageVisitors || 0 },
      { label: 'Daily visitors, 7 days', value: v.uniquePageVisitorsLast7Days || 0 },
    ]
  }
  if (activeTab.value === 'visitors') return [{ label: 'Daily visitors, 30 days', value: v.uniquePageVisitors || 0 }]
  if (activeTab.value === 'copies') {
    return [
      { label: 'Copies, 90 days', value: v.totalCopies || 0 },
      { label: 'Copies, 30 days', value: v.copiesLast30Days || 0 },
      { label: 'Copies, 7 days', value: v.copiesLast7Days || 0, trend: v.copyTrend },
      { label: 'Copied items, 30 days', value: v.copiedItems30Days || 0 },
    ]
  }
  return [
    { label: 'API calls', value: v.totalApiCalls || 0 },
    { label: 'API calls, 7 days', value: v.apiCallsLast7Days || 0, trend: v.apiTrend },
    { label: 'Outdated profiles', value: v.outdatedProfiles || 0, alert: Boolean(v.outdatedProfiles) },
    { label: 'Outdated layouts', value: v.outdatedLayouts || 0, alert: Boolean(v.outdatedLayouts) },
  ]
})
</script>
