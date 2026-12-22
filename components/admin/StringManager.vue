<!--
  The page body shared by Profiles, WowUp and Layouts: find, reorder, show or hide, copy, edit and delete import strings.
  A page passes its API config, columns, filter and form fields.
-->
<script setup lang="ts" generic="T extends StringItem">
import type { StringItem, StringManagerConfig } from '~/composables/useStringManager'
import type { AdminStat } from '~/utils/adminHelpers'

const props = defineProps<{
  title: string
  description: string
  config: StringManagerConfig<T>
  columns: Array<{ key: string, label: string }>
  /** Text the search box looks at. */
  searchText: (item: T) => string
  searchPlaceholder: string
  newLabel: string
  stats: (items: T[]) => AdminStat[]
  /** What the delete dialog calls the entry. */
  describe: (item: T) => string
  /** Second filter: all distinct values of one field. */
  filter?: { value: (item: T) => string | null, all: string, label: string }
  /** Message when the form must not be sent yet. */
  validate?: (form: Partial<T>) => string
}>()

const {
  items, loading, search, selected, form, formError, saving, modalOpen, editingItem, lastUpdatedText,
  dragIdx, dragOverIdx, onDragStart, onDrop, resetDrag, isAllSelected, isSomeSelected, toggleSelect, toggleSelectAll,
  openCreate, openEdit, save, toggleVisibility, copyString, removal, bulkRemoval,
} = useStringManager<T>(props.config)

const filterValue = ref('all')
const filterOptions = computed(() => {
  const values = props.filter ? items.value.map(props.filter.value).filter((v): v is string => Boolean(v)) : []
  return [{ label: props.filter?.all ?? '', value: 'all' }, ...[...new Set(values)].sort().map(v => ({ label: v, value: v }))]
})
const filtering = computed(() => search.value.trim() !== '' || filterValue.value !== 'all')
const shown = computed(() => {
  const query = search.value.trim().toLowerCase()
  return items.value.filter(item =>
    (filterValue.value === 'all' || props.filter?.value(item) === filterValue.value)
    && (!query || props.searchText(item).toLowerCase().includes(query)))
})

function clearFilters() {
  search.value = ''
  filterValue.value = 'all'
}

function submit() {
  formError.value = props.validate?.(form.value) ?? ''
  if (!formError.value) void save()
}
</script>

<template>
  <div class="admin-page">
    <AdminPageHeader :title="title" :description="description">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">{{ newLabel }}</UButton>
      </template>
    </AdminPageHeader>

    <AdminStats :items="stats(items)" :loading="loading && !items.length" />

    <div>
      <div class="admin-toolbar">
        <UInput v-model="search" icon="i-heroicons-magnifying-glass" :placeholder="searchPlaceholder" class="admin-toolbar__search" />
        <USelect v-if="filter" v-model="filterValue" :items="filterOptions" value-key="value" class="w-full sm:w-56" :aria-label="filter.label" />
        <UButton v-if="filtering" variant="ghost" color="neutral" icon="i-heroicons-x-mark" @click="clearFilters">Clear filters</UButton>
        <span class="admin-toolbar__note">
          <template v-if="filtering">Showing {{ shown.length }} of {{ items.length }}</template>
          <template v-else>{{ lastUpdatedText }}</template>
        </span>
      </div>

      <div v-if="selected.size" class="admin-bulkbar">
        <span>{{ selected.size }} selected</span>
        <UButton size="sm" color="error" variant="soft" icon="i-heroicons-trash" @click="bulkRemoval.ask(selected.size)">Delete {{ selected.size }}</UButton>
        <UButton size="sm" variant="ghost" color="neutral" @click="selected.clear()">Clear selection</UButton>
      </div>

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <AdminStringTable
        v-else-if="shown.length"
        :items="shown"
        :columns="columns"
        :selected="selected"
        :drag-idx="dragIdx"
        :drag-over-idx="dragOverIdx"
        :all-selected="isAllSelected(shown)"
        :some-selected="isSomeSelected(shown)"
        @toggle-select="toggleSelect"
        @toggle-select-all="toggleSelectAll(shown)"
        @drag-start="onDragStart"
        @drag-over="dragOverIdx = $event"
        @drop="(event, idx) => onDrop(event, idx, shown)"
        @drag-end="resetDrag"
        @toggle-visibility="toggleVisibility"
        @edit="openEdit"
        @copy="copyString"
        @delete="removal.ask"
      >
        <template v-for="col in columns" :key="col.key" #[`cell-${col.key}`]="{ item }"><slot :name="`cell-${col.key}`" :item="item" /></template>
      </AdminStringTable>
      <AdminEmptyState v-else-if="filtering" title="No matches" description="No entry matches the search or filter." />
      <AdminEmptyState v-else :title="`No ${config.entityNamePlural} yet`" description="Entries appear on the public strings page as soon as they are visible." />
    </div>

    <AdminDialog
      v-model:open="modalOpen"
      :title="`${editingItem ? 'Edit' : 'New'} ${config.entityName}`"
      submit-label="Save"
      :busy="saving"
      :error="formError"
      wide
      @submit="submit"
    >
      <slot name="form" :form="form" :original="editingItem" :saving="saving" />
      <div class="admin-form-grid">
        <AdminField label="Sort order"><UInput v-model.number="form.sortOrder" type="number" :disabled="saving" /></AdminField>
        <AdminSwitch v-model="form.isVisible" label="Visible" description="Listed on the public site." :disabled="saving" />
      </div>
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" :title="`Delete ${config.entityName}?`" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target ? describe(removal.target) : '' }}</strong> will be permanently deleted.
    </AdminConfirm>
    <AdminConfirm v-model:open="bulkRemoval.open" :title="`Delete ${selected.size} ${config.entityNamePlural}?`" :confirm-label="`Delete ${selected.size}`" :busy="bulkRemoval.busy" @confirm="bulkRemoval.confirm">
      This action cannot be undone.
    </AdminConfirm>
  </div>
</template>
