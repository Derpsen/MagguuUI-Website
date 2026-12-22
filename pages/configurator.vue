<!-- Profile configurator: choose addons on the left, see packs, install list and profile strings for them on the right. -->
<template>
  <div class="mg-page mg-container">
    <PublicSetupNav />

    <header class="mg-page__head">
      <h1 class="mg-h1">Profile configurator</h1>
      <p class="mg-lead">
        Pick the addons you want. You get the WowUp packs, an install list and the Magguu profile strings for exactly those addons.
      </p>
    </header>

    <div class="mg-page__body cfg">
      <!-- ═══ Choose ═══ -->
      <form class="cfg-choose" aria-label="Choose addons" @submit.prevent>
        <div class="cfg-presets" role="group" aria-label="Quick pick" data-testid="cfg-presets">
          <button v-for="preset in PRESETS" :key="preset.key" type="button" class="mg-btn mg-btn--secondary cfg-preset" :aria-pressed="isPreset(preset.key)" @click="applyPreset(preset.key)">
            {{ preset.label }}
          </button>
        </div>

        <fieldset v-for="group in groups" :key="group.key" class="cfg-group">
          <legend class="mg-kicker">{{ group.title }}</legend>
          <ul class="cfg-addons">
            <li v-for="addon in group.items" :key="addon.slug">
              <label class="cfg-addon" :class="{ 'is-fixed': addon.slug === REQUIRED_SLUG }">
                <input
                  type="checkbox"
                  :name="`addon-${addon.slug}`"
                  :value="addon.slug"
                  :checked="selection.addons.includes(addon.slug)"
                  :disabled="addon.slug === REQUIRED_SLUG"
                  :aria-labelledby="`cfg-name-${addon.slug}`"
                  :aria-describedby="`cfg-hint-${addon.slug}`"
                  @change="onAddon(addon.slug, ($event.target as HTMLInputElement).checked)"
                >
                <img v-if="addonIcon(addon)" :src="addonIcon(addon)" alt="" width="32" height="32" loading="lazy" decoding="async">
                <span v-else class="string-row__img--none" aria-hidden="true">{{ addon.name.slice(0, 1) }}</span>
                <span class="cfg-addon__text">
                  <b :id="`cfg-name-${addon.slug}`">{{ addon.name }}</b>
                  <span :id="`cfg-hint-${addon.slug}`" class="cfg-addon__hint">{{ addonHint(addon) }}</span>
                </span>
              </label>
              <fieldset v-if="selection.addons.includes(addon.slug) && addon.profiles.length > 1" class="cfg-profiles">
                <legend class="sr-only">Profiles for {{ addon.name }}</legend>
                <label v-for="p in addon.profiles" :key="p.id" class="cfg-profile">
                  <input
                    type="checkbox"
                    :name="`profile-${addon.slug}`"
                    :value="p.name"
                    :checked="!selection.exclude.includes(`${addon.slug}:${p.name}`)"
                    @change="onProfile(addon.slug, p.name, ($event.target as HTMLInputElement).checked)"
                  >
                  <span>{{ p.name }}</span>
                </label>
              </fieldset>
            </li>
          </ul>
        </fieldset>

        <!-- Below lg the result sits under the list: this keeps the count in view and leads there. -->
        <p class="cfg-jump">
          <span>{{ summary }}</span>
          <a href="#cfg-result" class="mg-link">Show result</a>
        </p>
      </form>

      <!-- ═══ Result ═══ -->
      <section class="mg-card cfg-result" aria-labelledby="cfg-result" data-testid="cfg-result">
        <div class="cfg-result__head">
          <div>
            <h2 id="cfg-result" class="mg-h2">Your setup</h2>
            <p class="mg-muted" aria-live="polite">{{ summary }}</p>
          </div>
          <StringCopyButton text="Copy link" label="Copy link to this selection" :copied="copiedKey === 'link'" @copy="copyLink" />
        </div>

        <section aria-labelledby="cfg-install">
          <h3 id="cfg-install" class="mg-h3">1. Install the addons</h3>
          <ul class="cfg-rows">
            <li v-for="entry in output.packs" :key="entry.pack.key" class="cfg-row" :data-testid="`cfg-pack-${entry.pack.key}`">
              <div>
                <p class="cfg-row__name">WowUp pack: {{ entry.pack.label }}</p>
                <p class="cfg-row__meta">
                  Covers {{ entry.covers.join(', ') }}.
                  <template v-if="entry.extras.length">Also installs {{ entry.extras.join(', ') }}.</template>
                </p>
              </div>
              <StringCopyButton
                text="Copy"
                :copied="copiedKey === `pack-${entry.pack.id}`"
                :label="`Copy string: WowUp pack ${entry.pack.label}`"
                @copy="copyRemote(`pack-${entry.pack.id}`, `/api/v1/wowup/${entry.pack.id}`, { type: 'wowup', id: entry.pack.id })"
              />
            </li>
            <li class="cfg-row">
              <div>
                <p class="cfg-row__name">Only your picks, as a list</p>
                <p class="cfg-row__meta" data-testid="cfg-addon-list">
                  <template v-for="(a, i) in output.selected" :key="a.slug"><template v-if="i">, </template><a v-if="a.url" :href="a.url" target="_blank" rel="noopener noreferrer" class="mg-link">{{ a.name }}<span class="sr-only"> (opens in a new tab)</span></a><span v-else>{{ a.name }}</span></template>
                </p>
              </div>
              <StringCopyButton text="Copy list" label="Copy list: addons to install" :copied="copiedKey === 'list'" @copy="copyText('list', output.addonList.join('\n'))" />
            </li>
          </ul>
          <p v-if="output.packs.length" class="cfg-note">Paste a pack into WowUp. It installs everything in the pack, not only your picks. MagguuUI does not install addons.</p>
          <p v-else class="cfg-note" data-testid="cfg-no-packs">No WowUp pack is published for your picks right now. Use the list.</p>
          <p v-if="output.packs.length && output.outsidePacks.length" class="cfg-note">
            Not in a WowUp pack: {{ output.outsidePacks.join(', ') }}. Install {{ output.outsidePacks.length === 1 ? 'it' : 'them' }} from the link in the list.
          </p>
        </section>

        <section aria-labelledby="cfg-ingame-title">
          <h3 id="cfg-ingame-title" class="mg-h3">2. Apply the profiles in game</h3>
          <div class="cfg-text" data-testid="cfg-ingame">
            <p>
              Type <code class="mg-code">/mui</code> and press <strong>Apply Magguu profiles</strong>. It sets up every Magguu profile for the addons
              you have installed. You cannot pick modules there, so your choice on this page does not change what it applies.
            </p>
            <p v-if="output.applyOnly.length">Setup has no single-import button for {{ output.applyOnly.join(', ') }}. Apply Magguu profiles covers them.</p>
          </div>
        </section>

        <section aria-labelledby="cfg-strings">
          <h3 id="cfg-strings" class="mg-h3">Or import single profiles</h3>
          <ul v-if="output.profiles.length" class="cfg-rows" data-testid="cfg-profiles">
            <li v-for="entry in output.profiles" :key="entry.addon.slug" :data-testid="`cfg-profile-${entry.addon.slug}`">
              <div v-for="p in entry.profiles" :key="p.id" class="cfg-row">
                <div>
                  <p class="cfg-row__name">{{ entry.addon.name }}</p>
                  <p class="cfg-row__meta">{{ p.name }} · {{ entry.addon.singleImport ? 'Single import in Setup' : 'No single import button' }}</p>
                </div>
                <StringCopyButton
                  text="Copy"
                  :copied="copiedKey === `profile-${p.id}`"
                  :label="`Copy string: ${entry.addon.name}, ${p.name}`"
                  @copy="copyRemote(`profile-${p.id}`, `/api/v1/profiles/${p.id}`, { type: 'profile', id: p.id })"
                />
              </div>
            </li>
          </ul>
          <p v-else class="cfg-note" data-testid="cfg-no-profiles">None of your picks has a published Magguu profile.</p>
          <p v-if="output.noProfile.length" class="cfg-note" data-testid="cfg-no-profile-note">Install only, without a Magguu profile: {{ output.noProfile.join(', ') }}.</p>
          <p class="cfg-note">Cooldown layouts for your class are separate, under <NuxtLink to="/strings" class="mg-link">Import Strings</NuxtLink>.</p>
        </section>

        <p class="cfg-note cfg-privacy">
          Your choice lives in the page address, so you can bookmark or share it. It is not stored or sent anywhere. Copy clicks on
          import strings are counted anonymously (no cookies, no personal data), see <NuxtLink to="/privacy" class="mg-link">Privacy</NuxtLink>.
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/setup-strings.css'
import { addonIconForName } from '~/utils/addonIcons'
import { addonThumbPath } from '~/utils/featureCardMeta'
import { trackCopy } from '~/utils/beacon'
import { copyTextToClipboard } from '~/utils/clipboard'
import {
  REQUIRED_SLUG, buildOutput, parseSelection, presetSelection, selectionToQuery, toggleAddon, toggleProfile,
  type ConfiguratorAddon, type ConfiguratorData, type Selection,
} from '~/utils/configurator'

const route = useRoute()
const router = useRouter()
const toast = useToast()

usePublicPageSeo({
  title: 'Profile configurator',
  description: 'Choose the addons you want and get the matching WowUp collections, an install list and the Magguu profile strings. The selection lives in the link.',
  path: '/configurator',
})

const { data: raw } = await useFetch<{ data: ConfiguratorData }>('/api/v1/configurator')
const EMPTY: ConfiguratorData = { addons: [], packs: [] }
// Always the same tree on SSR and client (no Loading/grid v-if swap). Empty catalogue until payload arrives.
const data = computed(() => raw.value?.data ?? EMPTY)
// The address is the single source of truth: SSR, reload and shared links render the same state.
const selection = computed<Selection>(() => parseSelection(route.query, data.value))
const output = computed(() => buildOutput(data.value, selection.value))

function update(next: Selection) {
  void router.replace({ query: selectionToQuery(next, data.value) })
}
const onAddon = (slug: string, on: boolean) => update(toggleAddon(selection.value, slug, on))
const onProfile = (slug: string, name: string, on: boolean) => update(toggleProfile(selection.value, slug, name, on))
const applyPreset = (preset: 'starter' | 'all' | 'required') => update(presetSelection(data.value, preset))

const groups = computed(() => [
  { key: 'required', title: 'Required', items: data.value.addons.filter(a => a.slug === REQUIRED_SLUG) },
  { key: 'starter', title: 'In the Starter pack', items: data.value.addons.filter(a => a.slug !== REQUIRED_SLUG && a.pack === 'starter') },
  { key: 'optional', title: 'In the Optional pack', items: data.value.addons.filter(a => a.slug !== REQUIRED_SLUG && a.pack === 'optional') },
  { key: 'other', title: 'Not in a WowUp pack', items: data.value.addons.filter(a => a.slug !== REQUIRED_SLUG && !a.pack) },
].filter(g => g.items.length))

const PRESETS = [
  { key: 'required', label: 'EllesmereUI only' },
  { key: 'starter', label: 'Starter pack' },
  { key: 'all', label: 'Everything' },
] as const
const sorted = (list: string[]) => [...list].sort().join()
/** True when the current choice is exactly this quick pick. */
function isPreset(preset: 'starter' | 'all' | 'required') {
  return !selection.value.exclude.length && sorted(selection.value.addons) === sorted(presetSelection(data.value, preset).addons)
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`
const addonIcon = (addon: ConfiguratorAddon) => addonThumbPath(addonIconForName(addon.name))
const addonHint = (addon: ConfiguratorAddon) => addon.profiles.length ? count(addon.profiles.length, 'Magguu profile') : 'No Magguu profile'
const summary = computed(() => `${count(output.value.selected.length, 'addon')}, ${count(output.value.profiles.reduce((n, p) => n + p.profiles.length, 0), 'profile')}`)

// ─── Copy (strings are fetched one at a time on click, like Import Strings) ───
const copiedKey = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
async function finishCopy(key: string, text: string) {
  if (!(await copyTextToClipboard(text))) {
    toast.add({ title: 'Could not copy. Select the text and copy it manually.', color: 'error' })
    return
  }
  copiedKey.value = key
  clearTimeout(timer)
  timer = setTimeout(() => { copiedKey.value = '' }, 2000)
}
async function copyText(key: string, text: string) { await finishCopy(key, text) }
async function copyRemote(key: string, url: string, target?: { type: 'profile' | 'wowup', id: number }) {
  try {
    const res = await $fetch<{ data?: { string?: string } }>(url)
    const text = res.data?.string
    if (!text) throw new Error('empty')
    await finishCopy(key, text)
    if (target) trackCopy(target.type, target.id)
  } catch {
    toast.add({ title: 'Could not copy', color: 'error' })
  }
}
const copyLink = () => finishCopy('link', window.location.href)
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.cfg { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem clamp(2rem, 4vw, 4rem); align-items: start; }
.cfg-choose { display: grid; gap: 1.5rem; min-width: 0; }
.cfg-presets { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.cfg-preset[aria-pressed='true'] { border-color: var(--mg-fg); background: var(--mg-surface-3); }
.cfg-group { min-width: 0; }
.cfg-addons { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); column-gap: 2rem; margin-top: 0.375rem; border-top: 1px solid var(--mg-line); }
.cfg-addons > li { border-bottom: 1px solid var(--mg-line); }
.cfg-addon { display: flex; align-items: center; gap: 0.75rem; min-height: 3.5rem; padding-block: 0.375rem; cursor: pointer; }
.cfg-addon.is-fixed { cursor: default; }
.cfg-addon :is(img, .string-row__img--none) { flex: none; width: 2rem; height: 2rem; border-radius: var(--mg-r-md); }
.cfg input { flex: none; width: 1.25rem; height: 1.25rem; accent-color: var(--mg-accent-text); }
.cfg-addon__text { min-width: 0; line-height: 1.3; }
.cfg-addon__text b { display: block; font-weight: 600; }
.cfg-addon__hint { font-size: var(--mg-fs-micro); color: var(--mg-fg-muted); }
.cfg-profiles { display: flex; flex-wrap: wrap; gap: 0 1.25rem; padding: 0 0 0.375rem 2rem; }
.cfg-profile { display: inline-flex; align-items: center; gap: 0.625rem; min-height: 2.75rem; font-size: var(--mg-fs-small); cursor: pointer; }
.cfg-jump { position: sticky; bottom: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 3.25rem; background: var(--mg-bg); border-top: 1px solid var(--mg-line-strong); font-weight: 600; }
.cfg-jump a { display: inline-flex; align-items: center; min-height: 2.75rem; }

.cfg-result { display: grid; gap: 2rem; min-width: 0; padding: 1.25rem; }
.cfg-result__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; }
.cfg-result h2 { scroll-margin-top: calc(var(--mg-header-h) + 1.5rem); }
.cfg-rows { margin-top: 0.5rem; }
.cfg-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0.75rem 1rem; padding-block: 0.625rem; border-bottom: 1px solid var(--mg-line-strong); }
.cfg-row__name { font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
.cfg-row__meta { font-size: var(--mg-fs-small); line-height: 1.45; color: var(--mg-fg-muted); }
.cfg-row :deep(.mg-btn) { min-width: 6.5rem; }
.cfg-text { display: grid; gap: 0.75rem; margin-top: 0.5rem; }
.cfg-note { margin-top: 0.75rem; font-size: var(--mg-fs-small); line-height: 1.5; color: var(--mg-fg-muted); }
.cfg-privacy { margin-top: 0; }
@media (min-width: 640px) { .cfg-result { padding: 1.75rem; } }
@media (min-width: 1024px) {
  .cfg { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
  .cfg-jump { display: none; }
  .cfg-result { position: sticky; top: calc(var(--mg-header-h) + 1.5rem); }
}
/* The list only sticks where all of it fits on the screen. */
@media (min-width: 1280px) and (min-height: 62rem) { .cfg-choose { position: sticky; top: calc(var(--mg-header-h) + 1.5rem); } }
</style>
