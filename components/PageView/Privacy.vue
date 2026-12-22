<!--
  Public privacy markup. Shared by pages/privacy.vue and the admin live preview
  (Admin → Content → Pages) so the preview is the real public rendering.
  Column layout by container width, not by screen width: the preview frame is narrow on a wide screen.
-->

<template>
  <article class="mg-page mg-container privacy-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">{{ copy.header?.title }}</h1>
      <p v-if="copy.header?.eyebrow" class="mt-2 mg-muted">{{ copy.header.eyebrow }}</p>
    </header>

    <div class="mg-page__body privacy-split">
      <nav class="doc-toc privacy-toc" aria-label="Contents">
        <ul>
          <li v-for="id in sectionIds" :key="id">
            <a :href="`#privacy-${id}`" :aria-current="active === `privacy-${id}` ? 'true' : undefined">{{ copy[id]?.title }}</a>
          </li>
        </ul>
      </nav>

      <div class="min-w-0">
        <section v-for="id in sectionIds" :id="`privacy-${id}`" :key="id" class="doc-section" :data-testid="`privacy-${id}`">
          <h2 class="doc-section__title">{{ copy[id]?.title }}</h2>
          <SafeHtml class="mg-prose doc-prose" :html="fill(copy[id]?.body || '')" />
        </section>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { fillCopyTokens } from '~/utils/pageCopyDefaults'
import type { PageCopyDefaults } from '~/utils/pageCopyDefaults'
import '~/assets/css/doc.css'

defineProps<{
  copy: PageCopyDefaults
}>()

// {{retention_days}} is the real data_retention_days setting (it also drives the deletion of page load measurements).
const siteSettings = usePublicSiteSettings()
const fill = (html: string) => fillCopyTokens(html, { retention_days: siteSettings.value.data_retention_days })

const sectionIds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12', 's13'] as const
const active = useActiveAnchor(() => sectionIds.map(id => `privacy-${id}`))
</script>

<style scoped>
.privacy-page { container-type: inline-size; }
.privacy-toc { display: none; }
@container (min-width: 58rem) {
  .privacy-split { display: grid; grid-template-columns: 19rem minmax(0, 1fr); gap: 2rem clamp(2rem, 5vw, 5rem); align-items: start; }
  .privacy-toc { display: block; position: sticky; top: calc(var(--mg-header-h) + 1.5rem); }
}
</style>
