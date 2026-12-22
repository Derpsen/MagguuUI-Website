<!-- Passkeys of the signed-in account: add, rename, delete. -->
<template>
  <AdminPanel title="My passkeys" description="Sign in without a password on trusted devices.">
    <template #actions>
      <UButton v-if="supported" size="sm" variant="soft" icon="i-heroicons-plus" :loading="registering" @click="register">Add passkey</UButton>
    </template>

    <p v-if="!supported" class="admin-note">This browser does not support passkeys.</p>
    <p v-else-if="loading && !passkeys.length" class="admin-loading">Loading…</p>
    <table v-else-if="passkeys.length" class="admin-table">
      <thead>
        <tr><th>Device</th><th>Created</th><th>Last used</th><th class="admin-table__actions">Actions</th></tr>
      </thead>
      <tbody>
        <tr v-for="passkey in passkeys" :key="passkey.id">
          <td class="admin-table__main">
            <form v-if="editing === passkey.id" class="flex max-w-sm items-center gap-2" @submit.prevent="rename(passkey)">
              <UInput v-model="name" size="sm" class="flex-1" aria-label="Passkey name" autofocus @keydown.esc="editing = null" />
              <UButton type="submit" size="xs">Save</UButton>
              <UButton size="xs" variant="ghost" color="neutral" @click="editing = null">Cancel</UButton>
            </form>
            <template v-else>{{ passkey.deviceName }}</template>
          </td>
          <td class="whitespace-nowrap" data-label="Created">{{ adminDate(passkey.createdAt) }}</td>
          <td class="whitespace-nowrap" data-label="Last used">{{ timeAgo(passkey.lastUsed) || 'never' }}</td>
          <td class="admin-table__actions">
            <AdminIconButton icon="i-heroicons-pencil-square" :label="`Rename ${passkey.deviceName}`" @click="editing = passkey.id; name = passkey.deviceName" />
            <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${passkey.deviceName}`" @click="removal.ask(passkey)" />
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="admin-note">No passkeys registered.</p>

    <AdminConfirm v-model:open="removal.open" title="Delete passkey?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.deviceName }}</strong> will be removed permanently.
    </AdminConfirm>
  </AdminPanel>
</template>

<script setup lang="ts">
import type { PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/browser'

interface Passkey {
  id: number
  deviceName: string
  createdAt: string | number
  lastUsed: string | number | null
}

const toast = useToast()
const { apiFetch } = useApi()

const passkeys = ref<Passkey[]>([])
const loading = ref(true)
const supported = ref(true)
const registering = ref(false)
const editing = ref<number | null>(null)
const name = ref('')

async function load() {
  loading.value = true
  try {
    passkeys.value = await apiFetch<Passkey[]>('/api/v1/admin/passkeys')
  } catch {
    passkeys.value = []
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  supported.value = Boolean(window.PublicKeyCredential)
  void load()
})

async function register() {
  registering.value = true
  try {
    const optionsJSON = await apiFetch<PublicKeyCredentialCreationOptionsJSON>('/api/v1/auth/webauthn/register-options', { method: 'POST' })
    const { startRegistration } = await import('@simplewebauthn/browser')
    const credential = await startRegistration({ optionsJSON })
    const deviceName = window.prompt('Name this passkey (for example "MacBook Pro")') || 'Passkey'
    await apiFetch('/api/v1/auth/webauthn/register-verify', { method: 'POST', body: { credential, deviceName } })
    toast.add({ title: 'Passkey registered', color: 'success' })
    await load()
  } catch (error) {
    if (asApiError(error).name === 'NotAllowedError') toast.add({ title: 'Passkey registration cancelled', color: 'neutral' })
    else toast.add({ title: errorMessage(error, 'Failed to register passkey'), color: 'error' })
  } finally {
    registering.value = false
  }
}

async function rename(passkey: Passkey) {
  const deviceName = name.value.trim()
  if (!deviceName) return
  try {
    await apiFetch(`/api/v1/admin/passkeys/${passkey.id}`, { method: 'PUT', body: { deviceName } })
    editing.value = null
    await load()
  } catch (error) {
    toast.add({ title: errorMessage(error, 'Failed to rename passkey'), color: 'error' })
  }
}

const removal = useConfirm<Passkey>({
  run: async (passkey) => { await apiFetch(`/api/v1/admin/passkeys/${passkey.id}`, { method: 'DELETE' }); await load() },
  done: 'Passkey deleted',
  failed: 'Failed to delete passkey',
})
</script>
