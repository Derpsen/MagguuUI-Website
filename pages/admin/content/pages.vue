<template>
  <AdminContentEditor
    :editor="editor"
    title="Pages"
    description="About, Legal notice and Privacy text. Empty fields fall back to the built-in default. The contact email comes from Settings."
    name="pages"
    :changes="changes"
    :history-pages="[page]"
    :history-label="currentPath"
  >
    <template #actions>
      <UButton variant="ghost" color="neutral" :icon="previewOpen ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'" data-testid="pages-preview-toggle" @click="previewOpen = !previewOpen">
        {{ previewOpen ? 'Hide preview' : 'Live preview' }}
      </UButton>
    </template>
    <template #tabs>
      <AdminTabs v-model="page" :tabs="pageTabs.map(p => ({ id: p.key, label: p.label }))" label="Page" testid="pages-tab" />
    </template>

    <div class="grid gap-8" :class="previewOpen ? 'xl:grid-cols-2' : ''">
      <div class="admin-form admin-form--wide">
        <AdminPanel v-for="(keys, section) in forms[page]" :key="`${page}-${section}`" :title="sectionTitle(String(section))">
          <template v-for="(_value, key) in keys" :key="`${page}-${section}-${key}`">
            <AdminField v-if="isHtmlCopyKey(String(key))" :label="fieldLabel(String(key))" hint="HTML (p, strong, code, a, ul, li, h3, dl). Sanitized on display.">
              <UTextarea :id="fieldId(String(section), String(key))" v-model="forms[page][section]![key]" :disabled="editor.saving" :rows="6" autoresize class="font-mono" :data-testid="fieldId(String(section), String(key))" />
            </AdminField>
            <AdminField v-else :label="fieldLabel(String(key))">
              <UInput :id="fieldId(String(section), String(key))" v-model="forms[page][section]![key]" :disabled="editor.saving" :data-testid="fieldId(String(section), String(key))" />
            </AdminField>
          </template>
        </AdminPanel>
      </div>

      <aside v-if="previewOpen" class="admin-draft-preview" aria-label="Live preview" data-testid="pages-preview">
        <p class="admin-panel__title">Live preview · {{ currentPath }} · draft</p>
        <div class="admin-draft-preview__frame public-shell public-shell--flat" :class="isDark ? 'text-silver-200' : 'text-gray-800'">
          <PageViewAbout v-if="page === 'about'" :copy="previewCopy" :contact-email="contactEmail" />
          <PageViewImprint v-else-if="page === 'imprint'" :copy="previewCopy" :contact-email="contactEmail" />
          <PageViewPrivacy v-else :copy="previewCopy" />
        </div>
      </aside>
    </div>
  </AdminContentEditor>
</template>

<script setup lang="ts">
import { EDITABLE_PAGE_DEFAULTS, isHtmlCopyKey, mergePageCopy } from '~/utils/pageCopyDefaults'
import { diffContentForms, type ContentForm } from '~/utils/contentChanges'
import { overlayDrafts, type ContentTree, type DraftItem } from '~/utils/contentDrafts'
import type { EditablePageKey, PageCopyDefaults } from '~/utils/pageCopyDefaults'

definePageMeta({ layout: 'admin' })

const { apiFetch } = useApi()

const pageTabs: Array<{ key: EditablePageKey, label: string, path: string }> = [
  { key: 'about', label: 'About', path: '/about' },
  { key: 'imprint', label: 'Legal notice', path: '/imprint' },
  { key: 'privacy', label: 'Privacy', path: '/privacy' },
]

const page = useRouteTab<EditablePageKey>(pageTabs.map(p => p.key), 'about', 'page')
const currentPath = computed(() => pageTabs.find(p => p.key === page.value)?.path || '')

const isDark = useIsDark()
const siteSettings = usePublicSiteSettings()
const contactEmail = computed(() => siteSettings.value.contact_email || 'contact@magguu.xyz')
const previewOpen = ref(true)

function cloneDefaults(defaults: PageCopyDefaults): PageCopyDefaults {
  return JSON.parse(JSON.stringify(defaults))
}

const forms = reactive<Record<EditablePageKey, PageCopyDefaults>>({
  about: cloneDefaults(EDITABLE_PAGE_DEFAULTS.about),
  imprint: cloneDefaults(EDITABLE_PAGE_DEFAULTS.imprint),
  privacy: cloneDefaults(EDITABLE_PAGE_DEFAULTS.privacy),
})

const previewCopy = computed(() => mergePageCopy(EDITABLE_PAGE_DEFAULTS[page.value], forms[page.value]))

const sectionTitles: Record<string, string> = {
  header: 'Page heading',
  intro: 'What is MagguuUI?',
  features: 'What it does',
  website: 'What this website is for',
  contact: 'Contact',
  legal: 'Legal',
  operator: 'Operator',
  disclaimer: 'Disclaimer',
}

function sectionTitle(section: string) {
  if (/^s\d+$/.test(section)) return `Section ${section.slice(1)}`
  return sectionTitles[section] || section
}

function fieldLabel(key: string) {
  const labels: Record<string, string> = { eyebrow: 'Eyebrow label', title: 'Title', label: 'Label', body: 'Body', text: 'Text', lead: 'Lead-in before the email address' }
  return labels[key] || key
}

function fieldId(section: string, key: string) {
  return `page-${page.value}-${section}-${key}`
}

/** Items the form would store right now (default text is not stored: empty value = default). */
function buildItems(): DraftItem[] {
  const items: DraftItem[] = []
  for (const { key: pageKey } of pageTabs) {
    const defaults = EDITABLE_PAGE_DEFAULTS[pageKey]
    for (const [section, keys] of Object.entries(forms[pageKey])) {
      for (const [key, value] of Object.entries(keys)) {
        const stored = value.trim() === (defaults[section]?.[key] ?? '').trim() ? '' : value
        items.push({ page: pageKey, section, key, value: stored, locale: 'en', type: isHtmlCopyKey(key) ? 'html' : 'text' })
      }
    }
  }
  return items
}

const editor = useContentEditor({
  pages: pageTabs.map(p => p.key),
  serialize: () => JSON.stringify(forms),
  buildItems,
  async read(draft) {
    const published: Partial<Record<EditablePageKey, ContentTree>> = {}
    await Promise.all(pageTabs.map(async ({ key }) => {
      try {
        published[key] = await apiFetch<ContentTree>(`/api/v1/admin/content/${key}`)
      } catch {
        // Keep defaults.
      }
    }))
    // What the live site shows: used to store only the cells a draft changes.
    for (const { key } of pageTabs) forms[key] = mergePageCopy(EDITABLE_PAGE_DEFAULTS[key], published[key]?.en)
    draft.setPublished(buildItems())
    const drafts = await draft.fetchDrafts()
    for (const { key } of pageTabs) forms[key] = mergePageCopy(EDITABLE_PAGE_DEFAULTS[key], overlayDrafts(published[key], key, drafts).en)
  },
})

const changes = computed(() => {
  if (!editor.original) return []
  const before = JSON.parse(editor.original) as Record<string, ContentForm>
  return pageTabs.flatMap(({ key, label }) => diffContentForms(before[key] || {}, forms[key] as ContentForm)
    .map(c => ({ ...c, section: `${label} · ${c.section}` })))
})
</script>
