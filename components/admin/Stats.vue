<!-- Key figures as one line of text. While loading the figures are skeletons, never 0. -->
<template>
  <dl class="admin-stats">
    <div v-for="item in items" :key="item.label" class="admin-stats__item" :title="item.hint">
      <dt>{{ item.label }}</dt>
      <dd v-if="loading"><span class="admin-stats__skeleton skeleton" aria-label="Loading" /></dd>
      <dd v-else :class="item.alert ? 'admin-stats__alert' : ''">
        {{ item.value }}
        <span v-if="item.trend" class="admin-stats__trend">{{ item.trend > 0 ? '+' : '−' }}{{ Math.abs(item.trend) }}%</span>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { AdminStat } from '~/utils/adminHelpers'

defineProps<{ items: AdminStat[], loading?: boolean }>()
</script>
