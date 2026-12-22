<template>
  <AdminStringManager
    title="WowUp Strings"
    description="Starter and optional Retail packs, a backup of the copy buttons in the in-game Setup. Drag a row to change the order."
    new-label="New String"
    :config="config"
    :columns="[{ key: 'name', label: 'Name' }, { key: 'size', label: 'Size' }]"
    :search-text="item => item.name"
    search-placeholder="Search package name"
    :stats="stats"
    :describe="item => item.name"
  >
    <template #cell-name="{ item }">{{ item.name }}</template>
    <template #cell-size="{ item }"><span class="text-mg-fg-muted tabular-nums">{{ formatBytes(item.string?.length || 0) }}</span></template>

    <template #form="{ form, original, saving }">
      <AdminField label="Name *"><UInput v-model="form.name" placeholder="e.g. Starter Addons" :disabled="saving" /></AdminField>
      <AdminStringDiffPreview v-model="form.string" :original="original?.string ?? null" label="Import string *" placeholder="WowUp String..." :disabled="saving" />
    </template>
  </AdminStringManager>
</template>

<script setup lang="ts">
import type { StringItem, StringManagerConfig } from '~/composables/useStringManager'

definePageMeta({ layout: 'admin' })

interface WowUpString extends StringItem {
  name: string
  string: string
}

const config: StringManagerConfig<WowUpString> = {
  apiBase: '/api/v1/admin/wowup',
  entityName: 'string',
  entityNamePlural: 'strings',
  stringField: 'string',
  defaultForm: () => ({ name: '', string: '', sortOrder: 0, isVisible: true }),
}

function stats(items: WowUpString[]) {
  const visible = items.filter(i => i.isVisible).length
  const bytes = items.reduce((sum, i) => sum + (i.string?.length || 0), 0)
  return [
    { label: 'Strings', value: items.length },
    { label: 'Visible', value: visible },
    { label: 'Hidden', value: items.length - visible },
    { label: 'Average size', value: formatBytes(items.length ? bytes / items.length : 0) },
  ]
}
</script>
