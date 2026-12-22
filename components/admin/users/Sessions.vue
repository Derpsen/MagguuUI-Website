<!-- Users page: signed-in devices, end one or all others. -->
<template>
  <div>
    <div v-if="sessions.length > 1" class="admin-toolbar">
      <span class="admin-toolbar__note">{{ sessions.length }} signed-in devices</span>
      <UButton size="sm" variant="soft" color="error" @click="othersRemoval.ask(sessions.length - 1)">End all others</UButton>
    </div>

    <p v-if="loading && !sessions.length" class="admin-loading">Loading…</p>
    <table v-else-if="sessions.length" class="admin-table">
      <thead>
        <tr><th>Device</th><th>Browser / OS</th><th>IP address</th><th>Last active</th><th>Created</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="session in sessions" :key="session.id">
          <td class="admin-table__main">{{ DEVICE_LABEL[session.deviceType] ?? 'Desktop' }}</td>
          <td>{{ session.browser || 'Unknown' }} / {{ session.os || 'Unknown' }}</td>
          <td class="font-mono">{{ session.ipAddress || '–' }}</td>
          <td class="whitespace-nowrap" data-label="Active">{{ timeAgo(session.lastActive) }}</td>
          <td class="whitespace-nowrap" data-label="Created">{{ adminDate(session.createdAt) }}</td>
          <td class="admin-table__actions">
            <span v-if="session.isCurrent" class="text-mg-fg-muted">This device</span>
            <UButton v-else size="xs" variant="ghost" color="error" @click="end(session.id)">End</UButton>
          </td>
        </tr>
      </tbody>
    </table>
    <AdminEmptyState v-else title="No active sessions" />

    <AdminConfirm v-model:open="othersRemoval.open" title="End all other sessions?" confirm-label="End all" :busy="othersRemoval.busy" @confirm="othersRemoval.confirm">
      All other devices will be signed out.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
interface Session {
  id: number
  browser: string
  os: string
  deviceType: string
  ipAddress: string
  lastActive: string | number
  createdAt: string | number
  isCurrent: boolean
}

const DEVICE_LABEL: Record<string, string> = { mobile: 'Mobile', tablet: 'Tablet' }
const toast = useToast()
const { apiFetch } = useApi()

const sessions = ref<Session[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    sessions.value = await apiFetch<Session[]>('/api/v1/admin/sessions')
  } catch (error) {
    sessions.value = []
    toast.add({ title: errorMessage(error, 'Could not load the sessions'), color: 'error' })
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function end(id: number) {
  try {
    await apiFetch(`/api/v1/admin/sessions/${id}`, { method: 'DELETE' })
    toast.add({ title: 'Session ended', color: 'success' })
    await load()
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Failed to end session'), color: 'error' })
  }
}

const othersRemoval = useConfirm<number>({
  run: async () => { await apiFetch('/api/v1/admin/sessions/revoke-others', { method: 'POST' }); await load() },
  done: count => `${count} session(s) ended`,
  failed: 'Failed to end sessions',
})
</script>
