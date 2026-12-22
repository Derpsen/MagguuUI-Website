<template>
  <div class="admin-page">
    <AdminPageHeader title="News" description="Published articles appear on /news, in the sitemap and in the RSS feed. The author is always Magguu.">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">New article</UButton>
      </template>
    </AdminPageHeader>

    <p v-if="loading && !items.length" class="admin-loading">Loading…</p>
    <table v-else-if="items.length" class="admin-table">
      <thead>
        <tr><th>Article</th><th>Status</th><th>Date</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="article in items" :key="article.id">
          <td class="admin-table__main">
            <button type="button" class="admin-link" @click="openEdit(article)">{{ article.title }}</button>
            <p class="admin-table__sub line-clamp-1">{{ article.summary }}</p>
          </td>
          <td><UBadge size="sm" variant="subtle" :color="article.isPublished ? 'success' : 'warning'">{{ article.isPublished ? 'Published' : 'Unpublished' }}</UBadge></td>
          <td class="whitespace-nowrap">{{ formatNewsDate(article.publishedAt) }}</td>
          <td class="admin-table__actions">
            <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${article.title}`" @click="openEdit(article)" />
            <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${article.title}`" @click="removal.ask(article)" />
          </td>
        </tr>
      </tbody>
    </table>
    <AdminEmptyState v-else title="No news articles yet" />

    <AdminDialog v-model:open="formOpen" :title="editingId ? 'Edit article' : 'New article'" submit-label="Save" :busy="saving" :error="formError" wide @submit="save">
      <AdminField label="Title *"><UInput v-model="form.title" @update:model-value="onTitle" /></AdminField>
      <AdminField label="Slug *" hint="Lowercase letters, numbers and hyphens."><UInput v-model="form.slug" class="font-mono" @update:model-value="slugTouched = true" /></AdminField>
      <AdminField label="Summary *" :hint="`${form.summary.length}/160`"><UTextarea v-model="form.summary" :maxlength="160" :rows="2" /></AdminField>
      <AdminField label="Body (Markdown) *"><UTextarea v-model="form.body" :rows="12" /></AdminField>
      <div class="admin-form-grid">
        <AdminField label="Source URL"><UInput v-model="form.sourceUrl" placeholder="https://" /></AdminField>
        <AdminField label="Source name"><UInput v-model="form.sourceName" placeholder="Blizzard News" /></AdminField>
        <AdminField label="Published at (UTC date)"><UInput v-model="form.publishedDate" type="date" /></AdminField>
        <AdminField label="Tags"><UInput v-model="form.tagsText" placeholder="midnight, patch-12-1-5" /></AdminField>
      </div>
      <AdminSwitch v-model="form.isPublished" label="Published" description="Listed on /news, in the sitemap and in RSS." />
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete article?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.title }}</strong> will be permanently deleted.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
import type { NewsArticle } from '~/utils/news'
import { NEWS_AUTHOR, parseNewsTags } from '~/utils/news'
import { formatNewsDate, toIsoDate } from '~/utils/newsDates'

definePageMeta({ layout: 'admin' })

const { apiFetch } = useApi()
const toast = useToast()
const loading = ref(true)
const saving = ref(false)
const items = ref<NewsArticle[]>([])
const formOpen = ref(false)
const editingId = ref<number | null>(null)
const formError = ref('')
const slugTouched = ref(false)

const form = reactive({
  title: '',
  slug: '',
  summary: '',
  body: '',
  sourceUrl: '',
  sourceName: '',
  publishedDate: '',
  tagsText: '',
  isPublished: false,
})

function slugFromTitle(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120)
}

function onTitle(value: string) {
  if (!slugTouched.value && !editingId.value) form.slug = slugFromTitle(value)
}

function resetForm() {
  form.title = ''
  form.slug = ''
  form.summary = ''
  form.body = ''
  form.sourceUrl = ''
  form.sourceName = ''
  form.publishedDate = toIsoDate(Math.floor(Date.now() / 1000))
  form.tagsText = ''
  form.isPublished = false
  formError.value = ''
  slugTouched.value = false
}

async function load() {
  loading.value = true
  try {
    items.value = await apiFetch<NewsArticle[]>('/api/v1/admin/news')
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Could not load the articles'), color: 'error' })
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  resetForm()
  formOpen.value = true
}

function openEdit(article: NewsArticle) {
  editingId.value = article.id
  slugTouched.value = true
  form.title = article.title
  form.slug = article.slug
  form.summary = article.summary
  form.body = article.body
  form.sourceUrl = article.sourceUrl || ''
  form.sourceName = article.sourceName || ''
  form.publishedDate = toIsoDate(article.publishedAt)
  form.tagsText = article.tags.join(', ')
  form.isPublished = article.isPublished
  formError.value = ''
  formOpen.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  const payload = {
    title: form.title.trim(),
    slug: form.slug.trim(),
    summary: form.summary.trim(),
    body: form.body,
    sourceUrl: form.sourceUrl.trim() || null,
    sourceName: form.sourceName.trim() || null,
    publishedAt: Math.floor(new Date(`${form.publishedDate}T00:00:00.000Z`).getTime() / 1000),
    tags: parseNewsTags(form.tagsText.split(',').map(item => item.trim()).filter(Boolean)),
    isPublished: form.isPublished,
    author: NEWS_AUTHOR,
  }
  try {
    if (editingId.value) {
      await apiFetch(`/api/v1/admin/news/${editingId.value}`, { method: 'PUT', body: payload })
    } else {
      await apiFetch('/api/v1/admin/news', { method: 'POST', body: payload })
    }
    formOpen.value = false
    toast.add({ title: 'News article saved', color: 'success' })
    await load()
  } catch (error: unknown) {
    formError.value = errorMessage(error, 'Could not save the article.')
  } finally {
    saving.value = false
  }
}

const removal = useConfirm<NewsArticle>({
  run: async (article) => { await apiFetch(`/api/v1/admin/news/${article.id}`, { method: 'DELETE' }); await load() },
  done: 'News article deleted',
  failed: 'Could not delete the article',
})

onMounted(load)
</script>
