<!-- Nothing to list: say why, offer the next step. -->
<template>
  <div class="admin-empty">
    <p class="admin-empty__title">{{ title }}</p>
    <p v-if="description" class="admin-empty__text">{{ description }}</p>
    <div v-if="$slots.actions" class="admin-empty__actions"><slot name="actions" /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>
