<!-- Import string field: edit, preview with its size, diff against the saved string. -->
<template>
  <div class="admin-field" role="group" :aria-label="label">
    <span class="admin-field__label">{{ label }}</span>
    <AdminTabs v-model="mode" :tabs="tabs" :label="`${label}: view`" />

    <UTextarea
      v-if="mode === 'edit'"
      :model-value="modelValue || ''"
      :rows="rows"
      :disabled="disabled"
      class="w-full font-mono"
      :aria-label="label"
      :placeholder="placeholder"
      @update:model-value="onInput"
    />

    <template v-else-if="mode === 'preview'">
      <p class="admin-field__hint">{{ stats.chars.toLocaleString() }} chars · {{ stats.lines.toLocaleString() }} lines · {{ stats.bytes.toLocaleString() }} bytes</p>
      <pre class="admin-code">{{ modelValue || '–' }}</pre>
    </template>

    <template v-else>
      <p class="admin-field__hint">{{ hasChanges ? `+${added} / −${removed} lines` : 'No changes vs saved string.' }}</p>
      <pre class="admin-code"><span v-for="(line, i) in lines" :key="i" class="admin-diff__line" :data-diff="{ add: 'add', remove: 'del', equal: 'same' }[line.op]">{{ { add: '+ ', remove: '- ', equal: '  ' }[line.op] }}{{ line.text }}</span></pre>
    </template>
  </div>
</template>

<script setup lang="ts">
import { diffLines, stringStats, type DiffLine } from '~/utils/stringDiff'

const props = withDefaults(defineProps<{
  modelValue?: string | null
  original?: string | null
  label?: string
  placeholder?: string
  rows?: number
  disabled?: boolean
}>(), {
  modelValue: '',
  original: null,
  label: 'Import String *',
  placeholder: 'Import string...',
  rows: 6,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const mode = ref<'edit' | 'preview' | 'diff'>('edit')
const tabs = computed(() => [
  { id: 'edit' as const, label: 'Edit' },
  { id: 'preview' as const, label: 'Preview' },
  ...(canDiff.value ? [{ id: 'diff' as const, label: 'Diff' }] : []),
])

const canDiff = computed(() => props.original != null)
const stats = computed(() => stringStats(props.modelValue || ''))
const lines = computed<DiffLine[]>(() => diffLines(props.original || '', props.modelValue || ''))
const added = computed(() => lines.value.filter(l => l.op === 'add').length)
const removed = computed(() => lines.value.filter(l => l.op === 'remove').length)
const hasChanges = computed(() => added.value > 0 || removed.value > 0)

function onInput(value: string | number) {
  emit('update:modelValue', String(value ?? ''))
}

watch(() => props.original, () => {
  if (mode.value === 'diff' && !canDiff.value) mode.value = 'edit'
})
</script>
