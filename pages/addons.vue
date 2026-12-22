<template>
  <div class="mg-page mg-container">
    <header class="mg-page__head">
      <h1 class="mg-h1">Addons</h1>
      <p class="mg-lead">
        Only EllesmereUI is required. If an addon on this list has a Magguu profile, MagguuUI applies it when the addon is installed. Missing addons are skipped.
        New here? Start with the <NuxtLink to="/guide" class="mg-link">installation guide</NuxtLink>.
      </p>
    </header>

    <div class="mg-page__body">
      <p v-if="error" class="mg-muted" role="status">The addon list could not be loaded. Reload the page to try again.</p>
      <p v-else-if="!groups.length" class="mg-muted" role="status">No addons are listed yet.</p>

      <section v-for="group in groups" :key="group.key" class="addon-group mg-split mg-split--wide" :aria-labelledby="`addons-${group.key}`">
        <div class="mg-split__side">
          <h2 :id="`addons-${group.key}`" class="mg-h2">{{ group.label }}</h2>
          <p class="addon-group__hint">{{ group.hint }}</p>
          <NuxtLink v-if="group.pack" :to="group.pack.to" class="mg-btn mg-btn--secondary addon-group__pack">{{ group.pack.label }}</NuxtLink>
        </div>

        <ul class="addon-list">
          <li v-for="addon in group.items" :key="addon.slug" class="addon-row">
            <img v-if="iconFor(addon.slug)" :src="iconFor(addon.slug)" alt="" width="44" height="44" class="addon-row__icon" loading="lazy" decoding="async" />
            <span v-else class="addon-row__icon addon-row__icon--letter" aria-hidden="true">{{ addon.name.charAt(0) }}</span>
            <div class="min-w-0">
              <h3 class="addon-row__name">{{ addon.name }}</h3>
              <p v-if="addon.text" class="addon-row__desc">{{ addon.text }}</p>
            </div>
            <div class="addon-row__links">
              <NuxtLink v-if="addon.profile" :to="addon.profile.href" class="mg-link" :aria-label="`${addon.profile.label} (${addon.name})`">{{ addon.profile.label }}</NuxtLink>
              <span v-else>No Magguu profile</span>
              <a :href="addon.url ?? undefined" target="_blank" rel="noopener noreferrer" class="mg-link" :aria-label="`${addon.name} on ${addon.source}`">
                {{ addon.source }}<UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/setup-addons.css'
import { addonCatalogText, addonProfileLink, addonSourceLabel } from '~/utils/addonCatalog'
import { ADDON_ICONS } from '~/utils/addonIcons'
import { addonThumbPath } from '~/utils/featureCardMeta'
import { addonGroupForSlug, addonGroupSubtitle } from '~/utils/addonChipMeta'
import type { AddonGroupKey } from '~/utils/addonChipMeta'

usePublicPageSeo({
  title: 'Addons',
  description: 'EllesmereUI is required. Every other addon MagguuUI can set up is optional, with a link to its CurseForge page.',
  path: '/addons',
})

interface Addon {
  slug: string
  name: string
  emoji: string | null
  description: string | null
  url: string | null
  sortOrder?: number
}

interface AddonsResponse {
  required: Addon[]
  core: Addon[]
  optional: Addon[]
  total: number
}

// Awaited on purpose: without it a client-side navigation to /addons renders the page with an empty list first and
// the footer, already on screen, jumps down when the data lands (soft-navigation CLS). SSR output is unchanged.
// Bounded (8 s): a slow API ends in the error note below instead of a navigation that never finishes. An empty list
// that was loaded fine has its own note.
const { data, error } = await useFetch<{ data: AddonsResponse }>('/api/v1/addons', { timeout: 8000 })

function iconFor(slug: string): string | undefined {
  return addonThumbPath(ADDON_ICONS[slug])
}

// Same grouping as the home page (utils/addonChipMeta.ts): Required, Starter pack, Optional.
const GROUP_HINTS: Partial<Record<AddonGroupKey, string>> = {
  required: 'MagguuUI runs inside EllesmereUI and does not load without it.',
  starter: 'Recommended for dungeons and raids. The WowUp pack also contains EllesmereUI and MagguuUI.',
  optional: 'Install the ones you want, or take all of them with the WowUp pack.',
}
// Pack keys are the stored names (utils/addonChipMeta.ts wowupLabel shows "Required" as Starter Addons).
const GROUP_PACKS: Partial<Record<AddonGroupKey, { label: string, to: string }>> = {
  starter: { label: 'Get the starter pack', to: '/strings?tab=wowup&pack=Required' },
  optional: { label: 'Get the optional pack', to: '/strings?tab=wowup&pack=Optional' },
}

const groups = computed(() => {
  const payload = data.value?.data
  const all = [
    ...(payload?.required ?? []).map(addon => ({ addon, category: 'required' as const })),
    ...(payload?.core ?? []).map(addon => ({ addon, category: 'core' as const })),
    ...(payload?.optional ?? []).map(addon => ({ addon, category: 'optional' as const })),
  ].filter(entry => entry.addon.url)
  const order: AddonGroupKey[] = ['required', 'starter', 'optional']
  return order
    .map(key => ({
      key,
      label: addonGroupSubtitle(key),
      hint: GROUP_HINTS[key] ?? '',
      pack: GROUP_PACKS[key],
      items: all
        .filter(entry => addonGroupForSlug(entry.addon.slug, entry.category) === key)
        .map(entry => entry.addon)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name))
        .map(addon => ({ ...addon, text: addonCatalogText(addon.description), profile: addonProfileLink(addon.slug), source: addonSourceLabel(addon.url) })),
    }))
    .filter(group => group.items.length > 0)
})
</script>
