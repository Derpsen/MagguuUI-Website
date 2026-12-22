<!-- "Are you sure?" for the page's `useConfirm` state. The slot says what happens. -->
<template>
  <AdminDialog v-model:open="open" :title="title" :submit-label="confirmLabel" :submit-testid="testid" :busy="busy" danger @submit="$emit('confirm')">
    <p><slot /></p>
  </AdminDialog>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string, confirmLabel?: string, busy?: boolean, testid?: string }>(), { confirmLabel: 'Delete', testid: undefined })
defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { required: true })
</script>
