<!-- Page switcher below lists. Hidden while everything fits on one page. -->
<template>
  <nav v-if="total > 1" class="admin-pager" aria-label="Pagination">
    <span>Page {{ page }} of {{ total }}</span>
    <div class="flex items-center gap-1">
      <AdminIconButton icon="i-heroicons-chevron-left" label="Previous page" :disabled="page <= 1" @click="page--" />
      <template v-for="(entry, i) in pageWindow(total, page)" :key="i">
        <span v-if="entry === null" class="px-1" aria-hidden="true">…</span>
        <UButton v-else size="xs" color="neutral" :variant="entry === page ? 'soft' : 'ghost'" :aria-label="`Page ${entry}`" :aria-current="entry === page ? 'page' : undefined" @click="page = entry">{{ entry }}</UButton>
      </template>
      <AdminIconButton icon="i-heroicons-chevron-right" label="Next page" :disabled="page >= total" @click="page++" />
    </div>
  </nav>
</template>

<script setup lang="ts">
defineProps<{ total: number }>()
const page = defineModel<number>({ required: true })
</script>
