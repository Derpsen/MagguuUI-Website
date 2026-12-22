<!--
  Public imprint markup. Shared by pages/imprint.vue and the admin live preview
  (Admin → Content → Pages) so the preview is the real public rendering.
-->

<template>
  <article class="mg-page mg-container">
    <header class="mg-page__head">
      <h1 class="mg-h1">{{ copy.header?.title }}</h1>
    </header>

    <div class="mg-page__body">
      <section class="doc-section" aria-labelledby="legal-operator" data-testid="legal-operator">
        <h2 id="legal-operator" class="doc-section__title">{{ copy.operator?.label }}</h2>
        <p class="mg-prose">{{ copy.operator?.text }}</p>
      </section>

      <section class="doc-section" aria-labelledby="legal-contact-label">
        <h2 id="legal-contact-label" class="doc-section__title">{{ copy.contact?.label }}</h2>
        <!--email_off-->
        <p class="mg-prose">
          <ContactEmail :address="contactEmail || 'contact@magguu.xyz'" data-testid="legal-contact" class="legal-contact mg-link" />
        </p>
        <!--/email_off-->
      </section>

      <section class="doc-section" aria-labelledby="legal-disclaimer" data-testid="legal-disclaimer">
        <h2 id="legal-disclaimer" class="doc-section__title">{{ copy.disclaimer?.label }}</h2>
        <p class="mg-prose">{{ copy.disclaimer?.text }}</p>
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
