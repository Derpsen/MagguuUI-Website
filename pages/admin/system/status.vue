<template>
  <div class="admin-page" data-testid="admin-status-notices">
    <AdminPageHeader
      title="Status notices"
      description="Maintenance and incident notices on the public status page. Resolved notices stay in the public history for 90 days and are deleted after a year."
    >
      <template #actions>
        <UButton color="neutral" variant="ghost" icon="i-heroicons-arrow-top-right-on-square" to="/status" target="_blank" rel="noopener">View public page</UButton>
        <UButton icon="i-heroicons-plus" data-testid="notice-new" @click="openCreate">New notice</UButton>
      </template>
    </AdminPageHeader>

    <p v-if="loading" class="admin-loading">Loading…</p>
    <table v-else-if="notices.length" class="admin-table" data-testid="notice-list">
      <thead>
        <tr><th>Notice</th><th>Status</th><th>Window</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="n in notices" :key="n.id" :data-testid="`notice-row-${n.id}`">
          <td class="admin-table__main">
            <button type="button" class="admin-link" @click="openEdit(n)">{{ n.title }}</button>
            <p v-if="n.body" class="admin-table__sub">{{ plainTextPreview(n.body, 160) }}</p>
          </td>
          <td>
            {{ NOTICE_KIND_LABEL[n.kind] }} · {{ NOTICE_STATUS_LABEL[n.status] }}<template v-if="n.component"> · {{ NOTICE_COMPONENT_LABEL[n.component] }}</template>
            <p class="admin-table__sub">{{ n.updates.length }} {{ n.updates.length === 1 ? 'update' : 'updates' }}</p>
          </td>
          <td>
            {{ formatStatusTime(n.startsAt) }}<template v-if="n.endsAt"> to {{ formatStatusTime(n.endsAt) }}</template>
            <p v-if="n.resolvedAt" class="admin-table__sub">resolved {{ formatStatusTime(n.resolvedAt) }}</p>
          </td>
          <td class="admin-table__actions">
            <UButton v-if="n.status !== 'resolved'" size="xs" variant="soft" :data-testid="`notice-resolve-${n.id}`" @click="openUpdate(n, 'resolved')">Resolve</UButton>
            <UButton size="xs" variant="ghost" color="neutral" :data-testid="`notice-update-${n.id}`" @click="openUpdate(n)">Add update</UButton>
            <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${n.title}`" :data-testid="`notice-edit-${n.id}`" @click="openEdit(n)" />
            <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${n.title}`" :data-testid="`notice-delete-${n.id}`" @click="removal.ask(n)" />
          </td>
        </tr>
      </tbody>
    </table>
    <AdminEmptyState v-else data-testid="notice-empty" title="No notices yet" description="The public page shows none until you create one." />

    <AdminDialog
      v-model:open="formOpen"
      :title="editing ? 'Edit notice' : 'New notice'"
      description="Public text. Do not mention internal hosts, addresses or other services."
      :submit-label="editing ? 'Save' : 'Create'"
      :busy="saving"
      :disabled="!canSave"
      :error="formError"
      wide
      testid="notice-form"
      submit-testid="notice-save"
      error-testid="notice-error"
      @submit="save"
    >
      <div class="admin-form-grid">
        <AdminField label="Type">
          <select v-model="form.kind" class="admin-select" data-testid="notice-kind">
            <option v-for="k in NOTICE_KINDS" :key="k" :value="k">{{ NOTICE_KIND_LABEL[k] }}</option>
          </select>
        </AdminField>
        <AdminField label="Affected component">
          <select v-model="form.component" class="admin-select" data-testid="notice-component">
            <option value="">None</option>
            <option v-for="c in NOTICE_COMPONENT_IDS" :key="c" :value="c">{{ NOTICE_COMPONENT_LABEL[c] }}</option>
          </select>
        </AdminField>
      </div>
      <AdminField label="Title"><UInput v-model="form.title" :maxlength="NOTICE_TITLE_MAX" data-testid="notice-title" /></AdminField>
      <div class="admin-form-grid">
        <AdminField label="Starts (your local time)"><UInput v-model="form.startsAt" type="datetime-local" data-testid="notice-start" /></AdminField>
        <AdminField label="Ends (optional)"><UInput v-model="form.endsAt" type="datetime-local" data-testid="notice-end" /></AdminField>
      </div>
      <AdminField v-if="!editing" label="Status" hint="Automatic: a maintenance window that starts later is scheduled, everything else is in progress.">
        <select v-model="form.status" class="admin-select" data-testid="notice-status">
          <option value="">Automatic</option>
          <option v-for="s in createStatuses" :key="s" :value="s">{{ NOTICE_STATUS_LABEL[s] }}</option>
        </select>
      </AdminField>
      <AdminField label="Description (Markdown)"><UTextarea v-model="form.body" :rows="5" :maxlength="NOTICE_BODY_MAX" data-testid="notice-body" /></AdminField>
      <div v-if="bodyPreview" class="admin-preview">
        <p class="admin-field__label">Preview</p>
        <SafeHtml :html="bodyPreview" class="status-notice-html" data-testid="notice-preview" />
      </div>
    </AdminDialog>

    <AdminDialog
      v-model:open="updateOpen"
      title="Add update"
      :description="`${updateTarget?.title}. Timeline entries cannot be edited or removed afterwards.`"
      submit-label="Post update"
      :busy="updating"
      :error="updateError"
      testid="notice-update-form"
      submit-testid="update-save"
      error-testid="update-error"
      @submit="saveUpdate"
    >
      <AdminField label="Status">
        <select v-model="updateForm.status" class="admin-select" data-testid="update-status">
          <option v-if="updateTarget" value="">Keep: {{ NOTICE_STATUS_LABEL[updateTarget.status] }}</option>
          <option v-for="s in updateStatuses" :key="s" :value="s">{{ NOTICE_STATUS_LABEL[s] }}</option>
        </select>
      </AdminField>
      <AdminField label="Text (Markdown)"><UTextarea v-model="updateForm.body" :rows="4" :maxlength="NOTICE_UPDATE_MAX" data-testid="update-body" /></AdminField>
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete notice?" :busy="removal.busy" testid="notice-delete-confirm" @confirm="removal.confirm">
      <strong>{{ removal.target?.title }}</strong> and its timeline are removed from the public page. Use Resolve to keep it as history.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
import {
  NOTICE_COMPONENT_IDS, NOTICE_COMPONENT_LABEL, NOTICE_KINDS, NOTICE_KIND_LABEL, NOTICE_STATUSES, NOTICE_STATUS_LABEL,
  formatStatusTime, nextNoticeStatuses,
  type StatusComponentId, type StatusNoticeKind, type StatusNoticeStatus,
} from '~/utils/publicStatus'
import { renderNoticeMarkdown } from '~/utils/noticeMarkdown'
import { plainTextPreview } from '~/utils/richText'

definePageMeta({ layout: 'admin' })
useHead({ title: 'Status notices' })

// Mirrors the server limits (server/utils/statusNoticeStore.ts); the server enforces them.
const NOTICE_TITLE_MAX = 120
const NOTICE_BODY_MAX = 2000
const NOTICE_UPDATE_MAX = 1000

interface AdminNotice {
  id: number
  kind: StatusNoticeKind
  status: StatusNoticeStatus
  title: string
  body: string
  component: StatusComponentId | null
  startsAt: string
  endsAt: string | null
  resolvedAt: string | null
  updates: Array<{ id: number, status: StatusNoticeStatus, body: string, at: string }>
}

const toast = useToast()
const { apiFetch } = useApi()

const notices = ref<AdminNotice[]>([])
const loading = ref(true)

async function load() {
  try {
    notices.value = await apiFetch<AdminNotice[]>('/api/v1/admin/status-notices')
  } catch (error) {
    notices.value = []
    toast.add({ title: errorMessage(error, 'Could not load notices'), color: 'error' })
  } finally {
    loading.value = false
  }
}
onMounted(load)
useCreateAction(openCreate)

// ─── create / edit ─────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, '0')
const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromLocalInput = (v: string) => v ? new Date(v).toISOString() : null

const formOpen = ref(false)
const editing = ref<AdminNotice | null>(null)
const saving = ref(false)
const formError = ref('')
const form = reactive({ kind: 'maintenance' as StatusNoticeKind, title: '', body: '', component: '' as StatusComponentId | '', startsAt: '', endsAt: '', status: '' as StatusNoticeStatus | '' })

const createStatuses = computed(() => NOTICE_STATUSES.filter(s => !(form.kind === 'incident' && s === 'scheduled')))
const canSave = computed(() => Boolean(form.title.trim() && form.startsAt))
const bodyPreview = computed(() => renderNoticeMarkdown(form.body))

function openCreate() {
  editing.value = null
  formError.value = ''
  Object.assign(form, { kind: 'maintenance', title: '', body: '', component: '', startsAt: toLocalInput(new Date().toISOString()), endsAt: '', status: '' })
  formOpen.value = true
}

function openEdit(n: AdminNotice) {
  editing.value = n
  formError.value = ''
  Object.assign(form, { kind: n.kind, title: n.title, body: n.body, component: n.component ?? '', startsAt: toLocalInput(n.startsAt), endsAt: toLocalInput(n.endsAt), status: '' })
  formOpen.value = true
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      kind: form.kind,
      title: form.title,
      body: form.body,
      component: form.component || null,
      startsAt: fromLocalInput(form.startsAt),
      endsAt: fromLocalInput(form.endsAt),
    }
    if (editing.value) {
      await apiFetch(`/api/v1/admin/status-notices/${editing.value.id}`, { method: 'PUT', body: payload })
    } else {
      await apiFetch('/api/v1/admin/status-notices', { method: 'POST', body: { ...payload, ...(form.status ? { status: form.status } : {}) } })
    }
    formOpen.value = false
    toast.add({ title: editing.value ? 'Notice saved' : 'Notice created', color: 'success' })
    await load()
  } catch (error) {
    formError.value = errorMessage(error, 'Could not save the notice')
  } finally {
    saving.value = false
  }
}

// ─── timeline update / resolve ─────────────────────────────────────────

const updateOpen = ref(false)
const updateTarget = ref<AdminNotice | null>(null)
const updating = ref(false)
const updateError = ref('')
const updateForm = reactive({ status: '' as StatusNoticeStatus | '', body: '' })
const updateStatuses = computed(() => updateTarget.value ? nextNoticeStatuses(updateTarget.value.status) : [])

function openUpdate(n: AdminNotice, status: StatusNoticeStatus | '' = '') {
  updateTarget.value = n
  updateError.value = ''
  Object.assign(updateForm, { status, body: '' })
  updateOpen.value = true
}

async function saveUpdate() {
  if (!updateTarget.value) return
  updating.value = true
  updateError.value = ''
  try {
    await apiFetch(`/api/v1/admin/status-notices/${updateTarget.value.id}/updates`, {
      method: 'POST',
      body: { ...(updateForm.status ? { status: updateForm.status } : {}), body: updateForm.body },
    })
    updateOpen.value = false
    toast.add({ title: 'Update posted', color: 'success' })
    await load()
  } catch (error) {
    updateError.value = errorMessage(error, 'Could not post the update')
  } finally {
    updating.value = false
  }
}

const removal = useConfirm<AdminNotice>({
  run: async (notice) => { await apiFetch(`/api/v1/admin/status-notices/${notice.id}`, { method: 'DELETE' }); await load() },
  done: 'Notice deleted',
  failed: 'Could not delete the notice',
})
</script>
