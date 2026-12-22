<!-- Users page, first tab: all accounts, then password and passkeys of the signed-in one. -->
<template>
  <div>
    <p v-if="loading && !users.length" class="admin-loading">Loading…</p>
    <table v-else-if="users.length" class="admin-table">
      <thead>
        <tr><th>User</th><th>Role</th><th>Created</th><th>Last login</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="user in users" :key="user.id">
          <td class="admin-table__main">
            {{ user.username }}
            <span v-if="user.id === currentUser?.id" class="font-normal text-mg-fg-muted">(you)</span>
            <UBadge v-if="user.isLocked" color="error" variant="subtle" size="sm" class="ml-1">Locked</UBadge>
          </td>
          <td>{{ user.role }}</td>
          <td class="whitespace-nowrap" data-label="Created">{{ adminDate(user.createdAt) }}</td>
          <td class="whitespace-nowrap" data-label="Last login">{{ timeAgo(user.lastLogin) || 'never' }}</td>
          <td class="admin-table__actions">
            <UButton v-if="user.isLocked" size="xs" variant="soft" @click="unlock(user)">Unlock</UButton>
            <UButton v-if="user.id === currentUser?.id" size="xs" variant="ghost" color="neutral" @click="passwordOpen = true">Change password</UButton>
            <AdminIconButton v-else icon="i-heroicons-trash" danger :label="`Delete ${user.username}`" @click="removal.ask(user)" />
          </td>
        </tr>
      </tbody>
    </table>
    <AdminEmptyState v-else title="Could not load the accounts">
      <template #actions><UButton color="neutral" variant="ghost" @click="reload">Try again</UButton></template>
    </AdminEmptyState>

    <AdminUsersPasskeys />
    <AdminUsersPasswordDialog v-model:open="passwordOpen" />
    <AdminConfirm v-model:open="removal.open" title="Delete user?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.username }}</strong> will be removed permanently.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
interface User {
  id: number
  username: string
  role: string
  lastLogin: string | null
  createdAt: string | number
  isLocked?: boolean
}

const toast = useToast()
const { apiFetch } = useApi()
const { user: currentUser } = useAuth()

const users = ref<User[]>([])
const loading = ref(true)
const passwordOpen = ref(false)

async function reload() {
  loading.value = true
  try {
    users.value = await apiFetch<User[]>('/api/v1/admin/users') || []
  } catch {
    users.value = []
  } finally {
    loading.value = false
  }
}
onMounted(reload)
defineExpose({ reload })

const removal = useConfirm<User>({
  run: async (user) => { await apiFetch(`/api/v1/admin/users/${user.id}`, { method: 'DELETE' }); await reload() },
  done: 'User deleted',
  failed: 'Failed to delete user',
})

async function unlock(user: User) {
  try {
    await apiFetch(`/api/v1/admin/users/${user.id}/unlock`, { method: 'POST' })
    toast.add({ title: `${user.username} unlocked`, color: 'success' })
    await reload()
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Failed to unlock user'), color: 'error' })
  }
}
</script>
