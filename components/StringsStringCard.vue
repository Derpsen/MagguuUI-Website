<!-- Details of an open row on /strings: what is inside (slot), stamp, size, preview, and the edit button for admins. -->
<template>
  <div class="string-card">
    <slot />
    <div class="string-preview" tabindex="0" role="region" aria-label="String preview">
      <p>{{ preview }}{{ showEllipsis ? '...' : '' }}</p>
    </div>
    <div class="string-card__meta">
      <span v-if="stampLabel" data-testid="string-stamp" :title="stampTitle">{{ stampLabel }}</span>
      <span>{{ sizeLabel }}</span>
      <span class="string-card__kbd"><kbd class="mg-kbd">{{ isMac ? '⌘' : 'Ctrl' }}+C</kbd> copies this string</span>
      <button v-if="isLoggedIn" type="button" class="mg-btn mg-btn--ghost mg-btn--sm string-card__edit" :aria-label="editAriaLabel" @click="emit('edit')">Edit</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/setup-strings.css'
defineProps<{
  editAriaLabel: string
  stampLabel: string
  stampTitle: string
  sizeLabel: string
  preview: string
  showEllipsis: boolean
  isMac: boolean
}>()

const emit = defineEmits<{ edit: [] }>()

const { isLoggedIn } = useAuth()
</script>
