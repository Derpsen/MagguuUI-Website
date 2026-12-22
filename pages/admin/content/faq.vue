<template>
  <div class="admin-page">
    <AdminPageHeader title="FAQ" description="Questions on the public FAQ page, in this order. Hidden ones stay in the admin only.">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">New Question</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <AdminTabs v-model="category" :tabs="tabs" label="Category" />

      <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
      <table v-else-if="shown.length" class="admin-table">
        <thead>
          <tr><th class="w-20">Order</th><th>Question</th><th>Category</th><th class="w-20">Visible</th><th class="admin-table__actions">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="(faq, index) in shown" :key="faq.id">
            <td class="whitespace-nowrap">
              <AdminIconButton icon="i-heroicons-chevron-up" :label="`Move up: ${faq.question}`" :disabled="index === 0 || reordering" @click="move(index, -1)" />
              <AdminIconButton icon="i-heroicons-chevron-down" :label="`Move down: ${faq.question}`" :disabled="index === shown.length - 1 || reordering" @click="move(index, 1)" />
            </td>
            <td class="admin-table__main">
              <button type="button" class="admin-link" @click="openEdit(faq)">{{ faq.question }}</button>
              <p class="admin-table__sub line-clamp-1">{{ plainTextPreview(faq.answer) }}</p>
            </td>
            <td>{{ categoryOptions.find(o => o.value === faq.category)?.label ?? faq.category }}</td>
            <td><USwitch :model-value="faq.isVisible" size="sm" :aria-label="`${faq.question} visible on the site`" @update:model-value="toggleVisibility(faq)" /></td>
            <td class="admin-table__actions">
              <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${faq.question}`" @click="openEdit(faq)" />
              <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${faq.question}`" @click="removal.ask(faq)" />
            </td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else title="No questions here" description="Create the first one or switch to another category." />
    </div>

    <AdminDialog v-model:open="formOpen" :title="editing ? 'Edit question' : 'New question'" :submit-label="editing ? 'Save' : 'Create'" :busy="saving" :error="formError" wide @submit="save">
      <AdminField label="Question"><UInput v-model="form.question" placeholder="What is MagguuUI?" /></AdminField>
      <AdminField label="Answer" group><TipTapEditor v-model="form.answer" placeholder="Write the answer..." min-height="180px" /></AdminField>
      <div class="admin-form-grid">
        <AdminField label="Category"><USelect v-model="form.category" :items="categoryOptions" value-key="value" /></AdminField>
        <AdminSwitch v-model="form.isVisible" label="Visible" description="Hidden questions stay in the admin only." />
      </div>
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete question?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.question }}</strong> will be permanently deleted.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
import { plainTextPreview } from '~/utils/richText'

definePageMeta({ layout: 'admin' })

interface FaqItem {
  id: number
  category: string
  question: string
  answer: string
  sortOrder: number
  isVisible: boolean
}

const toast = useToast()
const { apiFetch } = useApi()

const items = ref<FaqItem[]>([])
const loading = ref(true)
const category = ref('all')

const categoryOptions = [
  { label: 'General', value: 'general' },
  { label: 'Installation', value: 'installation' },
  { label: 'Addons', value: 'addons' },
  { label: 'Troubleshooting', value: 'troubleshooting' },
]
const tabs = computed(() => [
  { id: 'all', label: 'All', count: items.value.length },
  ...categoryOptions.map(o => ({ id: o.value, label: o.label, count: items.value.filter(i => i.category === o.value).length })),
])
const shown = computed(() => category.value === 'all' ? items.value : items.value.filter(i => i.category === category.value))

async function load() {
  loading.value = true
  try {
    items.value = await apiFetch<FaqItem[]>('/api/v1/admin/faqs') || []
  } catch (error) {
    items.value = []
    toast.add({ title: errorMessage(error, 'Could not load the questions'), color: 'error' })
  } finally {
    loading.value = false
  }
}
onMounted(load)

// ─── create / edit ─────────────────────────────────────────────────────

const formOpen = ref(false)
const editing = ref<FaqItem | null>(null)
const saving = ref(false)
const formError = ref('')
const form = reactive({ category: 'general', question: '', answer: '', isVisible: true })

function openCreate() {
  editing.value = null
  formError.value = ''
  Object.assign(form, { category: category.value === 'all' ? 'general' : category.value, question: '', answer: '', isVisible: true })
  formOpen.value = true
}

function openEdit(faq: FaqItem) {
  editing.value = faq
  formError.value = ''
  Object.assign(form, { category: faq.category, question: faq.question, answer: faq.answer, isVisible: faq.isVisible })
  formOpen.value = true
}

async function save() {
  if (!form.question.trim() || !form.answer.trim()) {
    formError.value = 'Question and answer are required'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    if (editing.value) await apiFetch(`/api/v1/admin/faqs/${editing.value.id}`, { method: 'PUT', body: { ...form } })
    else await apiFetch('/api/v1/admin/faqs', { method: 'POST', body: { ...form, sortOrder: items.value.length } })
    toast.add({ title: editing.value ? 'Question updated' : 'Question created', color: 'success' })
    formOpen.value = false
    await load()
  } catch (error) {
    formError.value = errorMessage(error, 'Could not save the question')
  } finally {
    saving.value = false
  }
}

const removal = useConfirm<FaqItem>({
  run: async (faq) => { await apiFetch(`/api/v1/admin/faqs/${faq.id}`, { method: 'DELETE' }); await load() },
  done: 'Question deleted',
  failed: 'Error deleting',
})

async function toggleVisibility(faq: FaqItem) {
  try {
    await apiFetch(`/api/v1/admin/faqs/${faq.id}`, { method: 'PUT', body: { isVisible: !faq.isVisible } })
    faq.isVisible = !faq.isVisible
    toast.add({ title: faq.isVisible ? 'FAQ visible' : 'FAQ hidden', color: 'success' })
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Could not change the visibility'), color: 'error' })
  }
}

// ─── order ─────────────────────────────────────────────────────────────

const reordering = ref(false)

/** Swap places with the neighbour in the current view; the stored order always covers all questions. */
async function move(index: number, direction: -1 | 1) {
  const moved = shown.value[index]
  const neighbour = shown.value[index + direction]
  if (!moved || !neighbour) return
  const full = items.value.filter(item => item.id !== moved.id)
  const at = full.findIndex(item => item.id === neighbour.id)
  full.splice(direction === 1 ? at + 1 : at, 0, moved)
  items.value = full

  reordering.value = true
  try {
    await apiFetch('/api/v1/admin/faqs/reorder', { method: 'POST', body: { items: full.map((item, i) => ({ id: item.id, sortOrder: i })) } })
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Reorder failed'), color: 'error' })
    await load()
  } finally {
    reordering.value = false
  }
}
</script>
