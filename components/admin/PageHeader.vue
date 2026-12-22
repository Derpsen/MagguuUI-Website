<!-- Top of every admin page: title and count, one line of help, meta facts; the page's main action sits top right. -->
<template>
  <header class="admin-head">
    <div class="min-w-0">
      <h1 class="admin-head__title">{{ title }}</h1>
      <p v-if="description" class="admin-head__text">{{ description }}</p>
      <div v-if="$slots.meta" class="admin-head__meta"><slot name="meta" /></div>
    </div>
    <div v-if="$slots.actions" class="admin-head__actions"><slot name="actions" /></div>
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>
