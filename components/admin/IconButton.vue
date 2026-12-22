<!-- Icon-only row action. The label is required: it is the accessible name and the tooltip. -->
<template>
  <UButton class="admin-icon-button" size="xs" variant="ghost" :icon="icon" :color="danger ? 'error' : 'neutral'" :aria-label="label" :title="label" />
</template>

<script setup lang="ts">
defineProps<{ icon: string, label: string, danger?: boolean }>()
</script>
