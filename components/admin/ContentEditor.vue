<!-- Frame of every content page: header, unpublished strip, form (slot), history, save bar and the review dialog. -->
<template>
  <div class="admin-page">
    <AdminPageHeader :title="title" :description="description">
      <template #actions><slot name="actions" /></template>
    </AdminPageHeader>

    <slot name="tabs" />

    <AdminDraftBar
      :count="editor.draftCount"
      :updated-at="editor.draftUpdatedAt"
      :dirty="editor.dirty"
      :publishing="editor.publishing"
      :discarding="editor.discarding"
      @publish="editor.publish"
      @discard="editor.discard"
    />

    <p v-if="editor.loading" class="admin-loading">Loading…</p>
    <slot v-else />

    <AdminContentHistory v-if="historyPages" :key="editor.published" :pages="historyPages" :label="historyLabel" @restored="editor.load" />

    <AdminStickyBar :show="editor.dirty" :saving="editor.saving" label="Save draft" description="Nothing goes live until you publish." :testid="`${name}-save`" @save="editor.save">
      <template v-if="changes" #actions>
        <UButton variant="ghost" color="neutral" :data-testid="`${name}-review`" @click="reviewOpen = true">Review changes</UButton>
      </template>
    </AdminStickyBar>
    <AdminChangePreview v-if="changes" v-model:open="reviewOpen" :changes="changes" :saving="editor.saving" @confirm="saveReviewed" />
  </div>
</template>

<script setup lang="ts">
import type { ContentEditor } from '~/composables/useContentDraft'
import type { ContentChange } from '~/utils/contentChanges'

const props = defineProps<{
  editor: ContentEditor
  title: string
  description: string
  /** Prefix of the test ids. */
  name: string
  /** Turns on "Review changes". */
  changes?: ContentChange[]
  /** Turns on the history below the form. */
  historyPages?: string[]
  historyLabel?: string
}>()

const reviewOpen = ref(false)
async function saveReviewed() {
  if (await props.editor.save()) reviewOpen.value = false
}
</script>
