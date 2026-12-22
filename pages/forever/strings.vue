<!-- Forever strings: the two WowUp packs for WoW Forever. Same rows as /strings, only Forever content. -->
<template>
  <article class="mg-page mg-container" data-testid="forever-strings-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">Strings</h1>
      <p class="mg-lead">
        WowUp packs that install the addons MagguuUI sets up on WoW Forever. The
        <NuxtLink to="/strings" class="mg-link">Retail strings</NuxtLink> do not work there.
      </p>
    </header>

    <div class="mg-page__body">
      <p class="forever-packs__hint" data-testid="forever-wowup-hint">
        In WowUp 2.24.1 or newer, select your WoW Forever installation before you import a pack.
      </p>
      <p v-if="!starter && !optional" class="mg-card forever-packs__offline" role="status" data-testid="forever-strings-offline">
        <strong>The strings cannot be loaded right now.</strong>
        Please try again later. Until then you can install the addons below one by one.
      </p>

      <div class="forever-packs" data-testid="forever-addons">
        <section v-for="pack in packs" :key="pack.key" :data-testid="`forever-${pack.key}`" :aria-labelledby="`forever-${pack.key}-title`">
          <div class="forever-pack__head">
            <img src="/addon-icons/magguuui.png" alt="" width="44" height="44" class="string-row__img">
            <div>
              <h2 :id="`forever-${pack.key}-title`" class="mg-row__title">{{ pack.title }}</h2>
              <p class="mg-row__meta">{{ pack.detail }}</p>
            </div>
            <StringCopyButton
              v-if="pack.row"
              class="string-row__copy"
              text="Copy"
              :label="`Copy string: Forever ${pack.title}`"
              :copied="copied === pack.key"
              :data-testid="pack.copyId"
              @copy="copy(pack.key)"
            />
            <span v-else class="mg-row__meta">Not available</span>
          </div>

          <ul class="forever-pack__addons" :data-testid="`forever-addons-${pack.key}`">
            <li v-for="addon in pack.addons" :key="addon.name">
              <img v-if="addon.img" :src="addon.img" alt="" width="28" height="28" loading="lazy" decoding="async">
              <span v-else class="string-row__img--none" aria-hidden="true">{{ addon.name.slice(0, 1) }}</span>
              {{ addon.name }}
            </li>
          </ul>

          <template v-if="pack.row">
            <p v-if="failed === pack.key" class="string-card__failed" role="alert">The browser blocked the clipboard. Select the string below and copy it by hand.</p>
            <details class="forever-pack__string" :open="failed === pack.key || undefined">
              <summary>Show the string <span class="mg-muted">({{ pack.row.string.length.toLocaleString('en-US') }} characters)</span></summary>
              <div class="string-preview" tabindex="0" role="region" :aria-label="`${pack.title} string`">
                <p :data-testid="pack.stringId">{{ pack.row.string }}</p>
              </div>
            </details>
          </template>
        </section>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import '~/assets/css/setup-strings.css'
import type { ForeverWowup, ForeverWowupPacks } from '~/utils/foreverWowup'
import { FOREVER_OPTIONAL_ADDONS, FOREVER_STARTER_ADDONS } from '~/utils/foreverWowup'
import { displayAddonName } from '~/utils/addonChipMeta'
import { addonIconForName } from '~/utils/addonIcons'
import { addonThumbPath } from '~/utils/featureCardMeta'
import { copyTextToClipboard } from '~/utils/clipboard'

usePublicPageSeo({
  title: 'MagguuUI Forever strings',
  description: 'WowUp Starter and Optional packs for MagguuUI on World of Warcraft: Forever.',
  path: '/forever/strings',
})

type PackKey = 'starter' | 'optional'

const { data } = await useFetch<{ data: ForeverWowupPacks | null }>('/api/v1/forever/wowup', { key: 'forever-wowup' })
const starter = computed(() => data.value?.data?.starter ?? null)
const optional = computed(() => data.value?.data?.optional ?? null)

/** The names inside the published string win; the verified list stands in while the string cannot be read. */
function addonsOf(row: ForeverWowup | null, verified: readonly string[]) {
  return (row?.addons ?? verified).map(raw => ({ name: displayAddonName(raw), img: addonThumbPath(addonIconForName(raw)) }))
}
const packs = computed(() => [
  { key: 'starter' as PackKey, title: 'Starter pack', row: starter.value, addons: addonsOf(starter.value, FOREVER_STARTER_ADDONS), copyId: 'forever-wowup-copy', stringId: 'forever-wowup-string' },
  { key: 'optional' as PackKey, title: 'Optional pack', row: optional.value, addons: addonsOf(optional.value, FOREVER_OPTIONAL_ADDONS), copyId: 'forever-wowup-optional-copy', stringId: 'forever-wowup-optional-string' },
].map(pack => ({ ...pack, detail: `${pack.addons.length} ${pack.addons.length === 1 ? 'addon' : 'addons'}` })))

const copied = ref<PackKey | null>(null)
const failed = ref<PackKey | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy(which: PackKey) {
  const row = which === 'starter' ? starter.value : optional.value
  if (!row) return
  if (!(await copyTextToClipboard(row.string))) {
    failed.value = which
    return
  }
  failed.value = null
  copied.value = which
  clearTimeout(timer)
  timer = setTimeout(() => { copied.value = null }, 2000)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.forever-packs__hint { max-width: var(--mg-container-narrow); }
.forever-packs__offline { max-width: var(--mg-container-narrow); margin-top: 1.25rem; padding: 1rem 1.25rem; }
.forever-packs__offline strong { display: block; }
.forever-packs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem clamp(2rem, 5vw, 5rem); align-items: start; margin-top: 2.25rem; }
@media (min-width: 900px) { .forever-packs { grid-template-columns: minmax(0, 1fr) minmax(0, 1.62fr); } }
.forever-pack__head { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) auto; align-items: center; column-gap: 1rem; min-height: 4.25rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mg-line); }
.forever-pack__head .string-row__img, .forever-pack__head .string-row__copy { grid-row: 1; }
.forever-pack__head .string-row__copy { grid-column: 3; }
.forever-pack__addons { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: 0 2rem; margin-top: 0.5rem; }
.forever-pack__addons li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; line-height: 1.3; }
.forever-pack__addons :is(img, .string-row__img--none) { flex: none; width: 1.75rem; height: 1.75rem; border-radius: var(--mg-r-sm); }
.forever-pack__string { margin-top: 0.75rem; }
.forever-pack__string summary { min-height: 2.75rem; padding-block: 0.5rem; cursor: pointer; font-size: var(--mg-fs-small); font-weight: 600; }
.forever-pack__string summary .mg-muted { font-weight: 400; }
</style>
