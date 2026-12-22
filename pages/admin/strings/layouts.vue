<template>
  <AdminStringManager
    title="Character Layouts"
    description="Class and specialization layouts on the public strings page. Drag a row to change the order."
    new-label="New Layout"
    :config="config"
    :columns="[{ key: 'name', label: 'Name' }, { key: 'class', label: 'Class' }, { key: 'spec', label: 'Specialization' }, { key: 'description', label: 'Description' }]"
    :search-text="item => [item.name, item.className, item.spec, item.description].join(' ')"
    search-placeholder="Search name, class, spec or description"
    :filter="{ value: item => item.className, all: 'All classes', label: 'Filter by class' }"
    :stats="stats"
    :describe="item => item.name"
    :validate="form => form.name?.trim() ? '' : 'Name is required'"
  >
    <template #cell-name="{ item }">{{ item.name }}</template>
    <template #cell-class="{ item }">{{ item.className || '–' }}</template>
    <template #cell-spec="{ item }">{{ item.spec || '–' }}</template>
    <template #cell-description="{ item }"><span class="block max-w-sm truncate text-mg-fg-muted">{{ item.description || '–' }}</span></template>

    <template #form="{ form, original, saving }">
      <AdminField label="Name *"><UInput v-model="form.name" placeholder="e.g. Holy Paladin Raid" :disabled="saving" /></AdminField>
      <div class="admin-form-grid">
        <AdminField label="Class"><UInput v-model="form.className" placeholder="e.g. Paladin" :disabled="saving" /></AdminField>
        <AdminField label="Specialization"><UInput v-model="form.spec" placeholder="e.g. Holy" :disabled="saving" /></AdminField>
      </div>
      <AdminField label="Description"><UInput v-model="form.description" :disabled="saving" /></AdminField>
      <AdminStringDiffPreview v-model="form.importString" :original="original?.importString ?? null" label="Import string" placeholder="Cooldown Viewer layout string..." :disabled="saving" />
    </template>
  </AdminStringManager>
</template>

<script setup lang="ts">
import type { StringItem, StringManagerConfig } from '~/composables/useStringManager'

definePageMeta({ layout: 'admin' })

interface Layout extends StringItem {
  name: string
  className: string | null
  spec: string | null
  description: string | null
  importString: string
}

const config: StringManagerConfig<Layout> = {
  apiBase: '/api/v1/admin/layouts',
  entityName: 'layout',
  entityNamePlural: 'layouts',
  stringField: 'importString',
  defaultForm: () => ({ name: '', className: '', spec: '', description: '', importString: '', sortOrder: 0, isVisible: true }),
}

function stats(items: Layout[]) {
  return [
    { label: 'Layouts', value: items.length },
    { label: 'Visible', value: items.filter(i => i.isVisible).length },
    { label: 'Classes', value: new Set(items.map(i => i.className).filter(Boolean)).size },
    { label: 'Specs', value: new Set(items.map(i => i.spec).filter(Boolean)).size },
  ]
}
</script>
