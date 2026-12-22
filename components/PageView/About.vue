<!--
  Public about markup. Shared by pages/about.vue and the admin live preview
  (Admin → Content → Pages) so the preview is the real public rendering.
  Column layout by container width, not by screen width: the preview frame is narrow on a wide screen.
-->

<template>
  <article class="mg-page mg-container doc-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">{{ copy.header?.title }}</h1>
      <p v-if="copy.header?.eyebrow" class="mt-2 mg-muted">{{ copy.header.eyebrow }}</p>
    </header>

    <div class="mg-page__body">
      <section class="doc-section" data-testid="about-intro">
        <h2 class="doc-section__title">{{ copy.intro?.title }}</h2>
        <SafeHtml class="mg-prose doc-prose" :html="copy.intro?.body || ''" />
      </section>

      <section class="doc-section" data-testid="about-features">
        <h2 class="doc-section__title">{{ copy.features?.title }}</h2>
        <SafeHtml class="mg-prose doc-prose about-features" :html="copy.features?.body || ''" />
      </section>

      <section class="doc-section" data-testid="about-website">
        <h2 class="doc-section__title">{{ copy.website?.title }}</h2>
        <SafeHtml class="mg-prose doc-prose" :html="copy.website?.body || ''" />
      </section>

      <section id="contact" class="doc-section">
        <h2 class="doc-section__title">{{ copy.contact?.title }}</h2>
        <!--email_off-->
        <p class="mg-prose">
          {{ copy.contact?.lead }}
          <ContactEmail :address="contactEmail || 'contact@magguu.xyz'" class="mg-link" />.
        </p>
        <!--/email_off-->
      </section>

      <section class="doc-section" data-testid="about-legal">
        <h2 class="doc-section__title">{{ copy.legal?.title }}</h2>
        <SafeHtml class="mg-prose doc-prose" :html="copy.legal?.body || ''" />
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { PageCopyDefaults } from '~/utils/pageCopyDefaults'
import '~/assets/css/doc.css'

defineProps<{
  copy: PageCopyDefaults
  contactEmail?: string
}>()
</script>

<style scoped>
.doc-page { container-type: inline-size; }
.about-features { max-width: 64rem; }
.about-features :deep(dl) { border-top: 1px solid var(--mg-line); }
.about-features :deep(dt) { padding-top: 0.875rem; }
.about-features :deep(dd) { padding-block: 0.125rem 0.875rem; border-bottom: 1px solid var(--mg-line); }
@container (min-width: 48rem) {
  .about-features :deep(dl) { display: grid; grid-template-columns: 15rem minmax(0, 1fr); }
  .about-features :deep(:is(dt, dd)) { padding-block: 0.875rem; border-bottom: 1px solid var(--mg-line); }
}
</style>
