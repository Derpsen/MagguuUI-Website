<template>
  <AdminStringManager
    title="Addon Profiles"
    description="Import strings on the public strings page. Drag a row to change the order."
    new-label="New Profile"
    :config="config"
    :columns="[{ key: 'addon', label: 'Addon' }, { key: 'profile', label: 'Profile' }]"
    :search-text="item => `${item.addon} ${item.profile}`"
    search-placeholder="Search addon or profile"
    :filter="{ value: item => item.addon, all: 'All addons', label: 'Filter by addon' }"
    :stats="stats"
    :describe="item => `${item.addon} – ${item.profile}`"
  >
    <template #cell-addon="{ item }">{{ item.addon }}</template>
    <template #cell-profile="{ item }">{{ item.profile }}</template>

    <template #form="{ form, original, saving }">
      <div class="admin-form-grid">
        <AdminField label="Addon *"><UInput v-model="form.addon" placeholder="e.g. EllesmereUI, BigWigs" :disabled="saving" /></AdminField>
        <AdminField label="Profile name *"><UInput v-model="form.profile" placeholder="e.g. MagguuUI Default" :disabled="saving" /></AdminField>
      </div>
      <AdminStringDiffPreview v-model="form.string" :original="original?.string ?? null" label="Import string *" placeholder="Import string..." :disabled="saving" />
    </template>
  </AdminStringManager>
</template>

<script setup lang="ts">
import type { StringItem, StringManagerConfig } from '~/composables/useStringManager'

definePageMeta({ layout: 'admin' })

interface Profile extends StringItem {
  addon: string
  profile: string
  string: string
}

const config: StringManagerConfig<Profile> = {
  apiBase: '/api/v1/admin/profiles',
  entityName: 'profile',
  entityNamePlural: 'profiles',
  stringField: 'string',
  defaultForm: () => ({ addon: '', profile: '', string: '', sortOrder: 0, isVisible: true }),
}

function stats(items: Profile[]) {
  const visible = items.filter(p => p.isVisible).length
  return [
    { label: 'Profiles', value: items.length },
    { label: 'Visible', value: visible },
    { label: 'Hidden', value: items.length - visible },
    { label: 'Addons', value: new Set(items.map(p => p.addon)).size },
  ]
}
</script>
