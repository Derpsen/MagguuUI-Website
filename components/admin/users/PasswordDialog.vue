<!-- Change the password of the signed-in account. -->
<template>
  <AdminDialog
    v-model:open="open"
    title="Change password"
    description="For your own account."
    submit-label="Change password"
    :busy="saving"
    :disabled="!form.current || !strength.valid"
    :error="error"
    @submit="submit"
  >
    <AdminField label="Current password"><UInput v-model="form.current" :type="visible ? 'text' : 'password'" :disabled="saving" autocomplete="current-password" /></AdminField>
    <AdminField label="New password" :hint="form.next ? strength.label : 'At least 8 characters with uppercase, lowercase and a number.'">
      <UInput v-model="form.next" :type="visible ? 'text' : 'password'" :disabled="saving" autocomplete="new-password" />
    </AdminField>
    <AdminSwitch v-model="visible" label="Show passwords" />
  </AdminDialog>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })
const toast = useToast()
const { apiFetch } = useApi()

const saving = ref(false)
const visible = ref(false)
const error = ref('')
const form = reactive({ current: '', next: '' })

const strength = computed(() => {
  const score = [form.next.length >= 8, /[A-Z]/.test(form.next), /[a-z]/.test(form.next), /[0-9]/.test(form.next)].filter(Boolean).length
  return { valid: score === 4, label: ['Add a stronger password.', 'Too weak.', 'Still weak.', 'Almost there.', 'Strong password.'][score] }
})

// Never keep a typed password around once the dialog is gone.
watch(open, () => {
  Object.assign(form, { current: '', next: '' })
  error.value = ''
  visible.value = false
})

async function submit() {
  if (!form.current || !strength.value.valid) return
  saving.value = true
  error.value = ''
  try {
    await apiFetch('/api/v1/admin/password', { method: 'PUT', body: { currentPassword: form.current, newPassword: form.next } })
    toast.add({ title: 'Password changed', color: 'success' })
    open.value = false
  } catch (e) {
    error.value = errorMessage(e, 'Current password is incorrect')
  } finally {
    saving.value = false
  }
}
</script>
