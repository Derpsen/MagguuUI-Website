<!-- Unsaved edits: always at the bottom of the window, so nothing jumps when it appears. Ctrl/Cmd+S saves. -->
<template>
  <Transition name="admin-savebar">
    <div v-if="show" class="admin-savebar" role="region" aria-label="Unsaved changes">
      <div class="min-w-0">
        <p class="admin-savebar__title">Unsaved changes</p>
        <p v-if="description" class="admin-savebar__text">{{ description }}</p>
      </div>
      <div class="admin-savebar__actions">
        <slot name="actions" />
        <UButton icon="i-heroicons-check" :loading="saving" :data-testid="testid" aria-keyshortcuts="Control+S Meta+S" @click="$emit('save')">{{ label }}</UButton>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  show: boolean
  saving?: boolean
  description?: string
  label?: string
  testid?: string
}>(), { label: 'Save', description: undefined, testid: undefined })
const emit = defineEmits<{ save: [] }>()

function onKeydown(event: KeyboardEvent) {
  if (event.key.toLowerCase() !== 's' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
  event.preventDefault()
  if (props.show && !props.saving) emit('save')
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>
