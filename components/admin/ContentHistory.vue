<!-- Previous values of the published fields; Restore puts one back live. -->
<template>
  <AdminPanel title="History" :description="`Previous values for ${label}. Restore puts one back live; the replaced value is kept too.`">
    <p v-if="loading" class="admin-loading">Loading…</p>
    <p v-else-if="!items.length" class="admin-note" data-testid="content-history-empty">No earlier versions yet.</p>
    <table v-else class="admin-table" data-testid="content-history">
      <thead>
        <tr><th>Field</th><th>Value</th><th>Changed</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="rev in items" :key="rev.id">
          <td class="font-mono">{{ rev.page }} · {{ rev.section }} · {{ rev.key }}</td>
          <td class="admin-table__wide break-words">{{ excerpt(rev.value) }}</td>
          <td class="whitespace-nowrap">{{ adminDateTime(rev.createdAt) }}<template v-if="rev.username"> · {{ rev.username }}</template></td>
          <td class="admin-table__actions">
            <UButton
              size="xs"
              variant="ghost"
              color="neutral"
              :disabled="rev.value === rev.current || restoring !== null"
              :loading="restoring === rev.id"
              :aria-label="`Restore ${rev.section} ${rev.key} from ${adminDateTime(rev.createdAt)}`"
              data-testid="content-history-restore"
              @click="restore(rev)"
            >
              {{ rev.value === rev.current ? 'Current' : 'Restore' }}
            </UButton>
          </td>
        </tr>
      </tbody>
    </table>
  </AdminPanel>
</template>

<script setup lang="ts">
import { plainTextPreview } from '~/utils/richText'

interface Revision {
  id: number
  page: string
  section: string
  key: string
  value: string | null
  current: string | null
  createdAt: string
  username?: string | null
}

const props = defineProps<{ pages: string[], label?: string }>()
const emit = defineEmits<{ restored: [] }>()
const { apiFetch } = useApi()
const toast = useToast()
const items = ref<Revision[]>([])
const loading = ref(true)
const restoring = ref<number | null>(null)

function excerpt(value: string | null) {
  if (value === null) return '(default text)'
  return plainTextPreview(value, 160) || '(empty)'
}

async function load() {
  loading.value = true
  try {
    const q = props.pages.map(p => `page=${encodeURIComponent(p)}`).join('&')
    items.value = await apiFetch<Revision[]>(`/api/v1/admin/content/revisions?${q}`)
  } catch {
    items.value = []
  } finally {
    loading.value = false
  }
}

async function restore(rev: Revision) {
  restoring.value = rev.id
  try {
    await apiFetch(`/api/v1/admin/content/revisions/${rev.id}/restore`, { method: 'POST' })
    toast.add({ title: 'Restored', color: 'success' })
    emit('restored')
    await load()
  } catch {
    toast.add({ title: 'Restore failed', color: 'error' })
  } finally {
    restoring.value = null
  }
}

watch(() => props.pages.join(','), load)
onMounted(load)
</script>
