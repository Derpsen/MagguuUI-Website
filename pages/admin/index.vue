<template>
  <div class="admin-page" data-testid="admin-dashboard">
    <AdminPageHeader title="Dashboard">
      <template #meta>
        <span data-testid="admin-live-build" :title="buildInfo?.gitSha">Live: {{ buildLabel }}</span>
        <span data-testid="admin-dash-refresh-note">Auto refresh {{ nextRefresh }}s</span>
      </template>
      <template #actions>
        <UButton color="neutral" variant="ghost" icon="i-heroicons-arrow-path" :loading="refreshing" data-testid="admin-dash-refresh" @click="refreshAll">Refresh</UButton>
      </template>
    </AdminPageHeader>

    <p v-if="!overview" class="admin-loading" data-testid="admin-dash-loading">{{ failed ? 'The overview could not be loaded.' : 'Loading…' }}</p>

    <template v-else>
      <AdminPanel title="Needs attention" data-testid="dash-attention">
        <ul v-if="attention.length" class="admin-rows">
          <li v-for="item in attention" :key="item.id" :data-testid="`dash-attention-${item.id}`">
            <span>{{ item.text }}</span>
            <NuxtLink :to="item.to" class="admin-textlink">Open</NuxtLink>
          </li>
        </ul>
        <p v-else class="admin-note">Nothing open. No drafts, unpublished notes or stale strings.</p>
      </AdminPanel>

      <div class="admin-columns">
        <AdminPanel title="Content" data-testid="dash-content">
          <ul class="admin-rows">
            <li v-for="row in contentRows" :key="row.key" :data-testid="`dash-count-${row.key}`">
              <NuxtLink :to="row.to" class="admin-link">{{ row.label }}</NuxtLink>
              <span>{{ row.value }}</span>
            </li>
          </ul>
        </AdminPanel>

        <AdminPanel title="Publishing" data-testid="dash-publishing">
          <ul class="admin-rows">
            <li data-testid="dash-latest-version">
              <span>Latest changelog</span>
              <span>
                {{ overview.changelog.latestVersion ? `v${overview.changelog.latestVersion.replace(/^v/i, '')}` : 'none' }}
                <small v-if="overview.changelog.latestPublishedAt">{{ adminDateTime(overview.changelog.latestPublishedAt) }}</small>
              </span>
            </li>
            <li data-testid="dash-last-publish">
              <span>Last content publish</span>
              <span>{{ overview.lastChange.publishAt ? adminDateTime(overview.lastChange.publishAt) : 'none yet' }}</span>
            </li>
            <li data-testid="dash-last-change">
              <span>Last change</span>
              <span v-if="overview.lastChange.any">{{ adminDateTime(overview.lastChange.any.createdAt) }} <small>{{ overview.lastChange.any.actorName || 'system' }}</small></span>
              <span v-else>none yet</span>
            </li>
            <li v-for="row in overview.lastChange.byType" :key="row.entityType">
              <span class="pl-4">{{ entityTypeLabel(row.entityType) }}</span>
              <span>{{ adminDateTime(row.at) }} <small>{{ row.actorName || 'system' }}</small></span>
            </li>
          </ul>
        </AdminPanel>

        <AdminPanel title="Traffic, 7 days" data-testid="dash-traffic">
          <ul class="admin-rows">
            <li data-testid="dash-views"><span>Page views</span><span>{{ overview.traffic.views7d }} <small>{{ formatTrend(overview.traffic.views7d, overview.traffic.viewsPrev7d) }}</small></span></li>
            <li><span>Daily visitors, summed</span><span>{{ overview.traffic.visitors7d }}</span></li>
            <li data-testid="dash-copies"><span>String copies</span><span>{{ overview.traffic.copies7d }} <small>{{ formatTrend(overview.traffic.copies7d, overview.traffic.copiesPrev7d) }}</small></span></li>
          </ul>
          <h3 class="admin-subtitle">Most copied, 30 days</h3>
          <ul v-if="overview.traffic.topCopied.length" class="admin-rows">
            <li v-for="item in overview.traffic.topCopied" :key="`${item.type}-${item.name}`"><span>{{ item.name }}</span><span>{{ item.copies }}</span></li>
          </ul>
          <p v-else class="admin-note">No copies yet.</p>
        </AdminPanel>

        <AdminPanel title="Top referrers, 30 days" data-testid="dash-referrers">
          <h3 class="admin-subtitle">Consented visits (visitor log)</h3>
          <ul v-if="overview.visitors.referrers.length" class="admin-rows" data-testid="dash-referrers-consented">
            <li v-for="r in overview.visitors.referrers" :key="r.name"><span>{{ r.name }}</span><span>{{ r.sessions }} <small>sessions</small></span></li>
          </ul>
          <p v-else class="admin-note">No consented visits with a referrer yet.</p>
          <h3 class="admin-subtitle">Anonymous counter (all visitors, no cookies)</h3>
          <ul v-if="overview.visitors.anonymousReferrers.length" class="admin-rows" data-testid="dash-referrers-anonymous">
            <li v-for="r in overview.visitors.anonymousReferrers" :key="r.name"><span>{{ r.name }}</span><span>{{ r.views }} <small>views</small></span></li>
          </ul>
          <p v-else class="admin-note">No referrers counted yet.</p>
        </AdminPanel>

        <AdminPanel title="Top countries, 30 days" data-testid="dash-countries">
          <template #actions><NuxtLink to="/admin/system/visitors" class="admin-textlink">Visitor log</NuxtLink></template>
          <ul v-if="overview.visitors.countries.length" class="admin-rows">
            <li v-for="c in overview.visitors.countries" :key="c.code" :data-testid="`dash-country-${c.code}`">
              <span><span aria-hidden="true">{{ countryFlag(c.code) }}</span> {{ countryName(c.code) }}</span>
              <span>{{ c.sessions }} <small>consented visits</small></span>
            </li>
          </ul>
          <p v-else class="admin-note" data-testid="dash-countries-empty">
            No consented visits yet. The visitor log is {{ overview.visitors.enabled ? 'on' : 'off' }}; it only records visitors who agree in the cookie banner.
          </p>
        </AdminPanel>

        <AdminPanel title="Health" data-testid="dash-health">
          <ul class="admin-rows">
            <li data-testid="dash-db"><span>Database</span><span :class="overview.health.database === 'ok' ? '' : 'text-mg-danger'">{{ overview.health.database === 'ok' ? 'ok' : 'unavailable' }}</span></li>
            <li><span>Database size</span><span>{{ formatBytes(overview.health.dbSizeBytes) }}</span></li>
            <li><span>Uptime</span><span>{{ formatUptime(overview.health.uptimeSeconds) }}</span></li>
            <li><span>Audit log</span><span>{{ overview.health.auditRows }} entries</span></li>
            <li><span>Activity log</span><span>{{ overview.health.activityRows }} entries</span></li>
          </ul>
        </AdminPanel>
      </div>

      <AdminPanel title="Recent changes" data-testid="dash-recent">
        <template #actions><NuxtLink to="/admin/system/audit" class="admin-textlink">Audit log</NuxtLink></template>
        <ul v-if="overview.recent.length" class="admin-rows">
          <li v-for="entry in overview.recent" :key="entry.id">
            <span>{{ entry.entityName }} <small>{{ entityTypeLabel(entry.entityType) }} {{ entry.action }} by {{ entry.actorName || 'system' }}</small></span>
            <span>{{ adminDateTime(entry.createdAt) }}</span>
          </li>
        </ul>
        <p v-else class="admin-note">No audited changes yet.</p>
      </AdminPanel>
    </template>
  </div>
</template>

<script setup lang="ts">
import { formatBuildLabel, type BuildInfo } from '~/utils/buildInfo'
import type { Overview } from '~/server/utils/adminOverview'

definePageMeta({ layout: 'admin' })

const { apiFetch } = useApi()

const overview = ref<Overview | null>(null)
const failed = ref(false)
const refreshing = ref(false)

const REFRESH_INTERVAL = 60
const nextRefresh = ref(REFRESH_INTERVAL)
let refreshTimer: ReturnType<typeof setInterval>

const attention = computed(() => overview.value ? attentionItems(overview.value) : [])

const contentRows = computed(() => {
  const c = overview.value?.counts
  if (!c) return []
  return [
    { key: 'content', label: 'Site content', value: `${c.contentPages} pages · ${c.contentCells} fields`, to: '/admin/content' },
    { key: 'changelog', label: 'Changelog', value: `${c.changelogPublished} published / ${c.changelogTotal}`, to: '/admin/content/changelog' },
    { key: 'faq', label: 'FAQ', value: visibleOf(c.faqTotal, c.faqVisible), to: '/admin/content/faq' },
    { key: 'profiles', label: 'Profiles', value: visibleOf(c.profilesTotal, c.profilesVisible), to: '/admin/strings/profiles' },
    { key: 'wowup', label: 'WowUp strings', value: visibleOf(c.wowupTotal, c.wowupVisible), to: '/admin/strings/wowup' },
    { key: 'layouts', label: 'Layouts', value: visibleOf(c.layoutsTotal, c.layoutsVisible), to: '/admin/strings/layouts' },
  ]
})

async function loadOverview(fresh = false) {
  refreshing.value = true
  try {
    overview.value = await apiFetch<Overview>(`/api/v1/admin/overview${fresh ? '?fresh=1' : ''}`)
    failed.value = false
  } catch {
    failed.value = !overview.value
  } finally {
    refreshing.value = false
  }
}

const buildInfo = ref<BuildInfo | null>(null)
const buildLabel = computed(() => buildInfo.value ? formatBuildLabel(buildInfo.value) : '…')

async function loadBuildInfo() {
  try {
    buildInfo.value = await apiFetch<BuildInfo>('/api/v1/admin/system/build')
  } catch {
    buildInfo.value = null
  }
}

async function refreshAll() {
  nextRefresh.value = REFRESH_INTERVAL
  await loadOverview(true)
}

onMounted(async () => {
  await Promise.all([loadOverview(), loadBuildInfo()])
  refreshTimer = setInterval(() => {
    nextRefresh.value--
    if (nextRefresh.value <= 0) {
      nextRefresh.value = REFRESH_INTERVAL
      void loadOverview()
    }
  }, 1000)
})

onBeforeUnmount(() => clearInterval(refreshTimer))
</script>
