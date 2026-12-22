<template>
  <div class="admin-page">
    <AdminPageHeader title="Fields" description="Extra keys that travel with profile, WowUp and layout JSON on import and export.">
      <template #actions>
        <UButton icon="i-heroicons-plus" @click="openCreate">New Field</UButton>
      </template>
    </AdminPageHeader>

    <div>
      <AdminTabs v-model="activeTab" :tabs="tabs" label="Entity type" />

      <p v-if="loading && !allFields.length" class="admin-loading">Loading…</p>
      <table v-else-if="filteredFields.length" class="admin-table">
        <thead>
          <tr><th>Label</th><th>Field name</th><th>Type</th><th>Required</th><th class="admin-table__num">Order</th><th class="admin-table__actions">Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="field in filteredFields" :key="field.id">
            <td class="admin-table__main"><button type="button" class="admin-link" @click="openEdit(field)">{{ field.fieldLabel }}</button></td>
            <td class="font-mono">{{ field.fieldName }}</td>
            <td>{{ typeLabel(field.fieldType) }}</td>
            <td>{{ field.isRequired ? 'Required' : 'Optional' }}</td>
            <td class="admin-table__num" data-label="Order">{{ field.sortOrder }}</td>
            <td class="admin-table__actions">
              <AdminIconButton icon="i-heroicons-pencil-square" :label="`Edit ${field.fieldLabel}`" @click="openEdit(field)" />
              <AdminIconButton icon="i-heroicons-trash" danger :label="`Delete ${field.fieldLabel}`" @click="removal.ask(field)" />
            </td>
          </tr>
        </tbody>
      </table>
      <AdminEmptyState v-else title="No custom fields" :description="`None defined for ${entityTabs.find(tab => tab.value === activeTab)?.label}.`" />
    </div>

    <AdminDialog v-model:open="modalOpen" :title="editing ? 'Edit Field' : 'New Field'" :submit-label="editing ? 'Save' : 'Create'" :busy="saving" :error="formError" @submit="save">
      <AdminField label="Entity type"><USelect v-model="form.entityType" :items="entityTabs" value-key="value" :disabled="!!editing || saving" /></AdminField>
      <div class="admin-form-grid">
        <AdminField label="Label"><UInput v-model="form.fieldLabel" :disabled="saving" placeholder="e.g. Patch Version" /></AdminField>
        <AdminField label="Field name" hint="Letters, numbers and underscores only."><UInput v-model="form.fieldName" :disabled="!!editing || saving" placeholder="e.g. patch_version" /></AdminField>
        <AdminField label="Field type"><USelect v-model="form.fieldType" :items="fieldTypeOptions" value-key="value" :disabled="saving" /></AdminField>
        <AdminField label="Sort order"><UInput v-model.number="form.sortOrder" type="number" :disabled="saving" /></AdminField>
      </div>
      <AdminField v-if="form.fieldType === 'select'" label="Options" hint="One per line."><UTextarea v-model="form.optionsText" :disabled="saving" :rows="4" /></AdminField>
      <AdminSwitch v-model="form.isRequired" label="Required" description="Required fields must be filled when editors save data." :disabled="saving" />
    </AdminDialog>

    <AdminConfirm v-model:open="removal.open" title="Delete field?" :busy="removal.busy" @confirm="removal.confirm">
      <strong>{{ removal.target?.fieldLabel }}</strong> ({{ removal.target?.fieldName }}) will be removed from the schema.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "admin" })

const toast = useToast()
const { apiFetch } = useApi()

interface Field {
  id: number
  entityType: string
  fieldName: string
  fieldLabel: string
  fieldType: string
  fieldOptions: string | null
  isRequired: boolean
  sortOrder: number
}

const allFields = ref<Field[]>([])
const loading = ref(true)
const activeTab = ref("profiles")

const entityTabs = [
  { label: "Profiles", value: "profiles" },
  { label: "WowUp", value: "wowup" },
  { label: "Layouts", value: "layouts" },
]

const fieldTypeOptions = [
  { label: "Text", value: "text" },
  { label: "Textarea", value: "textarea" },
  { label: "Number", value: "number" },
  { label: "Toggle", value: "toggle" },
  { label: "Dropdown", value: "select" },
]

const modalOpen = ref(false)
const editing = ref<Field | null>(null)
const saving = ref(false)
const formError = ref("")
const form = reactive({
  entityType: "profiles",
  fieldLabel: "",
  fieldName: "",
  fieldType: "text",
  sortOrder: 0,
  isRequired: false,
  optionsText: "",
})

const tabs = computed(() => entityTabs.map(t => ({ id: t.value, label: t.label, count: allFields.value.filter(f => f.entityType === t.value).length })))
const filteredFields = computed(() => allFields.value.filter(field => field.entityType === activeTab.value))

const typeLabel = (type: string) => fieldTypeOptions.find(o => o.value === type)?.label ?? type

async function load() {
  loading.value = true

  try {
    allFields.value = await apiFetch<Field[]>("/api/v1/admin/fields")
  } catch {
    toast.add({ title: "Error", color: "error" })
    allFields.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)

function openCreate() {
  editing.value = null
  formError.value = ""
  Object.assign(form, {
    entityType: activeTab.value,
    fieldLabel: "",
    fieldName: "",
    fieldType: "text",
    sortOrder: 0,
    isRequired: false,
    optionsText: "",
  })
  modalOpen.value = true
}

function openEdit(field: Field) {
  editing.value = field
  formError.value = ""
  let optionsText = ""
  if (field.fieldOptions) {
    try {
      optionsText = JSON.parse(field.fieldOptions).join("\n")
    } catch {
      optionsText = ""
    }
  }
  Object.assign(form, {
    entityType: field.entityType,
    fieldLabel: field.fieldLabel,
    fieldName: field.fieldName,
    fieldType: field.fieldType,
    sortOrder: field.sortOrder,
    isRequired: field.isRequired,
    optionsText,
  })
  modalOpen.value = true
}

async function save() {
  if (!form.fieldLabel.trim() || !form.fieldName.trim()) {
    formError.value = "Label and field name are required"
    return
  }

  saving.value = true
  formError.value = ""

  const fieldOptions = form.fieldType === "select" && form.optionsText.trim()
    ? form.optionsText.split("\n").map(option => option.trim()).filter(Boolean)
    : undefined

  try {
    if (editing.value) {
      await apiFetch(`/api/v1/admin/fields/${editing.value.id}`, {
        method: "PUT",
        body: {
          fieldLabel: form.fieldLabel,
          fieldType: form.fieldType,
          fieldOptions,
          isRequired: form.isRequired,
          sortOrder: form.sortOrder,
        },
      })
      toast.add({ title: "Field updated", color: "success" })
    } else {
      await apiFetch("/api/v1/admin/fields", { method: "POST", body: { ...form, fieldOptions } })
      toast.add({ title: "Field created", color: "success" })
    }

    modalOpen.value = false
    await load()
  } catch (error: unknown) {
    formError.value = errorMessage(error, "Error")
  } finally {
    saving.value = false
  }
}

const removal = useConfirm<Field>({
  run: async (field) => { await apiFetch(`/api/v1/admin/fields/${field.id}`, { method: "DELETE" }); await load() },
  done: "Field deleted",
  failed: "Error",
})
</script>
