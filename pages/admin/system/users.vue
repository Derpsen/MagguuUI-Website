<template>
  <div class="admin-page">
    <AdminPageHeader title="Users" description="Accounts, your passkeys and password, signed-in devices and login attempts.">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">New User</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <AdminTabs v-model="activeTab" :tabs="tabs" label="Users sections" />
      <AdminUsersAccounts v-if="activeTab === 'accounts'" ref="accounts" />
      <AdminUsersSessions v-else-if="activeTab === 'sessions'" />
      <AdminUsersAttempts v-else />
    </div>

    <AdminDialog v-model:open="createOpen" title="New user" submit-label="Create" :busy="creating" :error="createError" @submit="create">
      <AdminField label="Username"><UInput v-model="form.username" :disabled="creating" placeholder="admin" autocomplete="off" /></AdminField>
      <AdminField label="Password"><UInput v-model="form.password" type="password" :disabled="creating" autocomplete="new-password" /></AdminField>
      <AdminField label="Role"><USelect v-model="form.role" :items="roleOptions" value-key="value" :disabled="creating" /></AdminField>
    </AdminDialog>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })

type TabId = 'accounts' | 'sessions' | 'attempts'

const toast = useToast()
const { apiFetch } = useApi()

const tabs: Array<{ id: TabId, label: string }> = [
  { id: 'accounts', label: 'Accounts' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'attempts', label: 'Login attempts' },
]
const activeTab = useRouteTab<TabId>(tabs.map(t => t.id), 'accounts')
const accounts = useTemplateRef<{ reload: () => Promise<void> }>('accounts')

const roleOptions = [
  { label: 'Admin - Full access', value: 'admin' },
  { label: 'Viewer - No admin access', value: 'viewer' },
]
const createOpen = ref(false)
const creating = ref(false)
const createError = ref('')
const form = reactive({ username: '', password: '', role: 'admin' })

function openCreate() {
  createError.value = ''
  createOpen.value = true
}

async function create() {
  if (!form.username || !form.password) {
    createError.value = 'Username and password are required.'
    return
  }
  creating.value = true
  createError.value = ''
  try {
    await apiFetch('/api/v1/admin/users', { method: 'POST', body: form })
    toast.add({ title: 'User created', color: 'success' })
    createOpen.value = false
    Object.assign(form, { username: '', password: '', role: 'admin' })
    activeTab.value = 'accounts'
    await accounts.value?.reload()
  } catch (error) {
    createError.value = errorMessage(error, 'Failed to create user')
  } finally {
    creating.value = false
  }
}
</script>
