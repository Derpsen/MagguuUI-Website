<template>
  <article class="mg-page mg-container" data-testid="forever-download-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">Download for Forever</h1>
      <p class="mg-lead" data-testid="forever-download-copy">
        WoW Forever is part of the normal MagguuUI package. There is no separate Forever file, so take the same download as for Retail.
      </p>
    </header>

    <div class="mg-page__body">
      <ul class="download-list">
        <li>
          <div>
            <h2 class="mg-h3">MagguuUI {{ CURRENT_ADDON_VERSION }}</h2>
            <p class="mg-muted">For WoW Forever and Retail.</p>
          </div>
          <DownloadButtons primary />
        </li>
        <li>
          <div>
            <h2 class="mg-h3">EllesmereUI</h2>
            <p class="mg-muted">Required. {{ EUI_MIN_VERSION }} or newer, currently tested on Forever with {{ EUI_TESTED_FOREVER }}.</p>
          </div>
          <a :href="ELLESMEREUI_URL" target="_blank" rel="noopener noreferrer" class="mg-btn mg-btn--secondary">
            CurseForge
            <UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4 opacity-70" aria-hidden="true" />
          </a>
        </li>
        <li>
          <div>
            <h2 class="mg-h3">More addons with WowUp</h2>
            <p class="mg-muted">{{ FOREVER_STARTER_ADDONS.length }} addons in the starter pack, {{ FOREVER_OPTIONAL_ADDONS.length }} optional ones.</p>
          </div>
          <NuxtLink to="/forever/strings" class="mg-btn mg-btn--secondary">Forever packs</NuxtLink>
        </li>
      </ul>

      <section class="mt-12" aria-labelledby="forever-where">
        <h2 id="forever-where" class="mg-h2">Where it goes</h2>
        <div class="mg-prose mt-4">
          <p>In WowUp, select your WoW Forever installation before you install. If you unpack the file yourself, this is the folder:</p>
          <p><code class="download-path">World of Warcraft\<wbr>_forever_\<wbr>Interface\<wbr>AddOns</code></p>
          <p>Then follow the <NuxtLink to="/forever/guide">Forever guide</NuxtLink> to apply the profiles.</p>
        </div>
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
import { EUI_MIN_VERSION, EUI_TESTED_FOREVER } from '~/utils/addonRequirements'
import { CURRENT_ADDON_VERSION } from '~/utils/currentAddonVersion'
import { ELLESMEREUI_URL } from '~/utils/downloadLinks'
import { FOREVER_OPTIONAL_ADDONS, FOREVER_STARTER_ADDONS } from '~/utils/foreverWowup'

usePublicPageSeo({
  title: 'MagguuUI Forever download',
  description: 'Download MagguuUI for World of Warcraft: Forever. Same package as Retail on CurseForge, Wago and WoWInterface.',
  path: '/forever/download',
})
</script>

<style scoped>
.download-list { max-width: 60rem; border-top: 1px solid var(--mg-line); }
.download-list > li { display: grid; gap: 0.875rem 2rem; justify-items: start; align-items: center; padding-block: 1.25rem; border-bottom: 1px solid var(--mg-line); }
@media (min-width: 768px) { .download-list > li { grid-template-columns: minmax(0, 1fr) auto; } .download-list > li > :last-child { justify-self: end; } }
/* A folder path may wrap; the site keeps other inline code on one line. */
.public-shell .download-path { white-space: normal; overflow-wrap: anywhere; }
</style>
