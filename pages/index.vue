<!--
  Home. Answers, in this order: what does it look like, is my class in it, how do I install it, what do I need, what is new.
  Copy comes from Admin > Content > Home with static fallbacks; versions, packs and layouts come from the API.
-->

<template>
  <div class="home">
    <div v-if="isLoggedIn" class="mg-container py-1 flex justify-end">
      <NuxtLink to="/admin/content/home" class="mg-btn mg-btn--ghost mg-btn--sm">Edit page</NuxtLink>
    </div>

    <HomeStage>
      <h1 class="mg-display home-title"><span class="sr-only">{{ content?.hero?.title || 'MagguuUI' }}: </span>{{ heroTitle2 }}</h1>
      <SafeHtml class="home-copy mg-lead" :html="content?.hero?.description || HOME_HERO_DESCRIPTION_DEFAULT" />
      <nav class="home-get" aria-label="Download MagguuUI" data-testid="download-buttons">
        <a
          v-for="(item, index) in downloads"
          :key="item.id"
          :href="item.href"
          target="_blank"
          rel="noopener noreferrer"
          :data-download="item.id"
          :class="index === 0 ? 'mg-btn mg-btn--primary mg-btn--lg' : 'mg-link'"
        >{{ index === 0 ? `Get it on ${item.label}` : item.label }}</a>
      </nav>
      <p class="home-fine" data-testid="home-trust-line"><span>{{ keepUnits(`${heroEyebrow}.`) }}</span> <span>{{ keepUnits(releaseLine) }}</span></p>
    </HomeStage>

    <HomeClasses />

    <section aria-labelledby="home-install" class="mg-container mg-section home-install">
      <div>
        <h2 id="home-install" class="mg-h2">You press one button</h2>
        <ol class="home-steps" data-testid="home-hero-steps">
          <li v-for="(step, index) in heroSteps" :key="index"><SafeHtml class="home-step" :html="step" /></li>
        </ol>
        <p class="mt-6 mg-muted">
          Install the latest EllesmereUI. MagguuUI is tested with {{ EUI_TESTED_RETAIL }} on WoW {{ WOW_PATCH_RETAIL }}.
          <NuxtLink to="/guide" class="mg-link" data-cta="hero-setup">Read the installation guide</NuxtLink>
        </p>
      </div>
      <!-- The whole screenshot opens in the lightbox; the page shows only the Setup window, with the button marked. -->
      <ScreenshotFrame
        class="home-setup"
        src="/screenshots/setup.jpg"
        sizes="(min-width: 1024px) 1700px, 210vw"
        alt="MagguuUI Setup in game, with the Apply Magguu profiles button marked."
        caption="Setup"
        description="MagguuUI Setup inside EllesmereUI, with Apply Magguu profiles."
        :width="2000"
        :height="1125"
      />
    </section>

    <section v-if="packs.length" aria-labelledby="home-addons" class="mg-container mg-section">
      <h2 id="home-addons" class="mg-h2">{{ content?.addons?.title || 'Only EllesmereUI is required' }}</h2>
      <p class="mt-2 mg-muted max-w-2xl">{{ content?.addons?.subtitle || 'Everything else is up to you. Copy a pack into WowUp to install the whole list at once.' }}</p>
      <div class="home-packs" data-testid="home-addon-list">
        <div v-for="pack in packs" :key="pack.key" class="home-pack">
          <div class="home-pack__head">
            <h3 class="mg-h3">{{ pack.title }}</h3>
            <button v-if="pack.id" type="button" class="mg-btn mg-btn--secondary" :class="{ 'is-copied': copiedPack === pack.key }" :aria-label="copiedPack === pack.key ? undefined : `Copy for WowUp: ${pack.title}`" @click="copyPack(pack.key, pack.id)">
              {{ copiedPack === pack.key ? 'Copied' : 'Copy for WowUp' }}
            </button>
          </div>
          <div class="home-pack__groups">
            <div v-for="group in pack.groups" :key="group.title">
              <h4>{{ group.title }}</h4>
              <ul>
                <li v-for="item in group.items" :key="item.key">
                  <NuxtLink :to="item.href" class="home-addon">
                    <img v-if="item.icon" :src="item.icon" alt="" width="28" height="28" loading="lazy" decoding="async">
                    <span v-else />
                    <span><span class="home-addon__name">{{ item.name }}</span> <span v-if="item.line" class="home-addon__line">{{ item.line }}</span></span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <p class="mt-6"><NuxtLink to="/addons" class="mg-link">All addons, with download links</NuxtLink></p>
      <span class="sr-only" role="status">{{ copiedPack ? 'WowUp pack copied' : '' }}</span>
    </section>

    <section aria-label="Features" class="mg-container mg-section">
      <h2 class="mg-h2">{{ content?.features_heading?.title || 'What is in it' }}</h2>
      <p class="mt-2 mg-muted max-w-2xl">{{ content?.features_heading?.subtitle || 'Everything lives inside the EllesmereUI options. There is no separate installer.' }}</p>
      <div class="home-features">
        <article v-for="(feature, index) in features" :key="index">
          <h3 class="mg-h3">{{ feature.title }}</h3>
          <SafeHtml class="home-feature" :html="feature.text" />
          <ul v-if="feature.addons.length" class="home-optional" aria-label="Optional Magguu profiles">
            <li v-for="addon in feature.addons" :key="addon.name">{{ addon.name }}</li>
          </ul>
        </article>
      </div>
    </section>

    <section v-if="latest?.notes.length" aria-labelledby="home-latest" class="mg-container mg-section">
      <div class="mg-split mg-split--wide">
        <div>
          <h2 id="home-latest" class="mg-h2">New in {{ latest.version }}</h2>
          <p v-if="latest.date" class="mt-2 mg-muted">{{ latest.date }}</p>
          <p class="mt-1"><NuxtLink to="/changelog" class="mg-link">All releases</NuxtLink></p>
        </div>
        <ul class="home-notes">
          <li v-for="(note, index) in latest.notes" :key="index">
            <h3 v-if="note.title" class="mg-h3">{{ note.title }}</h3>
            <p>{{ note.client ? `${note.text} ${note.client} only.` : note.text }}</p>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { isPrivateRepoUrl } from '~/utils/privateRepoLinks'
import { trackCopy } from '~/utils/beacon'
import { copyTextToClipboard } from '~/utils/clipboard'
import { EUI_TESTED_RETAIL, WOW_PATCH_RETAIL } from '~/utils/addonRequirements'
import { buildPublicUrl } from '~/utils/publicSite'
import {
  PROFILE_KEY_BY_SLUG,
  addonGroupForSlug,
  addonOneLiner,
  changelogPreviewBullets,
  profileHrefForSlug,
} from '~/utils/addonChipMeta'
import { addonThumbPath, splitFeatureAddons } from '~/utils/featureCardMeta'
import { ADDON_ICONS, addonIconForName } from '~/utils/addonIcons'
import { HOME_HERO_DESCRIPTION_DEFAULT, HOME_HERO_EXTRA_DEFAULTS, HOME_HERO_TITLE2_DEFAULT } from '~/utils/pageCopyDefaults'
import { patchFromChangelog, retailDownloadLinks } from '~/utils/downloadLinks'

const { isLoggedIn } = useAuth()
const siteSettings = usePublicSiteSettings()
const homeMetaTitle = computed(() => siteSettings.value.meta_title || 'MagguuUI — Ellesmere setup')
const homeMetaDescription = computed(() => siteSettings.value.meta_description || 'Native overhaul for EllesmereUI, designed for 4K. Download EllesmereUI and MagguuUI from CurseForge, Wago or WoWInterface, open /mui, and run Apply Magguu profiles.')
const homeOgImage = computed(() => siteSettings.value.og_image_url || buildPublicUrl('/logo.png'))
const homeCanonical = buildPublicUrl('/')
const homeSiteName = computed(() => siteSettings.value.site_name || 'MagguuUI')

useHead({
  link: [
    { rel: 'canonical', href: homeCanonical },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () => JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: siteSettings.value.site_name || 'MagguuUI',
          url: homeCanonical,
          description: homeMetaDescription.value,
          image: homeOgImage.value,
          applicationCategory: 'GameApplication',
          operatingSystem: 'Web',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'EUR',
          },
          author: {
            '@type': 'Organization',
            name: siteSettings.value.site_name || 'MagguuUI',
            url: homeCanonical,
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteSettings.value.site_name || 'MagguuUI',
          url: homeCanonical,
          description: homeMetaDescription.value,
          publisher: {
            '@type': 'Organization',
            name: siteSettings.value.site_name || 'MagguuUI',
            url: homeCanonical,
            logo: {
              '@type': 'ImageObject',
              url: buildPublicUrl('/logo.png'),
            },
            ...(siteSettings.value.github_url && !isPrivateRepoUrl(siteSettings.value.github_url) ? { sameAs: [siteSettings.value.github_url] } : {}),
          },
        },
      ]),
    },
  ],
})

useSeoMeta({
  title: () => homeMetaTitle.value,
  description: () => homeMetaDescription.value,
  ogTitle: () => homeMetaTitle.value,
  ogDescription: () => homeMetaDescription.value,
  ogSiteName: () => homeSiteName.value,
  ogUrl: homeCanonical,
  ogImage: () => siteSettings.value.og_image_url || undefined,
  ogImageWidth: () => siteSettings.value.og_image_url ? 1200 : undefined,
  ogImageHeight: () => siteSettings.value.og_image_url ? 630 : undefined,
  ogImageType: () => siteSettings.value.og_image_url ? 'image/png' : undefined,
  twitterCard: 'summary_large_image',
  twitterTitle: () => homeMetaTitle.value,
  twitterDescription: () => homeMetaDescription.value,
  twitterImage: () => siteSettings.value.og_image_url || undefined,
})

if (!siteSettings.value.og_image_url) {
  defineOgImage('MagguuOg', { description: homeMetaDescription.value })
}

interface HomeContent {
  hero?: { badge?: string, title?: string, title2?: string, description?: string, [k: string]: unknown }
  features?: Record<string, string>
  features_heading?: { title?: string, subtitle?: string }
  addons?: { title?: string, subtitle?: string }
  [k: string]: unknown
}

interface PublicAddonChip {
  slug: string
  name: string
  category: 'required' | 'core' | 'optional'
  emoji: string | null
  description?: string | null
}

interface AddonsPayload {
  required: PublicAddonChip[]
  core: PublicAddonChip[]
  optional: PublicAddonChip[]
}

const FEATURE_DEFAULTS = [
  { title: 'Native Ellesmere setup', text: 'Two sidebar rows: Options (Setup, Skinning, QoL) and Changelog. Gold <strong>Apply Magguu profiles</strong>, Magguu Settings, Load profiles, required and optional imports, and WowUp copy strings live on Setup. Open with <code>/mui</code>. Tools via <code>/mui tools</code> or five clicks on the EllesmereUI banner at the top of the options.' },
  { title: 'Current Retail layouts', text: 'Ellesmere profile <strong>MagguuUI</strong> at scale <strong>0.58</strong> with a fixed tooltip. Class layouts import as <strong>Magguu - Class Spec</strong>. Optional Magguu profiles for BigWigs, Northern Sky, EXBoss, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack, and Smart Reminders.' },
  { title: 'Skinning and QoL included', text: '<ul><li><strong>Names &amp; colors</strong> — two-tone unit, party, and raid names (default + class color); class-colored keybind modifiers</li><li><strong>QoL</strong> — Death Release, Co-Tank, Stealth/Stance, Spell Alerts, party and raid item level (2P/4P)</li><li><strong>Smart Tab</strong>, <strong>Quick Focus</strong>, audio device switcher, <strong>Boiling Point</strong>, <strong>Targeted Spell Bars</strong></li><li>Services stay untouched</li></ul>' },
] as const

const { data: contentData } = useFetch<{ data: HomeContent }>('/api/v1/content/home')
const { data: addonsData } = useFetch<{ data: AddonsPayload }>('/api/v1/addons')

const content = computed(() => contentData.value?.data)
const heroEyebrow = computed(() => (content.value?.hero?.eyebrow as string | undefined)?.trim() || HOME_HERO_EXTRA_DEFAULTS.eyebrow)
const heroSteps = computed(() => ([1, 2, 3] as const).map((n) => {
  const key = `step_${n}` as const
  const stored = content.value?.hero?.[key]
  return typeof stored === 'string' && stored.trim() ? stored : HOME_HERO_EXTRA_DEFAULTS[key]
}))
const heroTitle2 = computed(() => {
  const raw = content.value?.hero?.title2
  return (typeof raw === 'string' && raw.trim()) || HOME_HERO_TITLE2_DEFAULT
})

/** CurseForge is the one gold button, the other two are links next to it. */
const downloads = computed(() => retailDownloadLinks(siteSettings.value.curseforge_url))

interface HomeAddon { key: string, name: string, line: string, href: string, icon?: string, starter: boolean, profile: boolean }
const addons = computed<HomeAddon[]>(() => {
  const data = addonsData.value?.data
  if (!data) return []
  return [...(data.required ?? []), ...(data.core ?? []), ...(data.optional ?? [])].map((addon) => {
    const group = addonGroupForSlug(addon.slug, addon.category)
    return {
      key: addon.slug,
      name: addon.name,
      line: group === 'required' ? 'Required' : addonOneLiner(addon.description),
      href: profileHrefForSlug(addon.slug),
      icon: addonThumbPath(ADDON_ICONS[addon.slug] ?? addonIconForName(addon.name)),
      starter: group !== 'optional',
      profile: addon.slug in PROFILE_KEY_BY_SLUG,
    }
  })
})

/** The two WowUp packs with their addons, split by whether Apply Magguu profiles sets the addon up. */
const { data: wowupData } = useFetch<{ data: Record<string, { id: number }> }>('/api/v1/wowup?view=meta')
/** MagguuUI is in the starter pack but, being this addon, not a row of the addon catalogue. */
const SELF: HomeAddon = { key: 'magguuui', name: 'MagguuUI', line: 'This addon', href: '/guide', icon: addonThumbPath(ADDON_ICONS.magguuui), starter: true, profile: false }
const packs = computed(() => [
  { key: 'Required', title: 'Starter pack', items: addons.value.length ? [...addons.value.filter(a => a.starter), SELF] : [] },
  { key: 'Optional', title: 'Optional pack', items: addons.value.filter(a => !a.starter) },
].map(pack => ({
  ...pack,
  id: wowupData.value?.data?.[pack.key]?.id ?? null,
  groups: [
    { title: 'MagguuUI sets these up for you', items: pack.items.filter(a => a.profile) },
    { title: 'Also in the pack', items: pack.items.filter(a => !a.profile) },
  ].filter(group => group.items.length),
})).filter(pack => pack.items.length))

const toast = useToast()
const copiedPack = ref('')
let packTimer: ReturnType<typeof setTimeout> | undefined
async function copyPack(key: string, id: number) {
  let text = ''
  try {
    text = (await $fetch<{ data?: { string?: string } }>(`/api/v1/wowup/${id}`)).data?.string ?? ''
  } catch { /* reported below */ }
  if (!text || !(await copyTextToClipboard(text))) {
    toast.add({ title: 'Could not copy. Open Import Strings and copy the pack there.', color: 'error' })
    return
  }
  copiedPack.value = key
  trackCopy('wowup', id)
  clearTimeout(packTimer)
  packTimer = setTimeout(() => { copiedPack.value = '' }, 2000)
}
onBeforeUnmount(() => clearTimeout(packTimer))

const { data: changelogListData } = useFetch<{ data: Array<{ version: string, content: string, publishedAt: string | number | null }> }>('/api/v1/changelogs')
const latest = computed(() => {
  const entry = changelogListData.value?.data?.[0]
  if (!entry?.version) return null
  return {
    version: entry.version.replace(/^v(?=\d)/i, ''),
    date: entry.publishedAt ? new Date(entry.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '',
    patch: patchFromChangelog(entry.content),
    /** "Retail - DoT Coverage for every DoT class: a count ..." becomes title, text and client. */
    notes: changelogPreviewBullets(entry.content || '', 3).map((line) => {
      const client = line.match(/^(Retail|WoW Forever)\s+-\s+/)?.[1] ?? ''
      const text = client ? line.replace(/^[^-]+-\s+/, '') : line
      const cut = text.indexOf(': ')
      if (cut < 1 || cut > 60) return { client, title: '', text }
      const rest = text.slice(cut + 2)
      return { client, title: text.slice(0, cut), text: rest.charAt(0).toUpperCase() + rest.slice(1) }
    }),
  }
})

/** Version, date and patch of the newest release: only what the changelog says. */
/** No-break spaces inside "3 December 2026", "for WoW 12.1.7" and "WoW Forever". Not after "Version": a phone needs that break to stay at two lines. */
function keepUnits(text: string): string {
  return text
    .replace(/(\d{1,2}) (\p{L}+) (\d{4})/gu, '$1\u00A0$2\u00A0$3')
    .replace(/\b(for|WoW) (?=WoW|Retail|Forever|\d)/g, '$1\u00A0')
}
const releaseLine = computed(() => {
  if (!latest.value) return ''
  const parts = [`Version ${latest.value.version}`]
  if (latest.value.date) parts.push(latest.value.date)
  if (latest.value.patch) parts.push(`ready for ${latest.value.patch}`)
  return `${parts.join(', ')}.`
})

const features = computed(() => [1, 2, 3].map((n) => {
  const fallback = FEATURE_DEFAULTS[n - 1]!
  const { html, addons: chips } = splitFeatureAddons(content.value?.features?.[`feature_${n}_text`] || fallback.text)
  return {
    title: content.value?.features?.[`feature_${n}_title`] || fallback.title,
    text: html,
    addons: chips,
  }
}))
</script>

<style scoped>
/* Home. Tokens only; the only motion is the camera in HomeStage.vue. */
.home-title { max-width: 12em; }
.home-copy { margin-top: 1.125rem; max-width: 34rem; }
.home-get { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; margin-top: 1.5rem; }
.home-get .mg-link { display: inline-flex; align-items: center; min-height: 2.75rem; color: var(--mg-fg); }
@media (max-width: 479px) { .home-get .mg-btn { flex: 1 1 100%; } }
.home-fine { margin-top: 0.875rem; font-size: var(--mg-fs-small); color: var(--mg-fg-muted); text-wrap: balance; }
/* One sentence per line when both do not fit in one. Narrower than this the second would need a third line and push the bar down. */
@media (min-width: 480px) { .home-fine span { display: inline-block; } }

.home-install { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem clamp(2rem, 5vw, 5.5rem); align-items: center; }
@media (min-width: 1024px) { .home-install { grid-template-columns: minmax(19rem, 1fr) minmax(0, 1.75fr); } }
.home-steps { display: grid; gap: 1.125rem; margin-top: 1.75rem; counter-reset: step; }
.home-steps li { display: grid; grid-template-columns: 2.25rem minmax(0, 1fr); align-items: baseline; font-size: var(--mg-fs-lead); line-height: 1.45; counter-increment: step; }
.home-steps li::before { content: counter(step); font-size: 1.5rem; font-weight: 800; color: var(--mg-fg-subtle); }
/* The 948 x 690 px Setup window inside the 2000 x 1125 px screenshot, starting at 526 / 217. */
.home-setup :deep(.shot-trigger) { position: relative; overflow: hidden; aspect-ratio: 948 / 690; border-radius: var(--mg-r-md); }
.home-setup :deep(img) { position: absolute; top: -31.45%; left: -55.49%; width: 210.97%; max-width: none; height: auto; border: 0; border-radius: 0; }
.home-setup :deep(.shot-trigger)::after { content: ''; position: absolute; top: 36.4%; left: 61.9%; width: 34.2%; height: 4.6%; border-radius: 2px; box-shadow: 0 0 0 3px var(--mg-accent); }
.home-setup :deep(figcaption) { display: none; }

.home-packs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.75rem clamp(2rem, 5vw, 5rem); margin-top: 2rem; }
@media (min-width: 1024px) { .home-packs { grid-template-columns: minmax(0, 1fr) minmax(0, 1.62fr); } .home-pack:nth-child(2) .home-pack__groups { grid-template-columns: 1fr 1fr; } }
.home-pack__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; padding-bottom: 0.875rem; border-bottom: 1px solid var(--mg-line); }
.home-pack__groups { display: grid; gap: 0 3rem; align-items: start; }
.home-pack__groups h4 { margin-top: 1.125rem; font-weight: 600; color: var(--mg-fg-muted); }
.home-addon { display: grid; grid-template-columns: 1.75rem minmax(0, 1fr); gap: 0.875rem; align-items: center; min-height: 2.75rem; padding-block: 0.375rem; line-height: 1.3; }
.home-addon img { width: 1.75rem; height: 1.75rem; border-radius: var(--mg-r-md); }
.home-addon__name { font-weight: 600; color: var(--mg-fg); }
.home-addon__line { color: var(--mg-fg-muted); }
.home-addon:hover .home-addon__name { text-decoration: underline; text-underline-offset: 0.2em; }

.home-features { display: grid; gap: 2.25rem clamp(2rem, 4vw, 4rem); margin-top: 2rem; }
@media (min-width: 1024px) { .home-features { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.home-feature { margin-top: 0.625rem; color: var(--mg-fg-muted); }
.home-feature :deep(:is(li, p) + :is(li, p)) { margin-top: 0.5rem; }
.home-feature :deep(strong) { font-weight: 600; color: var(--mg-fg); }
.home-feature :deep(code),
.home-step :deep(code),
.home-copy :deep(code) { padding: 0.1em 0.4em; border-radius: var(--mg-r-sm); background: var(--mg-surface-3); font-family: var(--font-mono); font-size: 0.9em; color: var(--mg-fg); }
.home-step :deep(p) { display: inline; }
.home-optional { display: flex; flex-wrap: wrap; gap: 0.125rem 0.375rem; margin-top: 0.75rem; color: var(--mg-fg-muted); }
.home-optional li:not(:last-child)::after { content: ','; }

.home-notes { display: grid; gap: 1.5rem; max-width: var(--mg-container-narrow); font-size: var(--mg-fs-lead); line-height: 1.5; text-wrap: pretty; }
.home-notes p { color: var(--mg-fg-muted); }
</style>
