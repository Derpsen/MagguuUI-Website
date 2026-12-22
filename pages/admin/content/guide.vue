<template>
  <AdminContentEditor :editor="editor" title="Guide" description="One intro and a short set of steps." name="guide">
    <template #tabs>
      <AdminTabs v-model="tab" :tabs="[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]" label="View" />
    </template>

    <div v-if="tab === 'edit'" class="admin-form admin-form--wide">
      <AdminPanel title="Introduction">
        <div class="admin-form-grid">
          <AdminField label="Title"><UInput v-model="form.introTitle" :disabled="editor.saving" placeholder="Installation Guide" /></AdminField>
          <AdminField label="Subtitle"><UInput v-model="form.introText" :disabled="editor.saving" placeholder="Short intro text..." /></AdminField>
        </div>
      </AdminPanel>

      <AdminPanel :title="`${form.steps.length} ${form.steps.length === 1 ? 'step' : 'steps'}`">
        <template #actions>
          <UButton v-if="form.steps.length > 1" size="sm" variant="ghost" color="neutral" @click="toggleAllSteps">{{ allExpanded ? 'Collapse all' : 'Expand all' }}</UButton>
          <UButton size="sm" variant="soft" icon="i-heroicons-plus" @click="addStep">Add step</UButton>
        </template>

        <ol class="admin-steps">
          <li v-for="(step, index) in form.steps" :key="step.id" :data-step-id="step.id">
            <div class="admin-steps__head">
              <span class="admin-steps__no" aria-hidden="true">{{ index + 1 }}</span>
              <UInput v-model="step.title" :disabled="editor.saving" :placeholder="`Step ${index + 1} title...`" :aria-label="`Title of step ${index + 1}`" class="flex-1" />
              <AdminIconButton icon="i-heroicons-chevron-up" :label="`Move step ${index + 1} up`" :disabled="index === 0" @click="moveStep(index, -1)" />
              <AdminIconButton icon="i-heroicons-chevron-down" :label="`Move step ${index + 1} down`" :disabled="index === form.steps.length - 1" @click="moveStep(index, 1)" />
              <AdminIconButton v-if="form.steps.length > 1" icon="i-heroicons-trash" danger :label="`Remove step ${index + 1}`" @click="removeStep(index)" />
              <UButton size="xs" variant="ghost" color="neutral" :aria-expanded="Boolean(expandedSteps[step.id])" :aria-label="`Text of step ${index + 1}`" @click="toggleStep(step.id)">{{ expandedSteps[step.id] ? 'Hide' : 'Edit' }}</UButton>
            </div>
            <!-- v-show: the editor normalises its HTML when it mounts, opening a step must not count as an edit. -->
            <TipTapEditor v-show="expandedSteps[step.id]" v-model="step.content" placeholder="Describe this step..." min-height="120px" />
          </li>
        </ol>
      </AdminPanel>
    </div>

    <div v-else class="admin-preview">
      <h2>{{ form.introTitle || 'Installation Guide' }}</h2>
      <p>{{ form.introText || 'No subtitle set.' }}</p>
      <template v-for="(step, index) in form.steps" :key="step.id">
        <h3>{{ index + 1 }}. {{ step.title || `Step ${index + 1}` }}</h3>
        <SafeHtml class="prose prose-sm max-w-none dark:prose-invert" :html="step.content || '<em>No content</em>'" />
      </template>
    </div>
  </AdminContentEditor>
</template>

<script setup lang="ts">
import type { ContentTree, DraftItem } from "~/utils/contentDrafts"
import { overlayDrafts } from "~/utils/contentDrafts"

definePageMeta({ layout: "admin" })

const { apiFetch } = useApi()

const tab = ref("edit")

let nextStepId = 1
let originalStepKeys: string[] = []

interface Step {
  id: number
  title: string
  content: string
}

const form = reactive({
  introTitle: "",
  introText: "",
  steps: [] as Step[],
})

const expandedSteps = reactive<Record<number, boolean>>({})
const allExpanded = computed(() => form.steps.every(s => expandedSteps[s.id]))

function toggleStep(id: number) {
  expandedSteps[id] = !expandedSteps[id]
}

function toggleAllSteps() {
  const target = !allExpanded.value
  for (const step of form.steps) {
    expandedSteps[step.id] = target
  }
}

function serializeForm(): string {
  return JSON.stringify({
    introTitle: form.introTitle,
    introText: form.introText,
    steps: form.steps.map(step => ({ title: step.title, content: step.content })),
  })
}

function addStep() {
  const id = nextStepId++
  form.steps.push({ id, title: "", content: "" })
  expandedSteps[id] = true
  nextTick(() => {
    const el = document.querySelector(`[data-step-id="${id}"]`) as HTMLElement
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

function removeStep(index: number) {
  form.steps.splice(index, 1)
}

function moveStep(index: number, direction: number) {
  const targetIndex = index + direction
  if (targetIndex < 0 || targetIndex >= form.steps.length) return
  const [item] = form.steps.splice(index, 1)
  form.steps.splice(targetIndex, 0, item)
}

type Source = Record<string, Record<string, string>> | undefined

function applySource(source: Source) {
  form.introTitle = ""
  form.introText = ""
  form.steps = []

  if (source?.intro) {
    form.introTitle = stripHtml(source.intro.title || "")
    form.introText = stripHtml(source.intro.text || "")
  }

  if (source?.steps) {
    const keys = Object.keys(source.steps)
    const stepNumbers = [...new Set(keys
      .map(key => {
        const match = key.match(/^step_(\d+)/)
        return match ? Number.parseInt(match[1]) : 0
      })
      .filter(number => number > 0))]
      .sort((a, b) => a - b)

    form.steps = stepNumbers
      .map(number => {
        const content = source.steps[`step_${number}`] || source.steps[`step_${number}_content`] || ""
        const title = source.steps[`step_${number}_title`] || ""
        const id = nextStepId++
        return { id, title: stripHtml(title), content }
      })
      .filter(step => step.content || step.title)
  }

  if (!form.steps.length) {
    form.steps = [{ id: nextStepId++, title: "", content: "" }]
  }

  // Auto-expand first step
  if (form.steps.length) expandedSteps[form.steps[0].id] = true
}

/** Items the form would store; cells of removed published steps are emptied (= deleted on publish). */
function buildItems(): DraftItem[] {
  const items: DraftItem[] = [
    { page: "guide", section: "intro", key: "title", value: form.introTitle, locale: "en" },
    { page: "guide", section: "intro", key: "text", value: form.introText, locale: "en" },
  ]

  form.steps.forEach((step, index) => {
    const number = index + 1
    items.push({ page: "guide", section: "steps", key: `step_${number}_title`, value: step.title, locale: "en" })
    items.push({ page: "guide", section: "steps", key: `step_${number}`, value: step.content, locale: "en" })
  })

  const currentKeys = new Set(items.filter(item => item.section === "steps").map(item => item.key))
  for (const key of originalStepKeys) {
    if (!currentKeys.has(key)) {
      items.push({ page: "guide", section: "steps", key, value: "", locale: "en" })
    }
  }
  return items
}

const editor = useContentEditor({
  pages: ["guide"],
  serialize: serializeForm,
  buildItems,
  async read(draft) {
    try {
      const data = await apiFetch<ContentTree>("/api/v1/admin/content/guide")
      const tree = (data?.en ? data : { en: data?.de || (data as unknown as Record<string, Record<string, string>>) || {} }) as ContentTree

      // Live content first: its step keys and values are the baseline a draft is compared with.
      applySource(tree.en)
      originalStepKeys = []
      draft.setPublished(buildItems())
      originalStepKeys = Object.keys(tree.en?.steps || {})

      const drafts = await draft.fetchDrafts()
      if (drafts.length) applySource(overlayDrafts(tree, "guide", drafts).en)
    } catch {
      form.steps = [{ id: nextStepId++, title: "", content: "" }]
    }
  },
})
</script>
