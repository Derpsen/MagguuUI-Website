<template>
  <div class="admin-page" data-testid="admin-community-presets">
    <AdminPageHeader
      title="Community presets"
      description="Strings sent in by visitors. Nothing is public until you approve it. Pending entries are deleted after 30 days, rejected ones 30 days after the review."
    >
      <template #actions>
        <UButton color="neutral" variant="ghost" icon="i-heroicons-arrow-top-right-on-square" to="/strings#community-presets" target="_blank" rel="noopener">View public list</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <AdminTabs v-model="filter" :tabs="tabs" label="Filter by status" testid="community-filter" />

      <p v-if="loading" class="admin-loading">Loading…</p>
      <table v-else-if="items.length" class="admin-table" data-testid="community-admin-list">
        <thead>
          <tr><th>Preset</th><th>Addon</th><th>Status</th><th>Sent</th><th class="admin-table__actions">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in items" :key="p.id" :data-testid="`community-row-${p.id}`" :data-status="p.status">
            <td class="admin-table__main">
              <p class="admin-table__name" data-testid="community-row-name">{{ p.name }}</p>
              <p v-if="p.note" class="admin-table__sub" data-testid="community-row-note">{{ p.note }}</p>
              <p class="admin-table__sub break-all font-mono" data-testid="community-row-preview">{{ p.stringPreview }}<template v-if="p.stringLength > p.stringPreview.length">...</template></p>
              <p class="admin-table__sub">{{ p.stringLength }} characters · hash {{ p.hash }}</p>
            </td>
            <td>{{ p.addon }}<p v-if="p.testedVersion" class="admin-table__sub">tested with version {{ p.testedVersion }}</p></td>
            <td><UBadge size="sm" variant="subtle" :color="STATUS_COLOR[p.status]">{{ STATUS_LABEL[p.status] }}</UBadge></td>
            <td class="whitespace-nowrap">{{ adminDateTime(p.createdAt) }}<p v-if="p.reviewedAt" class="admin-table__sub">reviewed {{ adminDateTime(p.reviewedAt) }}</p></td>
            <td class="admin-table__actions">
              <UButton v-if="p.status !== 'approved'" size="xs" variant="soft" :data-testid="`community-approve-${p.id}`" @click="setStatus(p, 'approved')">Approve</UButton>
              <UButton v-if="p.status !== 'rejected'" size="xs" variant="ghost" color="neutral" :data-testid="`community-reject-${p.id}`" @click="setStatus(p, 'rejected')">{{ p.status === 'approved' ? 'Unpublish and reject' : 'Reject' }}</UButton>
              <AdminIconButton icon="i-heroicons-code-bracket" :label="`View string of ${p.name}`" :data-testid="`community-full-${p.id}`" @click="openFull(p)" />
              <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit label of ${p.name}`" :data-testid="`community-edit-${p.id}`" @click="openEdit(p)" />
              <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${p.name}`" :data-testid="`community-delete-${p.id}`" @click="removal.ask(p)" />
            </td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else data-testid="community-admin-empty" :title="filter !== 'all' ? `No ${filter} submissions` : 'No submissions yet'" />
    </div>

    <AdminDialog
      v-model:open="editOpen"
      title="Edit label"
      description="Name, note and tested version are public once approved. Links are not accepted."
      submit-label="Save"
      :busy="saving"
      :disabled="!editForm.name.trim()"
      :error="editError"
      testid="community-edit-form"
      submit-testid="community-edit-save"
      error-testid="community-edit-error"
      @submit="saveEdit"
    >
      <AdminField label="Name"><UInput v-model="editForm.name" maxlength="60" data-testid="community-edit-name" /></AdminField>
      <AdminField label="Tested with version"><UInput v-model="editForm.testedVersion" maxlength="40" data-testid="community-edit-version" /></AdminField>
      <AdminField label="Note"><UTextarea v-model="editForm.note" maxlength="200" :rows="3" data-testid="community-edit-note" /></AdminField>
    </AdminDialog>

    <AdminDialog v-model:open="fullOpen" :title="fullTarget?.name ?? ''" :description="`${fullTarget?.addon} · plain text, exactly as submitted`" wide>
      <pre class="admin-code" data-testid="community-full-text">{{ fullText }}</pre>
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete submission?" :busy="removal.busy" testid="community-delete-confirm" @confirm="removal.confirm">
      <strong>{{ removal.target?.name }}</strong> is removed for good, including from the public list if it was approved.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })
useHead({ title: 'Community presets' })

type Status = 'pending' | 'approved' | 'rejected'
type Filter = Status | 'all'
interface AdminPreset {
  id: number, name: string, addon: string, note: string, testedVersion: string, status: Status
  createdAt: string, reviewedAt: string | null, stringLength: number, stringPreview: string, hash: string
}

const STATUS_COLOR = { pending: 'warning', approved: 'success', rejected: 'neutral' } as const
const STATUS_LABEL: Record<Status, string> = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }
const toast = useToast()
const { apiFetch } = useApi()

const filter = useRouteTab<Filter>(['pending', 'approved', 'rejected', 'all'], 'pending', 'status')
const items = ref<AdminPreset[]>([])
const counts = ref<Record<Status, number>>({ pending: 0, approved: 0, rejected: 0 })
const loading = ref(true)
const tabs = computed(() => [
  ...(['pending', 'approved', 'rejected'] as const).map(id => ({ id, label: STATUS_LABEL[id], count: counts.value[id] })),
  { id: 'all' as const, label: 'All' },
])
let loadTicket = 0

async function load() {
  const ticket = ++loadTicket
  const status = filter.value
  try {
    const res = await apiFetch<{ items: AdminPreset[], counts: Record<Status, number> }>(`/api/v1/admin/community-presets${status !== 'all' ? `?status=${status}` : ''}`)
    if (ticket !== loadTicket) return
    items.value = res.items
    counts.value = res.counts
  } catch (error) {
    if (ticket !== loadTicket) return
    items.value = []
    toast.add({ title: errorMessage(error, 'Could not load submissions'), color: 'error' })
  } finally {
    if (ticket === loadTicket) loading.value = false
  }
}
onMounted(load)
watch(filter, () => { loading.value = true; load() })

async function setStatus(p: AdminPreset, status: Status) {
  try {
    await apiFetch(`/api/v1/admin/community-presets/${p.id}`, { method: 'PATCH', body: { status } })
    toast.add({ title: status === 'approved' ? 'Approved' : 'Rejected', color: 'success' })
    await load()
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Could not change the status'), color: 'error' })
  }
}

// ─── edit label ────────────────────────────────────────────────────────

const editOpen = ref(false)
const editTarget = ref<AdminPreset | null>(null)
const saving = ref(false)
const editError = ref('')
const editForm = reactive({ name: '', note: '', testedVersion: '' })

function openEdit(p: AdminPreset) {
  editTarget.value = p
  editError.value = ''
  Object.assign(editForm, { name: p.name, note: p.note, testedVersion: p.testedVersion })
  editOpen.value = true
}

async function saveEdit() {
  if (!editTarget.value) return
  saving.value = true
  editError.value = ''
  try {
    await apiFetch(`/api/v1/admin/community-presets/${editTarget.value.id}`, { method: 'PATCH', body: { ...editForm } })
    editOpen.value = false
    toast.add({ title: 'Label saved', color: 'success' })
    await load()
  } catch (error) {
    editError.value = errorMessage(error, 'Could not save the label')
  } finally {
    saving.value = false
  }
}

// ─── view string ───────────────────────────────────────────────────────

const fullOpen = ref(false)
const fullTarget = ref<AdminPreset | null>(null)
const fullText = ref('')

async function openFull(p: AdminPreset) {
  fullTarget.value = p
  fullText.value = 'Loading...'
  fullOpen.value = true
  try {
    fullText.value = (await apiFetch<{ presetString: string }>(`/api/v1/admin/community-presets/${p.id}`)).presetString
  } catch (error) {
    fullText.value = errorMessage(error, 'Could not load the string')
  }
}

const removal = useConfirm<AdminPreset>({
  run: async (preset) => { await apiFetch(`/api/v1/admin/community-presets/${preset.id}`, { method: 'DELETE' }); await load() },
  done: 'Submission deleted',
  failed: 'Could not delete the submission',
})
</script>
