<!-- Ranking: name, count and share of the total. -->
<template>
  <table v-if="rows.length" class="admin-table admin-table--compact">
    <thead class="sr-only">
      <tr><th>Name</th><th>Count</th><th>Share</th></tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.label">
        <td class="admin-table__wide break-words" :class="mono ? 'font-mono' : ''">{{ row.label }}</td>
        <td class="admin-table__num">{{ row.value }}</td>
        <td class="admin-table__num w-14 text-mg-fg-muted">{{ total ? Math.round(row.value / total * 100) : 0 }}%</td>
      </tr>
    </tbody>
  </table>
  <p v-else class="admin-note">No data yet.</p>
</template>

<script setup lang="ts">
const props = defineProps<{ rows: Array<{ label: string, value: number }>, mono?: boolean }>()
const total = computed(() => props.rows.reduce((sum, row) => sum + row.value, 0))
</script>
