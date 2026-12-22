<script setup lang="ts" generic="T extends { id: number, isVisible: boolean, name?: string }">
defineProps<{
  items: T[]
  columns: Array<{ key: string, label: string }>
  selected: Set<number>
  dragIdx: number | null
  dragOverIdx: number | null
  allSelected: boolean
  someSelected: boolean
}>()

defineEmits<{
  'toggle-select': [id: number]
  'toggle-select-all': []
  'drag-start': [event: DragEvent, idx: number]
  'drag-over': [idx: number]
  'drop': [event: DragEvent, idx: number]
  'drag-end': []
  'toggle-visibility': [item: T]
  'edit': [item: T]
  'copy': [item: T]
  'delete': [item: T]
}>()

const nameOf = (item: T) => item.name ?? `entry ${item.id}`
</script>

<template>
  <table class="admin-table">
    <thead>
      <tr>
        <th class="w-14">
          <input type="checkbox" class="ml-6" aria-label="Select all" :checked="allSelected" :indeterminate="someSelected && !allSelected" @change="$emit('toggle-select-all')">
        </th>
        <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
        <th class="w-20">Visible</th>
        <th class="admin-table__actions">Actions</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(item, idx) in items"
        :key="item.id"
        :class="{ 'opacity-50': dragIdx === idx, 'admin-table__drop': dragOverIdx === idx }"
        draggable="true"
        @dragstart="$emit('drag-start', $event, idx)"
        @dragover.prevent="$emit('drag-over', idx)"
        @drop.prevent="$emit('drop', $event, idx)"
        @dragend="$emit('drag-end')"
      >
        <td>
          <span class="flex items-center gap-2">
            <UIcon name="i-heroicons-bars-2" class="h-4 w-4 shrink-0 cursor-grab text-mg-fg-subtle" title="Drag to reorder" />
            <input type="checkbox" :aria-label="`Select ${nameOf(item)}`" :checked="selected.has(item.id)" @change="$emit('toggle-select', item.id)">
          </span>
        </td>
        <td v-for="(col, i) in columns" :key="col.key" :class="i === 0 ? 'admin-table__main' : ''">
          <button v-if="i === 0" type="button" class="admin-link" @click="$emit('edit', item)"><slot :name="`cell-${col.key}`" :item="item" /></button>
          <slot v-else :name="`cell-${col.key}`" :item="item" />
        </td>
        <td><USwitch :model-value="item.isVisible" size="sm" :aria-label="`${nameOf(item)} visible on the site`" @update:model-value="$emit('toggle-visibility', item)" /></td>
        <td class="admin-table__actions">
          <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${nameOf(item)}`" @click="$emit('edit', item)" />
          <AdminIconButton icon="i-heroicons-clipboard-document" :label="`Copy ${nameOf(item)}`" @click="$emit('copy', item)" />
          <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${nameOf(item)}`" @click="$emit('delete', item)" />
        </td>
      </tr>
    </tbody>
  </table>
</template>
