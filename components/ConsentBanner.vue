<!--
  ConsentBanner — cookie / visitor statistics choice (public layout).
  position:fixed bar at the bottom, so it never shifts the page (no CLS). It is part of the server HTML, always in the same
  first-visit state: that HTML is cached and shared, so it must not depend on a cookie, a header or the colour mode.
  Until mount, the script in utils/consentHead.ts decides per browser whether it is shown (data-prehydrate, main.css).
  Colours come from the tokens (html.dark), not from useIsDark(), which is always dark before mount.
  Not a modal: nothing is blocked, focus is not taken on first load and is never trapped. The three actions are
  equal (same size, same style, no pre-selection); the optional statistics toggle starts OFF.
  Closing without a choice is not possible on the first visit, and a closed bar never means "yes".
  With Do-Not-Track / Global Privacy Control there is no banner at all; the footer link explains that instead.
-->
<template>
  <section
    v-if="open"
    ref="root"
    role="region"
    aria-labelledby="consent-title"
    data-testid="consent-banner"
    :data-prehydrate="prehydrate ? '' : undefined"
    class="consent-bar mg-bar z-[60]"
    @keydown.esc="onEscape"
  >
    <div class="mg-container">
      <h2 id="consent-title" ref="title" tabindex="-1" class="mg-bar__title">
        Cookies and visitor statistics
      </h2>

      <div v-if="optedOut" class="mg-bar__row mt-1">
        <p class="mg-bar__text">
          Your browser sends a Global Privacy Control or Do Not Track signal. We treat it as a refusal: no cookies are set
          and no visitor statistics are recorded. You do not need to do anything.
        </p>
        <div class="mg-bar__actions">
          <button type="button" :class="buttonClass" data-testid="consent-close" @click="close">Close</button>
        </div>
      </div>

      <div v-else-if="view === 'banner'" class="mg-bar__row mt-1">
        <div class="mg-bar__text">
          <p>
            Without your agreement this site sets no tracking cookie and records no IP address or user agent: it only counts page views,
            copy clicks and page load speed anonymously (at most a daily-changing code that cannot be traced back to you), and keeps your theme choice in your browser. Your choice is
            remembered in one small cookie (mg_consent, 6 months). If you click “Accept all”, it also records detailed visitor
            statistics so the site owner can see where visitors come from and how they use it: IP address, country, referrer and the pages
            you visit, linked by two random cookies (30 minutes and 13 months).
            Details are in the <NuxtLink to="/privacy" class="mg-link">privacy notice</NuxtLink>.
            <span v-if="reopened && choice !== null" data-testid="consent-current">
              Current choice: {{ choice ? 'visitor statistics allowed' : 'necessary only' }}.
            </span>
          </p>
          <p v-if="failed" role="alert" class="consent-failed" data-testid="consent-failed">Your choice could not be saved. Please try again.</p>
        </div>
        <div class="mg-bar__actions">
          <button type="button" :class="buttonClass" :disabled="busy" data-testid="consent-accept" data-consent-action="accept" @click="save(true)">Accept all</button>
          <button type="button" :class="buttonClass" :disabled="busy" data-testid="consent-necessary" data-consent-action="necessary" @click="save(false)">Necessary only</button>
          <button type="button" :class="buttonClass" :disabled="busy" data-testid="consent-settings" data-consent-action="settings" @click="view = 'settings'">Settings</button>
        </div>
      </div>

      <div v-else class="mg-bar__row mt-1">
        <div class="mg-bar__text">
          <p>Necessary cookies (this choice itself) are always on. Optional:</p>
          <label class="consent-option">
            <input v-model="statsOn" type="checkbox" data-testid="consent-stats-toggle" aria-describedby="consent-stats-help" />
            <span>Visitor statistics</span>
          </label>
          <p id="consent-stats-help" class="consent-option__help">
            Records your IP address, user agent, country, referrer, visited pages, time on page, scroll depth, clicks on links and buttons,
            screen size, language and time zone, linked by a random session cookie (30 minutes) and a random visitor cookie (13 months).
            Records are kept in full, including IP address and user agent, for 13 months and then deleted. Off by default.
          </p>
          <p v-if="failed" role="alert" class="consent-failed" data-testid="consent-failed">Your choice could not be saved. Please try again.</p>
        </div>
        <div class="mg-bar__actions">
          <button type="button" :class="buttonClass" :disabled="busy" data-testid="consent-save" @click="save(statsOn)">Save</button>
          <button type="button" :class="buttonClass" :disabled="busy" data-testid="consent-back" @click="view = 'banner'">Back</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { CONSENT_HEAD_SCRIPT } from '~/utils/consentHead'
import '~/assets/css/notice-bar.css'

const route = useRoute()
const { choice, open, view, optedOut, busy, failed, reopened, init, close, save } = useConsent()
// True for the server HTML and the hydrating client render, false for a later client-side mount.
const prehydrate = ref(import.meta.server || useNuxtApp().isHydrating === true)
if (import.meta.server) {
  open.value = !route.path.startsWith('/admin')
  useHead({ script: [{ innerHTML: CONSENT_HEAD_SCRIPT, tagPosition: 'head', tagPriority: 'critical' }] })
}
const root = ref<HTMLElement | null>(null)
const title = ref<HTMLElement | null>(null)
const statsOn = ref(false)
let trigger: HTMLElement | null = null

// One class for every choice: none of them may stand out.
const buttonClass = 'mg-btn mg-btn--secondary'

function onEscape() {
  // Escape closes only a bar the visitor reopened; on the first visit it must not count as a choice.
  if (reopened.value || optedOut.value) close()
}

watch(view, (v) => { if (v === 'settings') statsOn.value = choice.value === true })

// A bar the visitor opened (footer link) takes focus once and gives it back on close; the first-visit bar never does.
watch(open, async (isOpen, wasOpen) => {
  if (isOpen && reopened.value) {
    trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    title.value?.focus()
  } else if (!isOpen && wasOpen && reopened.value) {
    trigger?.focus()
    trigger = null
  }
})

/** A button clicked before hydration (utils/consentHead.ts kept it) still counts. */
function replayEarlyClick() {
  const w = window as unknown as { __mgConsentClick?: string }
  const action = w.__mgConsentClick
  delete w.__mgConsentClick
  if (!action || !open.value) return
  if (action === 'settings') view.value = 'settings'
  else if (action === 'accept' || action === 'necessary') void save(action === 'accept')
}

onMounted(() => {
  init(route.path)
  prehydrate.value = false
  replayEarlyClick()
})
</script>

<style scoped>
.consent-option { display: inline-flex; align-items: center; gap: 0.625rem; min-height: 2.75rem; font-size: 1rem; font-weight: 600; cursor: pointer; }
.consent-option input { width: 1.25rem; height: 1.25rem; accent-color: var(--mg-accent-text); }
.consent-option__help { padding-left: 1.875rem; color: var(--mg-fg-muted); }
.consent-failed { margin-top: 0.5rem; font-weight: 600; color: var(--mg-danger); }
</style>
