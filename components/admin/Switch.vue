<!-- On/off setting: text left, switch right, the whole row is the click target. -->
<template>
  <label class="admin-switch">
    <span class="min-w-0">
      <span class="admin-switch__title">{{ label }}</span>
      <span v-if="description" class="admin-switch__text">{{ description }}</span>
    </span>
    <USwitch v-model="on" :aria-label="label" :disabled="disabled" />
  </label>
</template>

<script setup lang="ts">
defineProps<{ label: string, description?: string, disabled?: boolean }>()
const on = defineModel<boolean>({ required: true })
</script>
