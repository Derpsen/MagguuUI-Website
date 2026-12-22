<!-- Every admin dialog: title, scrolling body, footer that stays in view. With a submit label it is a form (Enter submits). -->
<template>
  <UModal v-model:open="open" :title="title" :description="description || title" :class="wide ? 'sm:max-w-3xl' : ''">
    <template #content>
      <component :is="submitLabel ? 'form' : 'div'" class="admin-dialog" :data-testid="testid" novalidate @submit.prevent="$emit('submit')">
        <header class="admin-dialog__head">
          <h2 class="admin-dialog__title">{{ title }}</h2>
          <p v-if="description" class="admin-dialog__text">{{ description }}</p>
        </header>
        <div class="admin-dialog__body">
          <slot />
          <UAlert v-if="error" color="error" variant="subtle" :title="error" :data-testid="errorTestid" />
        </div>
        <footer class="admin-dialog__foot">
          <UButton variant="ghost" color="neutral" :disabled="busy" @click="open = false">{{ submitLabel ? 'Cancel' : 'Close' }}</UButton>
          <UButton v-if="submitLabel" type="submit" :color="danger ? 'error' : 'primary'" :loading="busy" :disabled="disabled" :data-testid="submitTestid">{{ submitLabel }}</UButton>
        </footer>
      </component>
    </template>
  </UModal>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  /** Leave out for a dialog that only shows something. */
  submitLabel?: string
  busy?: boolean
  error?: string
  disabled?: boolean
  danger?: boolean
  wide?: boolean
  testid?: string
  submitTestid?: string
  errorTestid?: string
}>()
defineEmits<{ submit: [] }>()
const open = defineModel<boolean>('open', { required: true })
</script>
