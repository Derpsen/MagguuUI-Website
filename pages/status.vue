<!--
  Website status: the answer first (is it running?), then notices, components, availability and past notices.
-->

<template>
  <article class="mg-page mg-container" data-testid="status-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">Website status</h1>
      <p class="mg-lead">A coarse view of this website, measured by the site itself. It does not cover any other service.</p>
    </header>

    <div v-if="status" class="mg-page__body">
      <div class="mg-card status-now" :data-state="status.status">
        <p class="status-now__text" role="status" data-testid="status-overall">
          <span class="status-dot" :data-state="status.status" aria-hidden="true" />
          <span>{{ overallText }}</span>
        </p>
        <p class="mg-small mg-muted" data-testid="status-checked">
          Last checked <time :datetime="status.checkedAt">{{ formatStatusTime(status.checkedAt) }}</time>
        </p>
      </div>

      <section v-if="status.notices.length" class="status-section" aria-labelledby="status-notices" data-testid="status-notices">
        <h2 id="status-notices" class="doc-section__title">Notices</h2>
        <ul class="status-list">
          <li v-for="n in status.notices" :id="`notice-${n.id}`" :key="n.id" class="status-notice" :data-testid="`status-notice-${n.id}`" :data-status="n.status">
            <p class="status-notice__title">{{ n.title }}</p>
            <p class="mg-small mg-muted">{{ noticeMeta(n) }}</p>
            <p class="mg-small mg-muted">{{ noticeWindow(n) }}</p>
            <SafeHtml v-if="n.bodyHtml" :html="n.bodyHtml" class="mg-prose status-notice-html" />
            <ol v-if="n.updates.length" class="status-timeline" :data-testid="`status-notice-${n.id}-timeline`">
              <li v-for="(u, i) in [...n.updates].reverse()" :key="i">
                <p class="mg-small mg-muted"><time :datetime="u.at">{{ formatStatusTime(u.at) }}</time> · {{ NOTICE_STATUS_LABEL[u.status] }}</p>
                <SafeHtml v-if="u.bodyHtml" :html="u.bodyHtml" class="mg-prose status-notice-html" />
              </li>
            </ol>
          </li>
        </ul>
      </section>

      <div class="status-columns">
        <section aria-labelledby="status-components" data-testid="status-components">
          <h2 id="status-components" class="doc-section__title">Components</h2>
          <ul class="status-list">
            <li v-for="c in status.components" :key="c.id" class="status-row" :data-testid="`status-component-${c.id}`">
              <span>
                <span class="status-row__name">{{ c.name }}</span>
                <span v-if="c.note" class="block mg-small mg-muted">{{ c.note }}</span>
              </span>
              <span class="status-state" :data-state="c.state">
                <span class="status-dot" :data-state="c.state" aria-hidden="true" />
                {{ STATUS_LABEL[c.state] }}
              </span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="status-uptime" data-testid="status-uptime">
          <h2 id="status-uptime" class="doc-section__title">Availability</h2>
          <ul v-if="status.uptime.ready" class="status-list">
            <li v-for="w in status.uptime.windows" :key="w.days" class="status-row" :data-testid="`status-uptime-${w.days}`">
              <span>{{ windowLabel(w.days) }}</span>
              <span class="status-row__name tabular-nums">{{ formatPercent(w.percent) }}</span>
            </li>
          </ul>
          <p v-else class="status-empty" data-testid="status-collecting">
            Collecting data. Availability figures appear once the site has been checked for 24 hours.
          </p>
          <p class="mt-3 mg-small mg-muted">{{ status.uptime.note }}</p>
        </section>
      </div>

      <section class="status-section" aria-labelledby="status-history" data-testid="status-history">
        <h2 id="status-history" class="doc-section__title">History</h2>
        <ul v-if="status.history.length" class="status-list">
          <li v-for="n in status.history" :id="`notice-${n.id}`" :key="n.id" :data-testid="`status-history-${n.id}`">
            <details class="doc-fold">
              <summary>
                <span>
                  <span class="status-row__name">{{ n.title }}</span>
                  <span class="block mg-small mg-muted">{{ historyMeta(n) }}</span>
                </span>
              </summary>
              <div class="pb-6">
                <SafeHtml v-if="n.bodyHtml" :html="n.bodyHtml" class="mg-prose status-notice-html" />
                <ol v-if="n.updates.length" class="status-timeline" :data-testid="`status-history-${n.id}-timeline`">
                  <li v-for="(u, i) in [...n.updates].reverse()" :key="i">
                    <p class="mg-small mg-muted"><time :datetime="u.at">{{ formatStatusTime(u.at) }}</time> · {{ NOTICE_STATUS_LABEL[u.status] }}</p>
                    <SafeHtml v-if="u.bodyHtml" :html="u.bodyHtml" class="mg-prose status-notice-html" />
                  </li>
                </ol>
              </div>
            </details>
          </li>
        </ul>
        <p v-else class="status-empty" data-testid="status-history-empty">No resolved notices in the last 90 days.</p>
      </section>
    </div>

    <p v-else class="mg-page__body mg-muted" data-testid="status-unavailable">
      The status could not be loaded. Please try again in a moment.
    </p>
  </article>
</template>

<script setup lang="ts">
import {
  NOTICE_COMPONENT_LABEL, NOTICE_KIND_LABEL, NOTICE_STATUS_LABEL, STATUS_LABEL, formatPercent, formatStatusTime,
  type PublicStatus, type StatusNotice,
} from '~/utils/publicStatus'
import '~/assets/css/doc.css'

usePublicPageSeo({
  title: 'Website status',
  description: 'Current state of the MagguuUI website: website, database and data freshness, with availability measured by the site itself.',
  path: '/status',
  // A status snapshot ("Down" at 03:12) has no lasting search value: reachable and linked, not indexed, not in the sitemap.
  robots: 'noindex, follow',
})

const { data: raw, refresh } = await useFetch<{ data: PublicStatus }>('/api/v1/status', { key: 'public-status' })
const status = computed(() => raw.value?.data ?? null)

const overallText = computed(() => {
  switch (status.value?.status) {
    case 'degraded': return 'Some systems are degraded'
    case 'down': return 'The website is down'
    default: return 'All systems operational'
  }
})

const noticeMeta = (n: StatusNotice) =>
  [NOTICE_KIND_LABEL[n.kind], NOTICE_STATUS_LABEL[n.status], n.component ? NOTICE_COMPONENT_LABEL[n.component] : null].filter(Boolean).join(' · ')
const noticeWindow = (n: StatusNotice) => {
  const from = formatStatusTime(n.startsAt)
  if (n.status === 'scheduled') return n.endsAt ? `Planned ${from} to ${formatStatusTime(n.endsAt)}` : `Planned from ${from}`
  return n.endsAt ? `Started ${from}, expected until ${formatStatusTime(n.endsAt)}` : `Started ${from}`
}
const historyMeta = (n: StatusNotice) =>
  [NOTICE_KIND_LABEL[n.kind], n.component ? NOTICE_COMPONENT_LABEL[n.component] : null, n.resolvedAt ? `resolved ${formatStatusTime(n.resolvedAt)}` : null].filter(Boolean).join(' · ')

const windowLabel = (days: number) => days === 1 ? 'Last 24 hours' : `Last ${days} days`

// Light refresh: once a minute while the tab is visible (the API itself is cached for 45 s).
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => { if (document.visibilityState === 'visible') refresh() }, 60_000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
/* Overpass kerns the space after a middle dot away ("Incident ·Website"). */
.status-section .mg-muted { font-kerning: none; }
.status-now { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.25rem 2rem; padding: 1.25rem 1.5rem; }
.status-now__text { display: flex; align-items: center; gap: 0.875rem; font-size: clamp(1.25rem, 1.1rem + 0.8vw, 1.625rem); font-weight: 700; line-height: 1.3; color: var(--mg-fg); }
/* State is always spelled out next to the dot, the colour only helps. */
.status-dot { flex: none; width: 0.75rem; height: 0.75rem; border-radius: 50%; background: var(--mg-accent-text); }
.status-now .status-dot { width: 1rem; height: 1rem; }
.status-dot[data-state="degraded"] { background: var(--mg-warn); }
.status-dot[data-state="down"] { background: var(--mg-danger); }
.status-state { display: inline-flex; align-items: center; gap: 0.625rem; font-weight: 600; color: var(--mg-fg); }
.status-state[data-state="degraded"] { color: var(--mg-warn); }
.status-state[data-state="down"] { color: var(--mg-danger); }

.status-section, .status-columns { margin-top: clamp(2.5rem, 4vw, 3.5rem); }
.status-columns { display: grid; gap: 2.5rem clamp(2rem, 5vw, 5rem); }
@media (min-width: 1024px) { .status-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.status-list { border-top: 1px solid var(--mg-line); }
.status-row { display: flex; align-items: center; justify-content: space-between; gap: 0.25rem 1.5rem; min-height: 3.5rem; padding-block: 0.625rem; border-bottom: 1px solid var(--mg-line); }
.status-row__name { font-weight: 600; color: var(--mg-fg); }
.status-empty { max-width: var(--mg-container-narrow); color: var(--mg-fg-muted); }

.status-notice { padding-block: 1.25rem; border-bottom: 1px solid var(--mg-line); overflow-wrap: anywhere; }
.status-notice__title { font-size: 1.25rem; font-weight: 700; line-height: 1.35; color: var(--mg-fg); }
.status-notice-html { margin-top: 0.75rem; overflow-wrap: anywhere; }
.status-notice-html :deep(pre) { overflow-x: auto; white-space: pre-wrap; }
.status-timeline { display: grid; gap: 1rem; margin-top: 1.25rem; padding-left: 1.25rem; border-left: 1px solid var(--mg-line-strong); }
.status-timeline .status-notice-html { margin-top: 0.25rem; }
</style>
