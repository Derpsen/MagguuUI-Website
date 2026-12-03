<template>
  <article class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20" data-testid="forever-page">
    <p class="font-mono text-[11px] uppercase tracking-[0.16em] mb-3" :class="label">WoW Forever</p>
    <h1 class="mg-h1" :class="strong">MagguuUI on Forever</h1>
    <p class="mt-4 max-w-2xl text-base leading-relaxed" :class="muted">
      Forever is included in the MagguuUI package as the Camelot flavor. One download covers Retail and Forever; Forever keeps its own profiles and SavedVariables. Built on EllesmereUI.
    </p>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed" :class="muted" data-testid="forever-feature-line">
      Magguu Settings on Forever includes Smart Tab, class-colored keybinds, Boost, and BigWigs bar styles.
    </p>

    <div class="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14 items-start">
    <dl class="forever-specs divide-y text-sm" :class="divider">
      <div class="forever-spec py-3">
        <dt :class="faint">Game</dt>
        <dd :class="strong">
          World of Warcraft: Forever, live from 5 November 2026, 00:00 CET
          (<a href="https://news.blizzard.com/en-us/article/24315820/world-of-warcraft-forever-goes-live-globally-november-4" class="underline underline-offset-2" :class="link" rel="noopener" target="_blank">Blizzard</a>)
        </dd>
      </div>
      <div class="forever-spec py-3">
        <dt :class="faint">Package</dt>
        <dd :class="strong">Same MagguuUI zip as Retail (Camelot flavor)</dd>
      </div>
      <div class="forever-spec py-3">
        <dt :class="faint">Based on</dt>
        <dd :class="strong">EllesmereUI</dd>
      </div>
      <div class="forever-spec py-3" data-testid="forever-eui-requirement">
        <dt :class="faint">EllesmereUI</dt>
        <dd :class="strong">{{ EUI_MIN_VERSION }} or newer, currently tested with {{ EUI_TESTED_FOREVER }}</dd>
      </div>
      <div class="forever-spec py-3">
        <dt :class="faint">Client interface</dt>
        <dd :class="strong">{{ WOW_INTERFACE_FOREVER }}</dd>
      </div>
      <div class="forever-spec py-3">
        <dt :class="faint">In game</dt>
        <dd :class="strong"><code>/mui</code> or <code>/muif</code></dd>
      </div>
      <div class="forever-spec py-3">
        <dt :class="faint">Distribution</dt>
        <dd :class="strong">CurseForge, Wago, WoWInterface</dd>
      </div>
      <div class="forever-spec py-3" data-testid="forever-release-state">
        <dt :class="faint">Release</dt>
        <dd :class="strong">Ships with MagguuUI {{ currentAddonVersion }}</dd>
      </div>
    </dl>

    <div>
    <h2 class="font-mono text-[11px] uppercase tracking-[0.16em] mb-3" :class="label">Sections</h2>
    <ul class="divide-y text-sm" :class="divider">
      <li v-for="s in sections" :key="s.to" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
        <NuxtLink :to="s.to" class="font-medium" :class="link">{{ s.label }}</NuxtLink>
        <span :class="faint">{{ s.state }}</span>
      </li>
    </ul>
    </div>
    </div>

    <section class="mt-14 pt-10 border-t" :class="isDark ? 'border-white/10' : 'border-gray-200'" aria-labelledby="forever-next" data-testid="forever-next-step">
      <h2 id="forever-next" class="home-h2" :class="strong">Playing Retail today?</h2>
      <p class="mt-2 text-sm max-w-xl leading-relaxed" :class="muted">
        MagguuUI for Retail uses the same package. Get it now, or read what changed in the latest version.
      </p>
      <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <DownloadButtons primary label="Download MagguuUI" />
        <NuxtLink to="/changelog" class="text-sm font-medium underline underline-offset-4" :class="link">Retail changelog</NuxtLink>
      </div>
    </section>
  </article>
</template>

<script setup lang="ts">
import { CURRENT_ADDON_VERSION } from '~/utils/currentAddonVersion'
import { EUI_MIN_VERSION, EUI_TESTED_FOREVER, WOW_INTERFACE_FOREVER } from '~/utils/addonRequirements'
import { FOREVER_PACK_ADDONS } from '~/utils/foreverWowup'

const currentAddonVersion = CURRENT_ADDON_VERSION

const isDark = useIsDark()

usePublicPageSeo({
  title: 'MagguuUI on Forever',
  description: 'MagguuUI includes WoW Forever as the Camelot flavor in one package with Retail. Built on EllesmereUI.',
  path: '/forever',
})

const sections = [
  { to: '/forever/guide', label: 'Guide', state: 'Install into Forever' },
  { to: '/forever/download', label: 'Download', state: 'Same MagguuUI package' },
  { to: '/forever/strings', label: 'Strings', state: `WowUp packs, ${FOREVER_PACK_ADDONS.length} addons` },
]

const label = computed(() => isDark.value ? 'text-brand-300' : 'text-brand-700')
const link = computed(() => isDark.value ? 'text-brand-300 hover:text-white' : 'text-brand-700 hover:text-brand-900')
const muted = computed(() => isDark.value ? 'text-silver-400' : 'text-gray-600')
const faint = computed(() => isDark.value ? 'text-silver-400' : 'text-gray-600')
const strong = computed(() => isDark.value ? 'text-white' : 'text-gray-950')
const divider = computed(() => isDark.value ? 'divide-white/10 border-y border-white/10' : 'divide-gray-200 border-y border-gray-200')
</script>

<style scoped>
.forever-spec {
  display: grid;
  gap: 0.25rem;
}
.forever-spec dd { margin: 0; text-align: left; overflow-wrap: anywhere; }
@media (min-width: 640px) {
  .forever-spec {
    grid-template-columns: 9.5rem minmax(0, 1fr);
    column-gap: 1.25rem;
    align-items: start;
  }
}
</style>
