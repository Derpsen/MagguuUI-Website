<!--
  WhatsNewBanner — one small notice after a new release (public layout).
  Shares the bar at the bottom edge with the cookie choice (assets/css/notice-bar.css).
  Client-only and position:fixed, so it never shifts layout (no CLS) and never
  appears in the server HTML. State lives in localStorage `lastSeenVersion`; no
  cookies. The release list is fetched once after mount, when the browser is idle.
-->
<template>
  <section
    v-if="shown && !consentOpen"
    role="region"
    aria-label="New release"
    data-testid="whats-new"
    class="mg-bar mg-bar--slim z-40"
    @keydown.esc="dismiss"
  >
    <div class="mg-container mg-bar__row">
      <p>
        MagguuUI {{ displayVersion(latest) }} is out.
        <NuxtLink :to="changelogSinceHref(previous)" class="mg-link" data-testid="whats-new-link" @click="dismiss">See what changed since {{ displayVersion(previous) }}</NuxtLink>.
      </p>
      <button type="button" class="mg-btn mg-btn--secondary" data-testid="whats-new-dismiss" @click="dismiss">Dismiss</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { LAST_SEEN_KEY, changelogSinceHref, decideWhatsNew, displayVersion, latestReleaseVersion } from '~/utils/whatsNew'
import '~/assets/css/notice-bar.css'

const route = useRoute()
// Same place as the cookie bar: wait until that one is closed.
const { open: consentOpen } = useConsent()
const shown = ref(false)
const latest = ref('')
const previous = ref('')

function readLastSeen(): string | null {
  try { return localStorage.getItem(LAST_SEEN_KEY) } catch { return null }
}
function remember(version: string) {
  try { localStorage.setItem(LAST_SEEN_KEY, version) } catch { /* storage blocked: banner just stays quiet */ }
}
function dismiss() {
  if (latest.value) remember(latest.value)
  shown.value = false
}

async function check() {
  let stamps: { version: string }[] = []
  try {
    const res = await $fetch<{ data: { version: string }[] }>('/api/v1/release-stamps')
    stamps = res.data
  } catch { return }
  const newest = latestReleaseVersion(stamps)
  const decision = decideWhatsNew(newest, readLastSeen())
  if (decision.action === 'record') remember(decision.latest)
  if (decision.action !== 'show') return
  latest.value = decision.latest
  previous.value = decision.previous
  // Reading the changelog counts as seeing it.
  if (route.path.startsWith('/changelog')) { remember(decision.latest); return }
  shown.value = true
}

// Hide when the visitor lands on the changelog itself.
watch(() => route.path, (path) => { if (shown.value && path.startsWith('/changelog')) dismiss() })

onMounted(() => {
  const run = () => { void check() }
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 15000 })
  else setTimeout(run, 10000)
})
</script>
