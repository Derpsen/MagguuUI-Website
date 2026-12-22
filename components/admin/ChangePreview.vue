<!-- Before/after of every edited field, with the save button. -->
<template>
  <AdminDialog
    v-model:open="open"
    title="Review changes"
    :description="`${changes.length} ${changes.length === 1 ? 'field' : 'fields'} changed. Saving keeps them as a draft.`"
    submit-label="Save draft"
    :busy="saving"
    :disabled="!changes.length"
    wide
    testid="change-preview"
    submit-testid="change-preview-save"
    @submit="$emit('confirm')"
  >
    <section v-for="c in changes" :key="`${c.section}.${c.key}`" class="admin-change">
      <h3 class="admin-change__title">{{ c.section }} · {{ c.key }}</h3>
      <div v-for="side in (['before', 'after'] as const)" :key="side">
        <p class="admin-field__label">{{ side === 'before' ? 'Before' : 'After' }}</p>
        <SafeHtml v-if="isHtml(c.key)" class="prose prose-sm max-w-none dark:prose-invert" :html="c[side] || '<p>(default)</p>'" />
        <p v-else class="break-words">{{ c[side] || '(default)' }}</p>
      </div>
    </section>
  </AdminDialog>
</template>

<script setup lang="ts">
import type { ContentChange } from '~/utils/contentChanges'
import { isHtmlCopyKey } from '~/utils/pageCopyDefaults'

defineProps<{ changes: ContentChange[], saving?: boolean }>()
defineEmits<{ confirm: [] }>()
const open = defineModel<boolean>('open', { default: false })

const isHtml = (key: string) => isHtmlCopyKey(key) || /text$/.test(key)
</script>
