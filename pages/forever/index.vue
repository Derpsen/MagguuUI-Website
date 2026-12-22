<template>
  <article ref="root" class="mg-page mg-container" data-testid="forever-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">MagguuUI on Forever</h1>
      <p class="mg-lead">
        MagguuUI sets up EllesmereUI and your other addons on WoW Forever with Magguu's profiles.
        It is the same download as on Retail, and your Forever profiles stay separate.
      </p>
      <DownloadButtons primary class="mt-6" />
    </header>

    <div class="mg-page__body forever-body">
      <section class="forever-block" aria-labelledby="forever-install">
        <h2 id="forever-install" class="mg-h2">How to install it</h2>
        <div>
          <ol class="forever-steps">
            <li>
              <span class="forever-steps__n" aria-hidden="true">1</span>
              <p>Install <a :href="ELLESMEREUI_URL" target="_blank" rel="noopener noreferrer" class="mg-link">EllesmereUI</a> and MagguuUI for your WoW Forever installation.</p>
            </li>
            <li>
              <span class="forever-steps__n" aria-hidden="true">2</span>
              <p>Log in and type <code class="mg-code guide-cmd">/mui</code>. On your first login, Setup opens by itself.</p>
            </li>
            <li>
              <span class="forever-steps__n" aria-hidden="true">3</span>
              <p>Click <strong>Apply Magguu profiles</strong>. Addons you do not have are skipped.</p>
            </li>
          </ol>
          <p class="mt-5"><NuxtLink to="/forever/guide" class="mg-link">Read the full Forever guide</NuxtLink></p>
        </div>
      </section>

      <section class="forever-block" aria-labelledby="forever-content">
        <h2 id="forever-content" class="mg-h2">What you get</h2>
        <dl class="forever-list">
          <div>
            <dt>EllesmereUI</dt>
            <dd>Magguu's profile and the class layouts for the Cooldown Manager.</dd>
          </div>
          <div>
            <dt>Other addons</dt>
            <dd>Profiles for BigWigs, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO and BugSack, and settings for Polestar Guides, OneForAll and Layer-Swap. Each one is applied only if you have the addon.</dd>
          </div>
          <div>
            <dt>Magguu Settings</dt>
            <dd data-testid="forever-feature-line">Smart Tab, class-colored keybinds, Boost and BigWigs bar styles.</dd>
          </div>
          <div>
            <dt>WowUp packs</dt>
            <dd>{{ FOREVER_STARTER_ADDONS.length }} addons in the starter pack, {{ FOREVER_OPTIONAL_ADDONS.length }} optional ones. <NuxtLink to="/forever/strings" class="mg-link">Copy the Forever packs</NuxtLink></dd>
          </div>
        </dl>
      </section>

      <section class="forever-block" aria-labelledby="forever-compare">
        <h2 id="forever-compare" class="mg-h2">Forever and Retail</h2>
        <!-- Roles repeated: display:grid on small screens would drop the table semantics. -->
        <table class="forever-table" role="table" aria-labelledby="forever-compare">
          <thead role="rowgroup">
            <tr role="row">
              <td role="cell" />
              <th role="columnheader" scope="col">WoW Forever</th>
              <th role="columnheader" scope="col">Retail</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row">MagguuUI</th>
              <td role="cell" data-testid="forever-release-state">{{ CURRENT_ADDON_VERSION }}</td>
              <td role="cell">{{ CURRENT_ADDON_VERSION }}</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">EllesmereUI</th>
              <td role="cell" data-testid="forever-eui-requirement">{{ EUI_MIN_VERSION }} or newer, currently tested with {{ EUI_TESTED_FOREVER }}</td>
              <td role="cell">{{ EUI_MIN_VERSION }} or newer, currently tested with {{ EUI_TESTED_RETAIL }}</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">Client interface</th>
              <td role="cell">{{ WOW_INTERFACE_FOREVER }}</td>
              <td role="cell">{{ WOW_INTERFACE_RETAIL }}</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">Profiles and settings</th>
              <td role="cell">Own set, separate from Retail</td>
              <td role="cell">Own set, separate from Forever</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">Import strings</th>
              <td role="cell"><NuxtLink to="/forever/strings" class="mg-link">Forever strings</NuxtLink></td>
              <td role="cell"><NuxtLink to="/strings" class="mg-link">Retail strings</NuxtLink></td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">EXBoss, Smart Reminders, HandyNotes</th>
              <td role="cell">Not included</td>
              <td role="cell">Included</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">Mythic+ timer extras, Boiling Point</th>
              <td role="cell">Not included</td>
              <td role="cell">Included</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="forever-block" aria-labelledby="forever-next" data-testid="forever-next-step">
        <h2 id="forever-next" class="mg-h2">Good to know</h2>
        <div class="mg-prose">
          <p>
            World of Warcraft: Forever has been live since 5 November 2026
            (<a href="https://news.blizzard.com/en-us/article/24315820/world-of-warcraft-forever-goes-live-globally-november-4" rel="noopener" target="_blank">Blizzard announcement</a>).
          </p>
          <p>
            Both versions share one <NuxtLink to="/changelog">changelog</NuxtLink>. If you play Retail, use the <NuxtLink to="/guide">Retail guide</NuxtLink>.
          </p>
        </div>
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
import '~/assets/css/setup-guide.css'
import { CURRENT_ADDON_VERSION } from '~/utils/currentAddonVersion'
import { EUI_MIN_VERSION, EUI_TESTED_FOREVER, EUI_TESTED_RETAIL, WOW_INTERFACE_FOREVER, WOW_INTERFACE_RETAIL } from '~/utils/addonRequirements'
import { ELLESMEREUI_URL } from '~/utils/downloadLinks'
import { FOREVER_OPTIONAL_ADDONS, FOREVER_STARTER_ADDONS } from '~/utils/foreverWowup'

usePublicPageSeo({
  title: 'MagguuUI on Forever',
  description: 'MagguuUI includes WoW Forever as the Camelot flavor in one package with Retail. Built on EllesmereUI.',
  path: '/forever',
})

const root = ref<HTMLElement | null>(null)
useCommandCodes(root)
</script>

<style scoped>
.forever-body { display: grid; gap: clamp(2.75rem, 5vw, 4.5rem); }
.forever-block { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem clamp(2rem, 5vw, 5rem); align-items: start; padding-top: clamp(1.75rem, 3vw, 2.5rem); border-top: 1px solid var(--mg-line); }
@media (min-width: 1024px) { .forever-block { grid-template-columns: minmax(16rem, 1fr) minmax(0, 2fr); } }

.forever-steps { display: grid; gap: 0.875rem; max-width: var(--mg-container-narrow); }
.forever-steps li { display: grid; grid-template-columns: 1.75rem minmax(0, 1fr); }
.forever-steps__n { font-weight: 700; color: var(--mg-fg-subtle); font-variant-numeric: tabular-nums; }

.forever-list > div { display: grid; gap: 0.125rem 1.5rem; padding-block: 0.875rem; border-bottom: 1px solid var(--mg-line); }
.forever-list > div:first-child { padding-top: 0; }
.forever-list dt { font-weight: 600; color: var(--mg-fg); }
.forever-list dd { max-width: var(--mg-container-narrow); color: var(--mg-fg-muted); }
@media (min-width: 640px) { .forever-list > div { grid-template-columns: 11rem minmax(0, 1fr); } }

.forever-table { width: 100%; border-collapse: collapse; text-align: left; }
.forever-table :is(th, td) { padding: 0.75rem 1.5rem 0.75rem 0; vertical-align: top; overflow-wrap: anywhere; }
.forever-table tr { border-bottom: 1px solid var(--mg-line); }
.forever-table thead :is(th, td) { padding-top: 0; font-weight: 700; color: var(--mg-fg); }
.forever-table tbody th { width: 32%; font-weight: 600; color: var(--mg-fg); }
.forever-table tbody td { width: 34%; color: var(--mg-fg-muted); }
@media (max-width: 639px) {
  .forever-table, .forever-table :is(thead, tbody) { display: block; }
  .forever-table tr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 1rem; padding-block: 0.75rem; }
  .forever-table :is(thead, tbody) :is(th, td) { width: auto; padding: 0; }
  .forever-table thead td { display: none; }
  .forever-table tbody th { grid-column: 1 / -1; margin-bottom: 0.125rem; }
}
</style>
