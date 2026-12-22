<!--
  Changelog: the newest release in full, older ones as rows that open. Version list on the left from lg.
  Every filter is a query parameter and is applied on the server, so the page works without JavaScript and can be shared.
-->

<template>
  <div class="mg-page mg-container">
    <p v-if="isLoggedIn" class="doc-edit"><NuxtLink to="/admin/content/changelog" class="mg-link">Edit changelog</NuxtLink></p>

    <header class="mg-page__head">
      <h1 class="mg-h1">Changelog</h1>
      <p class="mg-lead">
        What changed in each MagguuUI release, newest first. New releases are also in the
        <a href="/changelog/feed.xml" type="application/rss+xml" class="mg-link">RSS</a> and
        <a href="/changelog/atom.xml" type="application/atom+xml" class="mg-link">Atom</a> feeds.
      </p>
    </header>

    <div class="mg-page__body">
      <form method="get" action="/changelog" class="changelog-filter" data-testid="changelog-filter">
        <input v-if="client" type="hidden" name="client" :value="client">
        <div class="changelog-filter__main">
          <div class="changelog-field changelog-field--since">
            <label for="cl-since">My installed version</label>
            <input
              id="cl-since" name="since" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="40"
              placeholder="12.1.6 or 12.1.6-Dev-16" :value="queryText('since')" aria-describedby="cl-since-hint" class="mg-input"
            >
          </div>
          <button type="submit" class="mg-btn mg-btn--secondary">Show</button>
          <NuxtLink v-if="filtering || filterErrors.length" :to="{ path: '/changelog', query: client ? { client } : {} }" class="mg-btn mg-btn--ghost">Reset</NuxtLink>
        </div>
        <p id="cl-since-hint" class="mg-small mg-muted mt-2">Shows every release newer than this one. Dev builds count as older than their release.</p>
        <details class="changelog-more" :open="moreFilters">
          <summary>More filters</summary>
          <div class="changelog-more__fields">
            <div class="changelog-field">
              <label for="cl-from">From version</label>
              <input id="cl-from" name="from" type="text" autocomplete="off" spellcheck="false" maxlength="40" placeholder="12.0.20" :value="queryText('from')" class="mg-input">
            </div>
            <div class="changelog-field">
              <label for="cl-to">To version</label>
              <input id="cl-to" name="to" type="text" autocomplete="off" spellcheck="false" maxlength="40" placeholder="12.1.5" :value="queryText('to')" class="mg-input">
            </div>
            <div class="changelog-field">
              <label for="cl-q">Mentions (addon or keyword)</label>
              <input id="cl-q" name="q" type="text" autocomplete="off" maxlength="80" placeholder="BigWigs" :value="queryText('q')" class="mg-input">
            </div>
          </div>
        </details>
        <p v-for="err in filterErrors" :key="err" role="alert" class="changelog-error">{{ err }}</p>
      </form>

      <nav class="mg-tabs changelog-tabs" aria-label="Changes for" data-testid="changelog-clients">
        <NuxtLink
          v-for="tab in clientTabs" :key="tab.label" :to="tab.to" class="mg-tab inline-flex items-center"
          :aria-current="tab.active ? 'page' : undefined"
        >{{ tab.label }}</NuxtLink>
      </nav>

      <p v-if="statusText" role="status" aria-live="polite" class="mt-6 mg-muted" data-testid="changelog-status">{{ statusText }}</p>

      <div v-if="shown.length" class="mg-split mt-8">
        <nav class="doc-toc mg-split__side" aria-label="Versions">
          <ul>
            <li v-for="release in shown" :key="release.id">
              <NuxtLink
                :to="{ path: '/changelog', query: route.query, hash: `#${anchor(release)}` }"
                :aria-current="activeAnchor === anchor(release) ? 'true' : undefined"
                @click="openRelease(anchor(release))"
              >
                <span>{{ release.version }}</span>
                <span class="doc-toc__meta">{{ formatDate(release.publishedAt, 'short') }}</span>
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="min-w-0">
          <article v-if="unreleased && !filtering" id="unreleased" class="changelog-release">
            <details class="doc-fold changelog-unreleased">
              <summary class="changelog-row">
                <h2 class="changelog-row__version">Unreleased</h2>
                <span class="changelog-row__teaser">In the next release. Not in the current download yet.</span>
              </summary>
              <SafeHtml class="mg-prose changelog-notes" :html="renderNotes(unreleased.content)" />
            </details>
          </article>

          <article
            v-for="(release, index) in shown"
            :id="anchor(release)"
            :key="release.id"
            class="changelog-release"
          >
            <template v-if="index === 0">
              <h2 class="changelog-latest">{{ release.version }}</h2>
              <p class="mt-1 mg-muted">
                <time v-if="release.publishedAt" :datetime="isoDate(release.publishedAt)">{{ formatDate(release.publishedAt) }}</time><template v-if="isCurrent(release)">, latest release</template>
              </p>
              <SafeHtml class="mg-prose changelog-notes mt-5" :html="renderNotes(release.content)" />
            </template>
            <details v-else class="doc-fold" :open="filtering">
              <summary class="changelog-row">
                <h2 class="changelog-row__version">{{ release.version }}</h2>
                <time v-if="release.publishedAt" class="changelog-row__date" :datetime="isoDate(release.publishedAt)">{{ formatDate(release.publishedAt) }}</time>
                <span class="changelog-row__teaser">{{ releaseTeaser(release.content) }}</span>
              </summary>
              <SafeHtml class="mg-prose changelog-notes" :html="renderNotes(release.content)" />
            </details>
          </article>
        </div>
      </div>

      <p v-else-if="changelogError" class="mt-8 mg-muted" role="status">The changelog could not be loaded. Reload the page to try again.</p>
      <p v-else-if="!releases.length" class="mt-8 mg-muted" role="status">No entries yet.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { publicAnchorId } from '~/utils/publicAnchor'
import { renderMarkdownToSafeHtml } from '~/utils/richText'
import { filterChangelog, parseVersion } from '~/utils/changelogVersion'
import { CHANGELOG_CLIENTS, labelClientItems, parseChangelogClient, releaseTeaser, releasesForClient } from '~/utils/changelogClient'
import '~/assets/css/doc.css'

const { isLoggedIn } = useAuth()
usePublicPageSeo({
  title: 'Changelog',
  description: 'MagguuUI release notes, newest first, with older versions on the same page.',
  path: '/changelog',
})
useHead({
  link: [
    { rel: 'alternate', type: 'application/rss+xml', title: 'MagguuUI release notes (RSS)', href: 'https://ui.magguu.xyz/changelog/feed.xml' },
    { rel: 'alternate', type: 'application/atom+xml', title: 'MagguuUI release notes (Atom)', href: 'https://ui.magguu.xyz/changelog/atom.xml' },
  ],
})

interface ChangelogPageEntry { id: number, version: string, content: string, contentEn?: string | null, publishedAt: string | number | null, [k: string]: unknown }
// Awaited on purpose: a client-side Back to /changelog otherwise paints the
// filter shell first, then the entries, and Nuxt's saved-position restore
// (smooth, because of `* { scroll-behavior: smooth }`) is aborted mid-way.
// Bounded (8 s) like /addons: a slow API must not leave the navigation hanging.
const { data: changelogData, error: changelogError } = await useFetch<{ data: ChangelogPageEntry[], meta?: { unreleased?: { id: number, version: string, content: string } | null } }>('/api/v1/changelogs', { timeout: 8000 })
const releases = computed<ChangelogPageEntry[]>(() => changelogData.value?.data ?? [])
// Notes for the next release; never counted as the current release.
const unreleased = computed(() => changelogData.value?.meta?.unreleased ?? null)

// Filters live in the query string (?since=12.1.6&from=&to=&q=&client=retail) and are
// applied during SSR, so the plain GET form works without JavaScript and every
// result is shareable.
const route = useRoute()
function queryText(key: string): string {
  const raw = route.query[key]
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value.slice(0, 80) : ''
}
const client = computed(() => parseChangelogClient(queryText('client')))
const filterResult = computed(() => filterChangelog(releasesForClient(releases.value, client.value), {
  since: queryText('since'),
  from: queryText('from'),
  to: queryText('to'),
  q: queryText('q'),
}))
const filtering = computed(() => filterResult.value.active)
// Filtered views are shareable but are not separate pages: keep them out of the
// index (canonical already points at /changelog). Sets meta and X-Robots-Tag.
useRobotsRule(computed(() => filtering.value || client.value ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'))
const filterErrors = computed(() => filterResult.value.errors)
const shown = computed(() => filterResult.value.items)
const latestId = computed(() => releases.value[0]?.id)
function isCurrent(release: ChangelogPageEntry): boolean {
  return release.id === latestId.value
}
const statusText = computed(() => {
  if (!filtering.value) return ''
  const n = shown.value.length
  const since = parseVersion(queryText('since')) ? queryText('since').trim() : ''
  const noun = n === 1 ? 'release' : 'releases'
  if (n === 0) {
    if (since && !filterErrors.value.length && !queryText('from') && !queryText('to') && !queryText('q')) {
      return `You are up to date: ${since} is the latest release or newer.`
    }
    return 'No releases match these filters.'
  }
  return since ? `${n} ${noun} newer than ${since}, newest first.` : `${n} ${noun} match, newest first.`
})
const moreFilters = computed(() => ['from', 'to', 'q'].some(key => queryText(key).trim()))

// The tabs keep the other filters.
const clientTabs = computed(() => [{ value: null, label: 'All changes' }, ...CHANGELOG_CLIENTS].map(({ value, label }) => {
  const { client: _client, ...rest } = route.query
  return { label, active: client.value === value, to: { path: '/changelog', query: value ? { ...rest, client: value } : rest } }
}))

const anchor = (release: { version: string }) => publicAnchorId('release', release.version)
const activeAnchor = useActiveAnchor(() => shown.value.map(anchor))

/** A link to an older release (#release-v12-1-8) also opens it. */
function openRelease(id: string) {
  const details = document.getElementById(id)?.querySelector('details')
  if (details) details.open = true
}
// On the first load the router scrolled while the release was still closed: line it up again once it is open.
const firstLoad = useNuxtApp().isHydrating
onMounted(() => {
  const target = route.hash ? document.getElementById(route.hash.slice(1)) : null
  if (!target) return
  openRelease(target.id)
  if (firstLoad) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }))
})
watch(() => route.hash, hash => openRelease(hash.slice(1)), { flush: 'post' })

function renderNotes(text: string): string {
  return labelClientItems(renderMarkdownToSafeHtml(text, { stripChangelogDateHeaders: true }))
}
// Release dates are midnight UTC: format in UTC, or visitors west of it (and the server) would disagree about the day.
function formatDate(date: string | number | null, month: 'long' | 'short' = 'long'): string {
  if (!date) return ''
  const long = new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  // Three letters by hand: "Sep" or "Sept" depends on the ICU version, and server and browser have to agree.
  return month === 'short' ? long.replace(/[A-Z][a-z]+/, name => name.slice(0, 3)) : long
}
const isoDate = (date: string | number) => new Date(date).toISOString().slice(0, 10)
</script>

<style scoped>
.changelog-filter__main { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem; }
.changelog-field label { display: block; margin-bottom: 0.375rem; font-weight: 600; color: var(--mg-fg); }
.changelog-field--since { flex: 1 1 14rem; max-width: 22rem; }
.changelog-more { margin-top: 0.5rem; }
.changelog-more > summary { display: inline-flex; align-items: center; min-height: 2.75rem; color: var(--mg-accent-text); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.2em; cursor: pointer; list-style: none; }
.changelog-more > summary::-webkit-details-marker { display: none; }
.changelog-more__fields { display: grid; gap: 1rem; max-width: 52rem; padding-block: 0.5rem 0.75rem; }
@media (min-width: 640px) { .changelog-more__fields { grid-template-columns: 1fr 1fr 2fr; } }
.changelog-error { margin-top: 0.75rem; color: var(--mg-warn); font-weight: 600; }
.changelog-tabs { margin-top: 1.5rem; }

.changelog-release { scroll-margin-top: calc(var(--mg-header-h, 3.75rem) + 1rem); }
.changelog-latest { font-size: var(--mg-fs-h2); font-weight: 700; line-height: var(--mg-lh-heading); letter-spacing: var(--mg-track-heading); color: var(--mg-fg); overflow-wrap: anywhere; }
.changelog-release:has(> .changelog-latest) { padding-bottom: 2.5rem; border-bottom: 1px solid var(--mg-line); }
.changelog-unreleased { margin-bottom: 2rem; border-top: 1px solid var(--mg-line); }

/* Small screens: version and date, the teaser below. From md everything sits on one line. */
.doc-fold > .changelog-row { grid-template-columns: minmax(0, 1fr) auto 1.25rem; align-items: baseline; gap: 0.125rem 1rem; }
.changelog-row::after { grid-column: 3; grid-row: 1; align-self: center; }
.changelog-row__version { grid-column: 1; font-size: 1.125rem; font-weight: 700; line-height: 1.4; overflow-wrap: anywhere; }
.changelog-row__date { grid-column: 2; font-size: var(--mg-fs-small); color: var(--mg-fg-muted); }
.changelog-row__teaser { grid-column: 1 / 3; grid-row: 2; font-size: 1rem; line-height: 1.45; color: var(--mg-fg-muted); }
@media (min-width: 768px) {
  .doc-fold > .changelog-row { grid-template-columns: 6.5rem minmax(0, 1fr) 10rem 1.25rem; }
  .changelog-row::after { grid-column: 4; }
  .changelog-row__teaser { grid-column: 2; grid-row: 1; }
  .changelog-row__date { grid-column: 3; text-align: right; }
  .changelog-unreleased .changelog-row__teaser { grid-column: 2 / 4; }
}

.changelog-notes { overflow-wrap: anywhere; }
.changelog-notes :deep(code) { white-space: normal; overflow-wrap: anywhere; }
details > .changelog-notes { padding-block: 0.25rem 2rem; }
.changelog-notes :deep(h3) { margin-top: 1.6em; }
.changelog-notes :deep(li + li) { margin-top: 0.55em; }
.changelog-notes :deep(.changelog-client) { color: var(--mg-fg-muted); }
</style>
