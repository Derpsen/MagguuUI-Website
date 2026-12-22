<!--
  FaqItem: one question that opens its answer in place. A link to its anchor (#faq-...) opens it as well.
  Usage: <FaqItem question="..." answer="..." />
-->

<template>
  <details :id="anchorId" ref="root" class="doc-fold faq-item">
    <summary class="faq-item__question">{{ question }}</summary>
    <SafeHtml class="mg-prose doc-prose faq-item__answer" :html="answer" breaks />
  </details>
</template>

<script setup lang="ts">
import { publicAnchorId } from '~/utils/publicAnchor'
import '~/assets/css/doc.css'

const props = defineProps<{
  question: string
  answer: string
}>()

const route = useRoute()
const root = ref<HTMLDetailsElement | null>(null)
const anchorId = computed(() => publicAnchorId('faq', props.question))

function openIfLinked() {
  if (root.value && route.hash === `#${anchorId.value}`) root.value.open = true
}
// On the first load the router scrolled while the answer was still closed: line the question up again once it is open.
const firstLoad = useNuxtApp().isHydrating
onMounted(() => {
  openIfLinked()
  if (firstLoad && root.value?.open) requestAnimationFrame(() => root.value?.scrollIntoView({ behavior: 'instant' }))
})
watch(() => route.hash, openIfLinked, { flush: 'post' })
</script>

<style scoped>
.faq-item { scroll-margin-top: calc(var(--mg-header-h, 3.75rem) + 1rem); }
.faq-item__question { font-size: 1.125rem; font-weight: 600; line-height: 1.4; }
.faq-item__question:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.25em; }
.faq-item__answer { padding-block: 0.125rem 1.75rem; }
</style>
