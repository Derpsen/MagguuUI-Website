<script setup lang="ts">
import { retailDownloadLinks } from '~/utils/downloadLinks'

/** Retail download row. `primary` makes CurseForge the one filled button; the rest stay outlined. */
const props = withDefaults(defineProps<{ primary?: boolean, label?: string }>(), { primary: false, label: 'Download MagguuUI' })

const siteSettings = usePublicSiteSettings()
const links = computed(() => retailDownloadLinks(siteSettings.value.curseforge_url))
</script>

<template>
  <nav class="flex flex-wrap gap-2.5" :aria-label="props.label" data-testid="download-buttons">
    <a
      v-for="(item, i) in links"
      :key="item.id"
      :href="item.href"
      target="_blank"
      rel="noopener noreferrer"
      :data-download="item.id"
      class="mg-btn"
      :class="props.primary && i === 0 ? 'mg-btn--primary btn-gradient' : 'mg-btn--secondary'"
    >
      {{ item.label }}
      <UIcon name="i-heroicons-arrow-up-right" class="w-4 h-4 opacity-70" aria-hidden="true" />
    </a>
  </nav>
</template>
