<template>
  <div class="admin-page" data-testid="visitors-page">
    <AdminPageHeader title="Visitors" description="Visits of people who agreed to statistics in the cookie banner. Full IP address and user agent, so this page and its CSV export are for the admin role only.">
      <template #meta>
        <span>Visitor log <strong data-testid="visitors-flag">{{ data ? (data.enabled ? 'on' : 'off') : '…' }}</strong></span>
        <span>{{ data ? data.storedSessions : '…' }} stored sessions, kept 13 months</span>
      </template>
      <template #actions>
        <UButton icon="i-heroicons-arrow-path" variant="ghost" color="neutral" :loading="loading" @click="load">Refresh</UButton>
        <UButton icon="i-heroicons-arrow-down-tray" variant="soft" :to="exportUrl" external download data-testid="visitors-export" :title="`The filtered view, at most ${exportCap.toLocaleString('en-GB')} sessions. Every export is written to the audit log (counts only).`">Export CSV</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <form class="admin-toolbar admin-toolbar--fields" data-testid="visitors-filters" @submit.prevent="apply">
        <AdminField label="Period">
          <select v-model.number="form.days" class="admin-select" data-testid="vf-days">
            <option v-for="p in periods" :key="p.value" :value="p.value">{{ p.label }}</option>
          </select>
        </AdminField>
        <AdminField label="Country">
          <select v-model="form.country" class="admin-select" data-testid="vf-country">
            <option value="">All countries</option>
            <option v-for="c in data?.options.countries || []" :key="c.code" :value="c.code">{{ countryFlag(c.code) }} {{ countryName(c.code) }} ({{ c.sessions }})</option>
          </select>
        </AdminField>
        <AdminField label="Page visited">
          <select v-model="form.page" class="admin-select" data-testid="vf-page">
            <option value="">All pages</option>
            <option v-for="p in data?.options.pages || []" :key="p" :value="p">{{ p }}</option>
          </select>
        </AdminField>
        <AdminField label="Visitors">
          <select v-model="form.visitor" class="admin-select" data-testid="vf-visitor">
            <option value="">New and returning</option>
            <option value="new">New only</option>
            <option value="returning">Returning only</option>
          </select>
        </AdminField>
        <AdminField label="Referrer contains"><input v-model="form.referrer" type="text" maxlength="100" autocomplete="off" class="admin-select" data-testid="vf-referrer"></AdminField>
        <AdminField label="UTM value"><input v-model="form.utm" type="text" maxlength="100" autocomplete="off" class="admin-select" data-testid="vf-utm"></AdminField>
        <UButton type="submit" variant="soft" data-testid="vf-apply">Apply</UButton>
        <UButton variant="ghost" color="neutral" data-testid="vf-reset" @click="reset">Reset</UButton>
        <span class="admin-toolbar__note" data-testid="visitors-count">{{ data ? `${data.total} matching` : '' }}</span>
      </form>

      <p v-if="error" class="admin-note admin-note--warn" role="alert">{{ error }}</p>
      <p v-else-if="!data" class="admin-loading">Loading…</p>

      <div v-else-if="!data.rows.length" class="admin-empty" data-testid="visitors-empty">
        <template v-if="data.storedSessions === 0">
          <p class="admin-empty__title">No consented visits yet</p>
          <p class="admin-empty__text">
            Visitors appear here only after they agree to statistics in the cookie banner; refusals, Global Privacy Control and Do Not Track are never recorded.
            The visitor log is <strong>{{ data.enabled ? 'on' : 'off' }}</strong>.
            <template v-if="!data.enabled">While it is off, no banner is shown and nothing is recorded. It is on by default and was switched off with the container setting <code>NUXT_VISITOR_LOG</code>; remove that setting (or set it to <code>true</code>) to switch it on again (see AGENTS.md).</template>
            <template v-else>The banner is live; the first agreeing visitor will show up here.</template>
          </p>
        </template>
        <p v-else class="admin-empty__text">No sessions match these filters. {{ data.storedSessions }} sessions are stored in total.</p>
      </div>

      <template v-else>
        <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Visitor sessions">
          <table class="admin-table admin-table--scroll" data-testid="visitors-table">
            <caption class="sr-only">Consented visitor sessions, newest first</caption>
            <thead>
              <tr>
                <th scope="col">Start</th>
                <th scope="col">Country</th>
                <th scope="col">IP</th>
                <th scope="col">Browser, OS, device</th>
                <th scope="col">Referrer</th>
                <th scope="col">UTM</th>
                <th scope="col">Entry → exit</th>
                <th scope="col" class="admin-table__num">Pages</th>
                <th scope="col" class="admin-table__num">Duration</th>
                <th scope="col" class="admin-table__actions"><span class="sr-only">Path</span></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="row in data.rows" :key="row.id">
                <tr :data-testid="`visitor-row-${row.id}`">
                  <td class="whitespace-nowrap">{{ adminDateTime(row.startedAt) }}<p class="admin-table__sub">{{ row.returning ? 'returning' : 'new' }}</p></td>
                  <td><span aria-hidden="true">{{ countryFlag(row.country) }}</span> {{ countryName(row.country) }}<p v-if="row.city" class="admin-table__sub">{{ row.city }}</p></td>
                  <td class="font-mono">{{ row.ip || '–' }}</td>
                  <td>{{ row.browser }}, {{ row.os }}, {{ row.device }}</td>
                  <td class="break-words">{{ row.referrerHost || 'direct' }}</td>
                  <td class="break-words">{{ row.utm || '–' }}</td>
                  <td class="font-mono">{{ row.landingPath }} → {{ row.exitPath || row.landingPath }}</td>
                  <td class="admin-table__num">{{ row.pages }}</td>
                  <td class="admin-table__num">{{ visitDuration(row.durationS) }}</td>
                  <td class="admin-table__actions">
                    <UButton size="xs" variant="ghost" color="neutral" :aria-expanded="open === row.id" :aria-controls="`visitor-path-${row.id}`" :data-testid="`visitor-toggle-${row.id}`" @click="open = open === row.id ? null : row.id">{{ open === row.id ? 'Hide path' : 'Show path' }}</UButton>
                  </td>
                </tr>
                <tr v-if="open === row.id" :id="`visitor-path-${row.id}`" class="admin-table__detail" :data-testid="`visitor-path-${row.id}`">
                  <td colspan="10"><AdminVisitorPath :row="row" /></td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <AdminPager :model-value="data.page" :total="data.pages" @update:model-value="go" />
        <p v-if="data.total > data.pageSize * data.pages || data.page >= pageCap" class="admin-note">Only the newest {{ (pageCap * data.pageSize).toLocaleString('en-GB') }} sessions can be paged through. Narrow the filters or use the CSV export.</p>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { VisitorListRow } from '~/utils/visitorView'
import { VISITOR_EXPORT_MAX_ROWS, VISITOR_MAX_OFFSET } from '~/utils/visitorView'

definePageMeta({ layout: 'admin' })

interface VisitorsResponse {
  rows: VisitorListRow[]
  total: number
  page: number
  pageSize: number
  pages: number
  enabled: boolean
  storedSessions: number
  options: { countries: Array<{ code: string, sessions: number }>, pages: string[] }
}

const { apiFetch } = useApi()
const route = useRoute()

const periods = [
  { label: 'Last 24 hours', value: 1 },
  { label: 'Last 7 days', value: 7 },
  { label: 'Last 30 days', value: 30 },
  { label: 'Last 90 days', value: 90 },
  { label: 'Last 13 months', value: 395 },
  { label: 'Everything stored', value: 0 },
]
const exportCap = VISITOR_EXPORT_MAX_ROWS

const q = (k: string) => (typeof route.query[k] === 'string' ? route.query[k] as string : '')
const form = reactive({
  days: q('days') === '' ? 30 : Number(q('days')),
  country: q('country'),
  page: q('visited'),
  referrer: q('referrer'),
  utm: q('utm'),
  visitor: q('visitor'),
})
const pageNo = ref(Math.max(1, Number(q('p')) || 1))
const data = ref<VisitorsResponse | null>(null)
const loading = ref(false)
const error = ref('')
const open = ref<string | null>(null)

const pageCap = computed(() => data.value ? Math.floor(VISITOR_MAX_OFFSET / data.value.pageSize) + 1 : 1)

function listQuery() {
  const p = new URLSearchParams()
  p.set('days', String(form.days))
  if (form.country) p.set('country', form.country)
  if (form.page) p.set('path', form.page)
  if (form.referrer.trim()) p.set('referrer', form.referrer.trim())
  if (form.utm.trim()) p.set('utm', form.utm.trim())
  if (form.visitor) p.set('visitor', form.visitor)
  return p
}

const exportUrl = computed(() => `/api/v1/admin/visitors/export?${listQuery().toString()}`)

async function load() {
  loading.value = true
  error.value = ''
  open.value = null
  try {
    const p = listQuery()
    p.set('page', String(pageNo.value))
    data.value = await apiFetch<VisitorsResponse>(`/api/v1/admin/visitors?${p.toString()}`)
    pageNo.value = data.value.page
    const keep: Record<string, string> = { days: String(form.days) }
    if (form.country) keep.country = form.country
    if (form.page) keep.visited = form.page
    if (form.referrer.trim()) keep.referrer = form.referrer.trim()
    if (form.utm.trim()) keep.utm = form.utm.trim()
    if (form.visitor) keep.visitor = form.visitor
    if (pageNo.value > 1) keep.p = String(pageNo.value)
    // Shareable URL without a router navigation: the filter form is the source of truth, not the query.
    window.history.replaceState(window.history.state, '', `${route.path}?${new URLSearchParams(keep).toString()}`)
  } catch {
    error.value = 'The visitor list could not be loaded.'
  } finally {
    loading.value = false
  }
}

function apply() { pageNo.value = 1; load() }
function reset() {
  Object.assign(form, { days: 30, country: '', page: '', referrer: '', utm: '', visitor: '' })
  apply()
}
function go(n: number) { pageNo.value = n; load() }

onMounted(load)
</script>
