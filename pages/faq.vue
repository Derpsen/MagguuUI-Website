<!--
  FAQ: questions in groups, answers open in place. Every question has its own anchor (#faq-...).
-->

<template>
  <div class="mg-page mg-container">
    <p v-if="isLoggedIn" class="doc-edit"><NuxtLink to="/admin/content/faq" class="mg-link">Edit FAQ</NuxtLink></p>

    <header class="mg-page__head">
      <h1 class="mg-h1">FAQ</h1>
      <p class="mg-lead">Setup, profiles, and the problems that show up after the first login.</p>
    </header>

    <div class="mg-page__body">
      <div v-if="hasFaqs" class="mg-split">
        <nav class="doc-toc faq-groups mg-split__side" aria-label="Question groups">
          <ul>
            <li v-for="section in shownSections" :key="section.key">
              <NuxtLink :to="`#${groupId(section.key)}`" :aria-current="activeGroup === groupId(section.key) ? 'true' : undefined">{{ section.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="faq-main">
          <section v-for="section in shownSections" :id="groupId(section.key)" :key="section.key" class="doc-section" :aria-labelledby="`${groupId(section.key)}-title`">
            <h2 :id="`${groupId(section.key)}-title`" class="doc-section__title">{{ section.label }}</h2>
            <div class="faq-list">
              <FaqItem v-for="faq in faqData[section.key]" :key="faq.id" :question="faq.question" :answer="faq.answer" />
            </div>
          </section>
          <p class="mt-10">
            Still stuck? Read the <NuxtLink to="/guide" class="mg-link">Installation Guide</NuxtLink>
            or <NuxtLink to="/about#contact" class="mg-link">get in touch</NuxtLink>.
          </p>
        </div>
      </div>

      <p v-else-if="pending" class="mg-muted" role="status" aria-live="polite">Loading FAQ…</p>
      <p v-else class="mg-muted">No FAQ entries yet.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/doc.css'

const { isLoggedIn } = useAuth()
usePublicPageSeo({
  title: 'FAQ',
  description: 'MagguuUI answers for EllesmereUI setup, Apply Magguu profiles, optional companion profiles, and troubleshooting.',
  path: '/faq',
})

const sections = [
  { key: 'general', label: 'General' },
  { key: 'installation', label: 'Installation & Setup' },
  { key: 'addons', label: 'Addons & Profiles' },
  { key: 'troubleshooting', label: 'Troubleshooting' },
]

interface FaqEntry { id: number, question: string, answer: string, [k: string]: unknown }
type FaqByCategory = Record<string, FaqEntry[]>
// Awaited: a link from another page to one question (#faq-...) can only scroll to it when the list is there. Bounded like /changelog.
const { data: rawData, pending } = await useFetch<{ data: FaqByCategory }>('/api/v1/faqs', { timeout: 8000 })
const faqData = computed<FaqByCategory>(() => rawData.value?.data || {})
const hasFaqs = computed(() => Object.values(faqData.value).some(arr => arr?.length > 0))
const shownSections = computed(() => sections.filter(section => faqData.value[section.key]?.length))
const groupId = (key: string) => `questions-${key}`
const activeGroup = useActiveAnchor(() => shownSections.value.map(section => groupId(section.key)))

// FAQ JSON-LD structured data for rich snippets
useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () => {
        const allFaqs = sections.flatMap(s =>
          (faqData.value[s.key] || []).map(faq => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        )
        if (!allFaqs.length) return '{}'
        return JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: allFaqs,
        })
      },
    },
  ],
})
</script>

<style scoped>
.faq-main { max-width: 52rem; min-width: 0; }
.faq-list { border-top: 1px solid var(--mg-line); }
/* Few groups: on small screens they stay as a row of links above the questions. */
@media (max-width: 1023px) {
  .faq-groups { display: block; }
  .faq-groups ul { display: flex; flex-wrap: wrap; gap: 0 1.5rem; border: 0; }
  .faq-groups a { min-height: 2.75rem; padding: 0; align-items: center; border: 0; color: var(--mg-accent-text); font-weight: 400; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
}
</style>
