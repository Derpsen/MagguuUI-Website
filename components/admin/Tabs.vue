<!-- Tabs and quick filters of admin pages: underline, optional count, arrow keys / Home / End. -->
<template>
  <div class="admin-tabs" role="tablist" :aria-label="label" @keydown="onKeydown">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      role="tab"
      class="admin-tabs__tab"
      :aria-selected="active === tab.id"
      :tabindex="active === tab.id ? 0 : -1"
      :data-testid="testid ? `${testid}-${tab.id}` : undefined"
      @click="active = tab.id"
    >
      {{ tab.label }}<span v-if="tab.count !== undefined" class="admin-tabs__count">{{ tab.count }}</span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
const props = defineProps<{ tabs: Array<{ id: T, label: string, count?: number }>, label: string, testid?: string }>()
const active = defineModel<T>({ required: true })

function onKeydown(event: KeyboardEvent) {
  const index = props.tabs.findIndex(t => t.id === active.value)
  const last = props.tabs.length - 1
  const target = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index <= 0 ? last : index - 1, Home: 0, End: last }[event.key]
  const next = target === undefined ? undefined : props.tabs[target]
  if (!next) return
  event.preventDefault()
  active.value = next.id
  const list = event.currentTarget as HTMLElement
  nextTick(() => list.querySelector<HTMLElement>('[aria-selected="true"]')?.focus())
}
</script>
