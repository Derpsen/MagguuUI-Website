<!-- Label, control, hint. The label wraps the control, so every field has an accessible name without ids. -->
<template>
  <div class="admin-field">
    <!-- `group`: controls made of several buttons (rich text) must not sit inside a <label>, it would click the first one. -->
    <component :is="group ? 'div' : 'label'" class="admin-field__wrap" :role="group ? 'group' : undefined" :aria-label="group ? label : undefined">
      <span class="admin-field__label">{{ label }}</span>
      <slot />
    </component>
    <p v-if="hint || $slots.hint" class="admin-field__hint" :class="over ? 'admin-field__hint--over' : ''"><slot name="hint">{{ hint }}</slot></p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string, hint?: string, group?: boolean, /** The hint is a counter that ran over its limit. */ over?: boolean }>()
</script>
