<!-- Strip above a content form while the draft differs from the live site: Publish or Discard. -->
<template>
  <div v-if="count > 0 || dirty" class="admin-draftbar" role="status" data-testid="draft-bar">
    <p class="min-w-0" data-testid="draft-status">
      <strong>Unpublished changes.</strong>
      <template v-if="count > 0">
        {{ count }} {{ count === 1 ? 'field differs' : 'fields differ' }} from the live site<template v-if="updatedAt">, draft saved {{ adminDateTime(updatedAt) }}</template>.
      </template>
      <template v-else> No draft saved yet.</template>
      <template v-if="dirty"> You have edits that are not saved as a draft.</template>
    </p>
    <div class="admin-draftbar__actions">
      <UButton size="sm" variant="ghost" color="neutral" :disabled="busy || count === 0" data-testid="draft-discard" @click="confirming = true">Discard draft</UButton>
      <UButton size="sm" :loading="publishing" :disabled="busy" data-testid="draft-publish" @click="emit('publish')">Publish</UButton>
    </div>
    <AdminConfirm v-model:open="confirming" title="Discard the saved draft?" confirm-label="Discard" testid="draft-discard-confirm" @confirm="confirm">
      The form goes back to what the live site shows.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  count: number
  /** Unix seconds of the last draft save. */
  updatedAt?: number | null
  /** The form holds edits that are not saved as a draft yet. */
  dirty?: boolean
  publishing?: boolean
  discarding?: boolean
}>()
const emit = defineEmits<{ publish: [], discard: [] }>()

const confirming = ref(false)
const busy = computed(() => !!props.publishing || !!props.discarding)

function confirm() {
  confirming.value = false
  emit('discard')
}
</script>
