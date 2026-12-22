<!--
  Import Strings: one row per string (cooldown layout, addon profile, WowUp pack), copy in the row, details on demand.
  The address opens a row (utils/stringsDeepLink.ts). Signed-in admins can edit a string in place.
-->

<template>
  <div class="mg-page mg-container">
    <PublicSetupNav />

    <header class="mg-page__head">
      <h1 class="mg-h1">Import Strings</h1>
      <p class="mg-lead">
        Copy one, then paste it into the addon in game. Only needed for a single import: Apply Magguu profiles
        already covers these for the addons you have installed. <a href="#how-to-import" class="mg-link">How to import</a>
      </p>
    </header>

    <div class="mg-page__body">
      <!-- The bar only sticks while the list is on screen. -->
      <div class="strings-list">
        <div class="strings-tabs">
          <div class="mg-tabs strings-tabs__list" role="tablist" aria-label="Import string categories" @keydown="onTabKey">
            <button
              v-for="tab in TABS"
              :id="`tab-${tab.value}`"
              :key="tab.value"
              type="button"
              role="tab"
              class="mg-tab"
              :aria-selected="activeTab === tab.value"
              :aria-controls="`tabpanel-${tab.value}`"
              :tabindex="activeTab === tab.value ? 0 : -1"
              @click="selectTab(tab.value)"
            >
              {{ tab.label }}
            </button>
          </div>
          <input
            v-model="filter"
            type="search"
            class="mg-input strings-filter"
            aria-label="Filter the list"
            placeholder="Class, spec or addon"
            autocomplete="off"
            spellcheck="false"
            data-testid="strings-filter"
          >
        </div>

        <div :id="`tabpanel-${activeTab}`" ref="panel" class="strings-panel" role="tabpanel" :aria-labelledby="`tab-${activeTab}`">
          <p v-if="activeTab === 'wowup'" class="strings-note mg-muted">
            Paste a pack into WowUp, not into the game. WowUp installs the addons, MagguuUI does not. These are the same packs Magguu Setup copies.
          </p>

          <ul v-if="visible.length" class="string-rows" data-testid="string-rows">
            <li v-for="row in visible" :id="`string-${row.key}`" :key="row.key" class="string-row" :data-open="openKey === row.key ? '' : undefined">
              <div class="string-row__head">
                <img v-if="row.img" :src="row.img" alt="" class="string-row__img" width="44" height="44" loading="lazy" decoding="async">
                <span v-else class="string-row__img string-row__img--none" aria-hidden="true">{{ row.title.slice(0, 1) }}</span>

                <div class="string-row__text">
                  <button
                    type="button"
                    class="string-row__toggle"
                    :aria-expanded="openKey === row.key"
                    :aria-controls="openKey === row.key ? `string-panel-${row.key}` : undefined"
                    @click="toggleRow(row)"
                  >
                    <b v-if="row.className" class="mg-class" :style="wowClassTextStyle(row.className)">{{ row.title }}</b>
                    <b v-else>{{ row.title }}</b>
                    <svg class="string-row__chevron" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4" /></svg>
                  </button>
                  <p class="string-row__detail">{{ row.type === 'wowup' && openKey === row.key && row.items.length ? `${row.items.length} addons` : row.detail }}</p>
                </div>

                <span class="string-row__icons" aria-hidden="true">
                  <img v-for="src in row.icons" :key="src" :src="src" alt="" width="28" height="28" loading="lazy" decoding="async">
                </span>
                <span v-if="row.date" class="string-row__date"><span class="sr-only">Updated </span>{{ row.date }}</span>

                <StringCopyButton
                  class="string-row__copy"
                  text="Copy"
                  :label="`Copy string: ${row.copyName}`"
                  :copied="copiedKey === row.key"
                  :busy="busyKey === row.key"
                  @copy="copyRow(row)"
                  @pointerenter="preload(row)"
                  @focusin="preload(row)"
                />
              </div>

              <StringsStringCard
                v-if="openKey === row.key"
                :id="`string-panel-${row.key}`"
                :edit-aria-label="EDIT_LABEL[row.type]"
                :stamp-label="stampFor(row.updatedAt).label"
                :stamp-title="stampTitle(row.updatedAt)"
                :size-label="`${stringSize(row).toLocaleString('en-US')} characters`"
                :preview="stringPreview(row)"
                :show-ellipsis="failedKey !== row.key && stringSize(row) > PREVIEW_LENGTH"
                :is-mac="isMac"
                @edit="editRow(row)"
              >
                <p v-if="failedKey === row.key" class="string-card__failed" role="alert">
                  The browser blocked the clipboard. Select the full string below and copy it by hand.
                </p>
                <p v-if="row.type === 'layout' && row.items.length > 1">This one string covers {{ formatList(row.items.map(i => i.label)) }}.</p>
                <ul v-if="row.type === 'wowup' && row.items.length" class="string-card__items"  aria-label="Addons in this pack">
                  <li v-for="item in row.items" :key="item.label">
                    <img v-if="item.img" :src="item.img" alt="" width="24" height="24" loading="lazy" decoding="async">
                    <span v-else class="string-row__img--none" aria-hidden="true">{{ item.label.slice(0, 1) }}</span>
                    {{ item.label }}
                  </li>
                </ul>
              </StringsStringCard>
            </li>
          </ul>

          <div v-else class="strings-empty" role="status">
            <template v-if="rows[activeTab].length">
              <p>Nothing in {{ tabLabel(activeTab) }} matches “{{ filter.trim() }}”.</p>
              <p v-if="otherMatches.length" class="strings-empty__more">
                <button v-for="hit in otherMatches" :key="hit.value" type="button" class="mg-btn mg-btn--secondary" @click="selectTab(hit.value)">
                  {{ hit.count }} in {{ tabLabel(hit.value) }}
                </button>
              </p>
              <button v-else type="button" class="mg-btn mg-btn--secondary" @click="filter = ''">Show all</button>
            </template>
            <p v-else-if="listStatus === 'pending'">Loading strings…</p>
            <template v-else-if="listStatus === 'error'">
              <p>The strings could not be loaded.</p>
              <button type="button" class="mg-btn mg-btn--secondary" @click="reload">Try again</button>
            </template>
            <p v-else>{{ EMPTY_TEXT[activeTab] }}</p>
          </div>
        </div>
      </div>

      <div class="strings-more">
        <section id="how-to-import" class="strings-howto" aria-labelledby="how-to-import-title">
          <h2 id="how-to-import-title" class="mg-h2">How to import a string</h2>
          <div class="mg-prose">
            <p>An import string is text that holds a complete addon configuration. The addon reads it and recreates that setup.</p>
            <ol>
              <li>Copy the string for your addon.</li>
              <li>In game, open the settings of that addon and look for Import or Import Profile. Most addons have it.</li>
              <li>Paste the string and confirm.</li>
            </ol>
            <p>
              To set up everything at once instead, type <code>/mui</code> and press Apply Magguu profiles. The
              <NuxtLink to="/guide">installation guide</NuxtLink> shows each step.
            </p>
          </div>
        </section>

        <LazyCommunityPresets />
      </div>
    </div>

    <!-- Edit dialog (admins). It is teleported to <body>, so it brings its own .public-shell for the tokens. -->
    <UModal v-model:open="editModal" :ui="{ content: 'max-w-2xl' }" title="Edit string" aria-labelledby="edit-modal-title">
      <template #content>
        <form class="public-shell string-edit" @submit.prevent="saveEdit">
          <h2 id="edit-modal-title" class="mg-h3">Edit string</h2>
          <div v-if="editForm.type === 'profile'" class="string-edit__pair">
            <label>Addon<input v-model="editForm.addon" class="mg-input"></label>
            <label>Profile name<input v-model="editForm.profile" class="mg-input"></label>
          </div>
          <label v-if="editForm.type === 'wowup'">Name<input v-model="editForm.name" class="mg-input"></label>
          <div v-if="editForm.type === 'layout'" class="string-edit__pair">
            <label>Class<input v-model="editForm.className" class="mg-input"></label>
            <label>Specialization<input v-model="editForm.spec" class="mg-input"></label>
          </div>
          <label>Import string<textarea v-model="editForm.string" rows="8" class="mg-input string-edit__string" spellcheck="false" /></label>
          <div class="string-edit__actions">
            <button type="button" class="mg-btn mg-btn--ghost" @click="editModal = false">Cancel</button>
            <button type="submit" class="mg-btn mg-btn--primary" :disabled="editSaving">{{ editSaving ? 'Saving…' : 'Save' }}</button>
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/setup.css'
import '~/assets/css/setup-strings.css'
import { trackCopy } from '~/utils/beacon'
import { addonIconForName } from '~/utils/addonIcons'
import { layoutSpecChoices, SHARED_LAYOUT_SPEC, wowSpecIcon } from '~/utils/wowSpecs'
import { wowClassIcon, wowClassTextStyle } from '~/utils/wowClassIcons'
import { displayAddonName, parseWowupAddonNames, wowupLabel } from '~/utils/addonChipMeta'
import { addonThumbPath } from '~/utils/featureCardMeta'
import { compareProfileAddons, compareProfileNames, profileAddonLabel } from '~/utils/profileLabels'
import { buildStringStamp, type ReleaseStamp } from '~/utils/stringStamp'
import { copyTextToClipboard } from '~/utils/clipboard'
import { initialStringsTab, queryFromStringsState, queryText, type StringsLinkState, type StringsTab } from '~/utils/stringsDeepLink'

const { apiFetch } = useApi()
usePublicPageSeo({
  title: 'Import Strings',
  description: 'Browse Magguu profiles and Cooldown Viewer layouts. Paste the WowUp packs from Setup.',
  path: '/strings',
})

const route = useRoute()
const router = useRouter()

const TABS: Array<{ value: StringsTab, label: string }> = [
  { value: 'layouts', label: 'Cooldown layouts' },
  { value: 'profiles', label: 'Addon profiles' },
  { value: 'wowup', label: 'WowUp packs' },
]
const EMPTY_TEXT: Record<StringsTab, string> = {
  layouts: 'No cooldown layouts are published right now.',
  profiles: 'No addon profiles are published right now.',
  wowup: 'No WowUp packs are published right now.',
}
const tabLabel = (tab: StringsTab) => TABS.find(t => t.value === tab)!.label

// ─── Data ────────────────────────────
interface PublicProfile {
  id: number
  profile: string
  updatedAt?: string | null
  stringLength?: number | null
  preview?: string | null
}
interface PublicLayout {
  id: number
  className?: string | null
  spec?: string | null
  name?: string
  updatedAt?: string | null
  importLength?: number | null
  preview?: string | null
}
interface PublicWowup {
  id: number
  updatedAt?: string | null
  stringLength?: number | null
  preview?: string | null
  addonNames?: string[]
}
type ProfileGroupedPublic = Record<string, PublicProfile[]>
type WowupKeyedPublic = Record<string, PublicWowup>

const { data: profileData, status: profileStatus, refresh: refreshProfiles } = useFetch<{ data: ProfileGroupedPublic }>('/api/v1/profiles?view=meta')
const { data: wowupData, status: wowupStatus, refresh: refreshWowup } = useFetch<{ data: WowupKeyedPublic }>('/api/v1/wowup?view=meta')
const { data: layoutData, status: layoutStatus, refresh: refreshLayouts } = useFetch<{ data: PublicLayout[] }>('/api/v1/layouts?view=meta')

// Published releases, used to stamp each string with the version that was
// current when it was last updated (utils/stringStamp.ts). Failure just means
// the stamp shows the date only.
const { data: releaseData } = useFetch<{ data: ReleaseStamp[] }>('/api/v1/release-stamps')
function stampFor(updatedAt: string | null) {
  return buildStringStamp(updatedAt, releaseData.value?.data)
}
function stampTitle(updatedAt: string | null): string {
  return stampFor(updatedAt).version
    ? 'Newest MagguuUI release published on or before the day this string was last updated'
    : 'Day this string was last updated'
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "17 Oct 2026" from the UTC day of the stamp. Own month names: the server and the browser may carry different ICU data. */
function shortDate(updatedAt: string | null): string {
  const [year, month, day] = (buildStringStamp(updatedAt, null).date ?? '').split('-').map(Number)
  return year && month && day ? `${day} ${MONTHS[month - 1]} ${year}` : ''
}

// ─── Rows ────────────────────────────
type StringType = 'layout' | 'profile' | 'wowup'
interface StringRow {
  key: string
  type: StringType
  id: number
  title: string
  detail: string
  /** Distinct accessible name of the copy button. */
  copyName: string
  className?: string
  img?: string
  icons: string[]
  items: Array<{ label: string, img?: string }>
  date: string
  updatedAt: string | null
  length: number
  preview: string
  link: Partial<StringsLinkState>
  search: string
}
const EDIT_LABEL: Record<StringType, string> = { layout: 'Edit layout', profile: 'Edit profile', wowup: 'Edit WowUp package' }

function formatList(names: string[]): string {
  return names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

const strings = ref<Record<string, string>>({})

function makeRow(row: Omit<StringRow, 'key' | 'date' | 'search'>, extraSearch: string[] = []): StringRow {
  return {
    ...row,
    key: `${row.type}-${row.id}`,
    date: shortDate(row.updatedAt),
    search: [row.title, row.detail, ...row.items.map(i => i.label), ...extraSearch].join(' ').toLowerCase(),
  }
}

const layoutRows = computed<StringRow[]>(() => {
  const list = Array.isArray(layoutData.value?.data) ? layoutData.value.data : []
  return list.map((l) => {
    const className = l.className || ''
    const shared = !l.spec || l.spec === SHARED_LAYOUT_SPEC
    // A shared row is one string for every spec of the class.
    const specs = shared ? layoutSpecChoices(className, []) : [l.spec!]
    const items = specs.map(label => ({ label, img: wowSpecIcon(className, label) ?? undefined }))
    return makeRow({
      type: 'layout',
      id: l.id,
      title: className || l.name || 'Cooldown layout',
      detail: specs.join(', ') || 'All specializations',
      copyName: shared ? className || l.name || 'cooldown layout' : `${className}, ${l.spec}`,
      className: className || undefined,
      img: wowClassIcon(className) ?? undefined,
      icons: items.flatMap(i => i.img ? [i.img] : []),
      items,
      updatedAt: l.updatedAt ?? null,
      length: l.importLength || 0,
      preview: l.preview || '',
      link: { tab: 'layouts', className, spec: shared ? '' : l.spec! },
    })
  }).sort((a, b) => a.title.localeCompare(b.title) || a.detail.localeCompare(b.detail))
})
const profileRows = computed<StringRow[]>(() => {
  const grouped = profileData.value?.data
  if (!grouped || typeof grouped !== 'object') return []
  return Object.keys(grouped).sort(compareProfileAddons).flatMap(addon =>
    [...grouped[addon]!].sort((a, b) => compareProfileNames(a.profile, b.profile)).map(p => makeRow({
      type: 'profile',
      id: p.id,
      title: profileAddonLabel(addon),
      detail: p.profile === 'Default' ? 'Default profile' : p.profile,
      copyName: `${profileAddonLabel(addon)}, ${p.profile}`,
      img: addonIconForName(addon),
      icons: [],
      items: [],
      updatedAt: p.updatedAt ?? null,
      length: p.stringLength || 0,
      preview: p.preview || '',
      link: { tab: 'profiles', addon, profileId: String(p.id) },
    }, [addon])))
})
const wowupRows = computed<StringRow[]>(() => {
  const keyed = wowupData.value?.data
  if (!keyed || typeof keyed !== 'object') return []
  const order = (name: string) => name === 'Required' ? 0 : 1
  return Object.entries(keyed).sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b)).map(([name, w]) => {
    const full = strings.value[`wowup-${w.id}`]
    const addons = full ? parseWowupAddonNames(full) : (w.addonNames ?? [])
    const items = addons.map(raw => ({ label: displayAddonName(raw), img: addonThumbPath(addonIconForName(raw)) }))
    return makeRow({
      type: 'wowup',
      id: w.id,
      title: wowupLabel(name),
      detail: items.map(i => i.label).join(', ') || 'WowUp pack',
      copyName: wowupLabel(name),
      img: '/addon-icons/magguuui.png',
      icons: [],
      items,
      updatedAt: w.updatedAt ?? null,
      length: w.stringLength || 0,
      preview: w.preview || '',
      link: { tab: 'wowup', pack: name },
    }, addons)
  })
})
const rows = computed<Record<StringsTab, StringRow[]>>(() => ({ layouts: layoutRows.value, profiles: profileRows.value, wowup: wowupRows.value }))

const listStatus = computed(() => ({ layouts: layoutStatus, profiles: profileStatus, wowup: wowupStatus })[activeTab.value].value)
function reload() {
  void ({ layouts: refreshLayouts, profiles: refreshProfiles, wowup: refreshWowup })[activeTab.value]()
}

const filter = ref('')
function matching(tab: StringsTab): StringRow[] {
  const words = filter.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return words.length ? rows.value[tab].filter(r => words.every(w => r.search.includes(w))) : rows.value[tab]
}

// ─── Tab, open row and address ───────
const activeTab = ref<StringsTab>(initialStringsTab(route.query))
const visible = computed(() => matching(activeTab.value))
const otherMatches = computed(() => TABS
  .filter(t => t.value !== activeTab.value)
  .map(t => ({ value: t.value, count: matching(t.value).length }))
  .filter(t => t.count > 0))

/**
 * The row the address asks for. Derived, not watched: SSR does not re-run watchers after useFetch resolves, so a
 * watcher-set row would be closed on the server and open in the browser (hydration mismatch).
 */
const linkQuery = shallowRef(route.query)
const linkedKey = computed(() => {
  const q = linkQuery.value
  const list = rows.value[activeTab.value]
  if (activeTab.value === 'profiles') {
    const [id, addon] = [queryText(q.profile), queryText(q.addon)]
    return (list.find(r => id && r.link.profileId === id) ?? list.find(r => addon && r.link.addon === addon))?.key ?? ''
  }
  if (activeTab.value === 'wowup') return list.find(r => r.link.pack === queryText(q.pack))?.key ?? ''
  const ofClass = list.filter(r => r.link.className && r.link.className === queryText(q.class))
  return (ofClass.find(r => r.link.spec === queryText(q.spec)) ?? ofClass.find(r => !r.link.spec) ?? ofClass[0])?.key ?? ''
})
/** What the visitor opened or closed ('' = nothing). null: the address decides. */
const picked = ref<string | null>(null)
const openKey = computed(() => picked.value ?? linkedKey.value)

// The address changes only when the visitor picks something, so a bare /strings never redirects.
let written = ''
const signature = (query: Record<string, unknown>) => JSON.stringify(Object.entries(query).map(([k, v]) => [k, queryText(v)]).filter(([, v]) => v).sort())
function writeAddress(link: Partial<StringsLinkState>) {
  const query = queryFromStringsState({ tab: activeTab.value, className: '', spec: '', addon: '', profileId: '', pack: '', ...link })
  written = signature(query)
  if (written !== signature(route.query)) void router.replace({ query })
}
function selectTab(tab: StringsTab) {
  if (tab === activeTab.value) return
  activeTab.value = tab
  picked.value = ''
  writeAddress({})
  void listToTop()
}
/** A new tab or filter while the bar is stuck: start at the first row instead of somewhere below the new, shorter list. */
const panel = ref<HTMLElement | null>(null)
async function listToTop() {
  await nextTick()
  if (panel.value && panel.value.getBoundingClientRect().top < 0) panel.value.scrollIntoView({ block: 'start', behavior: 'instant' })
}
watch(filter, listToTop)
function toggleRow(row: StringRow) {
  const opening = openKey.value !== row.key
  picked.value = opening ? row.key : ''
  writeAddress(opening ? row.link : {})
  if (opening) void loadString(row)
}
function onTabKey(event: KeyboardEvent) {
  const at = TABS.findIndex(t => t.value === activeTab.value)
  const next = ({ ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 } as Record<string, number>)[event.key]
  if (next === undefined) return
  event.preventDefault()
  const tab = TABS[(next + TABS.length) % TABS.length]!.value
  selectTab(tab)
  document.getElementById(`tab-${tab}`)?.focus()
}

/** A link to one string brings its row into view, once, unless the visitor already moved on. */
let revealed = false
async function revealLinked() {
  if (revealed || picked.value !== null || !linkedKey.value || route.hash) return
  revealed = true
  await nextTick()
  requestAnimationFrame(() => {
    const el = document.getElementById(`string-${linkedKey.value}`)
    if (!el) return
    const box = el.getBoundingClientRect()
    if (box.top < 0 || box.bottom > window.innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
}
// Another string picked in the site search while this page is open.
watch(() => route.query, (query) => {
  if (signature(query) === written) return
  written = ''
  filter.value = ''
  activeTab.value = initialStringsTab(query)
  linkQuery.value = query
  picked.value = null
  revealed = false
  void revealLinked()
})

// ─── Strings: loaded one at a time ───
const PREVIEW_LENGTH = 200
const pending = new Map<string, Promise<string | null>>()

async function fetchString(type: StringType, id: number): Promise<string | null> {
  if (type === 'layout') return (await $fetch<{ data?: { importString?: string } }>(`/api/v1/layouts/${id}`)).data?.importString || null
  if (type === 'profile') return (await $fetch<{ data?: { string?: string } }>(`/api/v1/profiles/${id}`)).data?.string || null
  return (await $fetch<{ data?: { string?: string } }>(`/api/v1/wowup/${id}`)).data?.string || null
}
function loadString(row: StringRow): Promise<string | null> {
  const cached = strings.value[row.key]
  if (cached) return Promise.resolve(cached)
  let job = pending.get(row.key)
  if (!job) {
    job = fetchString(row.type, row.id)
      .then((text) => {
        if (text) strings.value = { ...strings.value, [row.key]: text }
        return text
      })
      .catch(() => null)
      .finally(() => pending.delete(row.key))
    pending.set(row.key, job)
  }
  return job
}
/** Pointer or focus on a copy button: fetch ahead, so the click copies at once (long strings are over 100 KB). */
function preload(row: StringRow) {
  void loadString(row)
}
function stringSize(row: StringRow): number {
  return strings.value[row.key]?.length || row.length
}
function stringPreview(row: StringRow): string {
  const text = strings.value[row.key] || row.preview
  return failedKey.value === row.key ? text : text.slice(0, PREVIEW_LENGTH)
}

// ─── Copy ────────────────────────────
const toast = useToast()
const copiedKey = ref('')
const busyKey = ref('')
/** Row whose string could not reach the clipboard: it opens and shows the full string for copying by hand. */
const failedKey = ref('')
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copyRow(row: StringRow) {
  busyKey.value = row.key
  const text = await loadString(row)
  if (busyKey.value === row.key) busyKey.value = ''
  if (!text) {
    toast.add({ title: 'Could not copy: the string did not load. Please try again.', color: 'error' })
    return
  }
  if (!(await copyTextToClipboard(text))) {
    failedKey.value = row.key
    if (openKey.value !== row.key) toggleRow(row)
    return
  }
  failedKey.value = ''
  copiedKey.value = row.key
  trackCopy(row.type, row.id)
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => { copiedKey.value = '' }, 2000)
}

const isMac = ref(false)
/** Ctrl/Cmd+C copies the open row, unless text is selected or the visitor is typing. */
function handleCopyShortcut(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.key !== 'c' || editModal.value) return
  if (window.getSelection()?.toString() || (e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
  const row = visible.value.find(r => r.key === openKey.value)
  if (!row) return
  e.preventDefault()
  void copyRow(row)
}

onMounted(() => {
  isMac.value = navigator.platform.toUpperCase().includes('MAC')
  window.addEventListener('keydown', handleCopyShortcut)
  watch(linkedKey, revealLinked, { immediate: true })
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleCopyShortcut)
  clearTimeout(copiedTimer)
})

// ─── Inline Edit ─────────────────────
const editModal = ref(false)
const editSaving = ref(false)
const editForm = reactive({ type: '' as '' | StringType, id: 0, addon: '', profile: '', name: '', className: '', spec: '', string: '' })

async function editRow(row: StringRow) {
  const text = await loadString(row)
  if (!text) {
    toast.add({ title: 'Could not load string', color: 'error' })
    return
  }
  const profile = Object.values(profileData.value?.data ?? {}).flat().find(p => p.id === row.id)?.profile ?? ''
  const spec = layoutData.value?.data?.find(l => l.id === row.id)?.spec ?? ''
  Object.assign(editForm, {
    type: row.type,
    id: row.id,
    addon: row.link.addon ?? '',
    profile: row.type === 'profile' ? profile : '',
    name: row.link.pack ?? '',
    className: row.link.className ?? '',
    spec: row.type === 'layout' ? spec : '',
    string: text,
  })
  editModal.value = true
}

async function saveEdit() {
  editSaving.value = true
  try {
    if (editForm.type === 'profile') {
      await apiFetch(`/api/v1/admin/profiles/${editForm.id}`, { method: 'PUT', body: { addon: editForm.addon, profile: editForm.profile, string: editForm.string } })
    } else if (editForm.type === 'wowup') {
      await apiFetch(`/api/v1/admin/wowup/${editForm.id}`, { method: 'PUT', body: { name: editForm.name, string: editForm.string } })
    } else if (editForm.type === 'layout') {
      await apiFetch(`/api/v1/admin/layouts/${editForm.id}`, { method: 'PUT', body: { className: editForm.className, spec: editForm.spec, importString: editForm.string } })
    }
    strings.value = { ...strings.value, [`${editForm.type}-${editForm.id}`]: editForm.string }
    if (editForm.type === 'profile') await refreshProfiles()
    else if (editForm.type === 'wowup') await refreshWowup()
    else if (editForm.type === 'layout') await refreshLayouts()
    editModal.value = false
  } catch { toast.add({ title: 'Error saving', color: 'error' }) }
  finally { editSaving.value = false }
}
</script>
