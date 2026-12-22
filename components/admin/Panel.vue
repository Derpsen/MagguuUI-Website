<!-- One titled section of an admin page: hairline on top, no box. -->
<template>
  <section class="admin-panel">
    <div v-if="title || $slots.actions" class="admin-panel__head">
      <div class="min-w-0">
        <h2 v-if="title" class="admin-panel__title">{{ title }}</h2>
        <p v-if="description" class="admin-panel__text">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="admin-panel__actions"><slot name="actions" /></div>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{ title?: string, description?: string }>()
</script>
