<!-- Copy button for a string, a list or a link. The state sits on the button; screen readers get a polite message. -->
<template>
  <span class="string-copy">
    <button type="button" class="mg-btn mg-btn--secondary" :class="{ 'is-copied': copied }" :aria-label="label" :aria-busy="busy || undefined" @click="emit('copy')">
      {{ copied ? 'Copied' : (text || 'Copy string') }}
    </button>
    <!-- Always in the DOM so screen readers pick up the change politely. -->
    <span class="sr-only" role="status" aria-live="polite">{{ copied ? 'Copied to clipboard' : '' }}</span>
  </span>
</template>

<script setup lang="ts">
import '~/assets/css/setup-strings.css'
/** `text` changes the idle caption, `label` gives repeated buttons a distinct accessible name, `busy` dims it while a long string loads. */
defineProps<{ copied: boolean, text?: string, label?: string, busy?: boolean }>()
const emit = defineEmits<{ copy: [] }>()
</script>
