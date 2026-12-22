<template>
  <article ref="root" class="mg-page mg-container" data-testid="forever-guide-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">Forever guide</h1>
      <p class="mg-lead">
        Install MagguuUI on WoW Forever and apply Magguu's profiles. The package is the same as on Retail, the profiles are not.
      </p>
    </header>

    <div class="mg-page__body mg-split">
      <aside class="guide-toc mg-split__side">
        <nav aria-label="Guide steps">
          <p class="mg-kicker mb-3">On this page</p>
          <ol>
            <li v-for="(title, idx) in STEPS" :key="title">
              <a :href="`#step-${idx + 1}`" class="guide-jump" :aria-current="activeId === `step-${idx + 1}` ? 'location' : undefined">
                <span class="guide-jump__n">{{ idx + 1 }}</span>
                <span class="min-w-0">{{ title }}</span>
              </a>
            </li>
          </ol>
        </nav>
      </aside>

      <div class="guide-main">
        <ol class="guide-steps">
          <li v-for="(title, idx) in STEPS" :id="`step-${idx + 1}`" :key="title" class="guide-step">
            <span class="guide-step__n" aria-hidden="true">{{ idx + 1 }}</span>
            <div class="guide-step__body">
              <h2 class="guide-step__title">{{ title }}</h2>

              <template v-if="idx === 0">
                <div class="mg-prose guide-step__content">
                  <p>
                    Install the latest EllesmereUI and MagguuUI for your WoW Forever installation, for example with WowUp. On Forever, MagguuUI is tested with EllesmereUI {{ EUI_TESTED_FOREVER }}.
                    MagguuUI consists of four AddOns folders. Leave all of them enabled.
                  </p>
                </div>
                <div class="guide-step__aid flex flex-wrap gap-2.5">
                  <NuxtLink to="/forever/download" class="mg-btn mg-btn--primary">Go to the downloads</NuxtLink>
                </div>
              </template>

              <template v-else-if="idx === 1">
                <div class="mg-prose guide-step__content">
                  <p>
                    MagguuUI and EllesmereUI are all you need. For more, copy a Forever pack and paste it in WowUp 2.24.1 or newer, with your Forever installation selected.
                  </p>
                  <ul>
                    <li><strong>Starter:</strong> {{ FOREVER_STARTER_ADDONS.join(', ') }}</li>
                    <li><strong>Optional:</strong> {{ FOREVER_OPTIONAL_ADDONS.join(', ') }}</li>
                  </ul>
                  <p>EXBoss, Smart Reminders and other Retail-only addons are not part of Forever.</p>
                </div>
                <div class="guide-step__aid">
                  <NuxtLink to="/forever/strings" class="mg-btn mg-btn--secondary">Copy a Forever pack</NuxtLink>
                </div>
              </template>

              <template v-else-if="idx === 2">
                <div class="mg-prose guide-step__content">
                  <p>Log in on WoW Forever. On your first login, Setup opens by itself. Later, open it with this command:</p>
                </div>
                <div class="guide-step__aid"><CommandCopy command="/mui" /></div>
                <div class="mg-prose guide-step__content">
                  <p>
                    Click <strong>Apply Magguu profiles</strong> while you are out of combat. It imports the EllesmereUI profile, the class layouts and the profiles for the addons you have installed.
                    <strong>Include Magguu Settings</strong> next to it adds the Magguu look and extras.
                  </p>
                  <p>On an alt, use <strong>Load on this character</strong>.</p>
                </div>
              </template>

              <div v-else-if="idx === 3" class="mg-prose guide-step__content">
                <p data-testid="forever-guide-qol">
                  Forever has Smart Tab, class-colored keybind modifiers, the Boost tab and BigWigs bar styles, as on Retail. Mythic+ timer extras, Boiling Point and similar Retail-only modules stay on Retail.
                </p>
                <p><strong>Apply Magguu Settings</strong> applies only these settings and does not import any profile again.</p>
                <p><code class="guide-cmd">/muif</code> lists the extra chat commands for Forever.</p>
              </div>

              <div v-else class="mg-prose guide-step__content">
                <p>Forever profiles and settings are saved separately from Retail. Do not paste Retail strings into Forever, or Forever strings into Retail.</p>
                <p>Playing Retail? Use the <NuxtLink to="/guide">Retail guide</NuxtLink>.</p>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import '~/assets/css/setup-guide.css'
import { EUI_TESTED_FOREVER } from '~/utils/addonRequirements'
import { FOREVER_OPTIONAL_ADDONS, FOREVER_STARTER_ADDONS } from '~/utils/foreverWowup'

usePublicPageSeo({
  title: 'MagguuUI Forever guide',
  description: 'Install MagguuUI on World of Warcraft: Forever. Same package as Retail; Smart Tab, keybinds, Boost and BigWigs styles included.',
  path: '/forever/guide',
})

const STEPS = [
  'Install EllesmereUI and MagguuUI',
  'Add optional addons',
  'Open Setup and apply the profiles',
  'Magguu Settings on Forever',
  'Keep Forever and Retail separate',
]
const root = ref<HTMLElement | null>(null)
useCommandCodes(root)
const activeId = useActiveAnchor(() => STEPS.map((_, idx) => `step-${idx + 1}`))
</script>
