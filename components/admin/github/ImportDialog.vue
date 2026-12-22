<!-- Restore a JSON export: choose the file, see what is in it, merge or overwrite. -->
<template>
  <AdminDialog v-model:open="open" title="Import backup" submit-label="Import" :danger="importStrategy === 'overwrite'" :busy="importing" :disabled="!importData" :error="importError" @submit="doImport">
    <AdminField label="JSON file" :hint="importPreview"><input type="file" accept=".json" class="admin-file" @change="handleFile"></AdminField>
    <AdminField label="Strategy"><USelect v-model="importStrategy" :items="importStrategyOptions" value-key="value" /></AdminField>
    <UAlert v-if="importStrategy === 'overwrite'" color="error" variant="subtle" title="Overwrite deletes existing data before import." />
  </AdminDialog>
</template>

<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ imported: [] }>()
const toast = useToast()
const { apiFetch } = useApi()

const importData = ref<unknown>(null)
const importStrategy = ref("merge")
const importPreview = ref("")
const importError = ref("")
const importing = ref(false)

const importStrategyOptions = [
  { label: "Merge (skip existing)", value: "merge" },
  { label: "Overwrite (replace all)", value: "overwrite" },
]

// Every opening starts empty; the file input itself is recreated with the dialog.
watch(open, () => {
  importData.value = null
  importPreview.value = ""
  importError.value = ""
  importStrategy.value = "merge"
})

function handleFile(event: Event) {
  importError.value = ""
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) {
    importData.value = null
    importPreview.value = ""
    return
  }

  if (file.size > 10 * 1024 * 1024) {
    importError.value = "File too large (max 10MB)"
    importData.value = null
    importPreview.value = ""
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result as string)
      importData.value = data
      const profiles = Array.isArray(data.profiles) ? data.profiles.length : 0
      const wowup = Array.isArray(data.wowupStrings) ? data.wowupStrings.length : 0
      const layouts = Array.isArray(data.characterLayouts) ? data.characterLayouts.length : 0
      const changelogs = Array.isArray(data.changelogs) ? data.changelogs.length : 0
      const content = Array.isArray(data.siteContent) ? data.siteContent.length : 0
      const parts = []
      if (profiles) parts.push(`${profiles} profiles`)
      if (wowup) parts.push(`${wowup} wowup`)
      if (layouts) parts.push(`${layouts} layouts`)
      if (changelogs) parts.push(`${changelogs} changelogs`)
      if (content) parts.push(`${content} content rows`)
      importPreview.value = parts.join(", ") || "Valid import file"
    } catch {
      importError.value = "Invalid JSON file"
      importData.value = null
      importPreview.value = ""
    }
  }

  reader.onerror = () => {
    importError.value = "Could not read file"
  }

  reader.readAsText(file)
}

async function doImport() {
  if (!importData.value) return
  importing.value = true
  importError.value = ""

  try {
    interface ImportStats { profiles?: number, wowup?: number, layouts?: number, changelogs?: number, content?: number, skipped?: number }
    interface ImportResponse { imported?: ImportStats }
    const response = await apiFetch<ImportResponse>("/api/v1/admin/github/import", {
      method: "POST",
      body: { data: importData.value, strategy: importStrategy.value },
    })

    const imported = response?.imported || {}
    const parts = []
    if (imported.profiles) parts.push(`${imported.profiles} profiles`)
    if (imported.wowup) parts.push(`${imported.wowup} wowup`)
    if (imported.layouts) parts.push(`${imported.layouts} layouts`)
    if (imported.changelogs) parts.push(`${imported.changelogs} changelogs`)
    if (imported.content) parts.push(`${imported.content} content`)

    toast.add({
      title: parts.length ? `Import: ${parts.join(", ")} (${imported.skipped || 0} skipped)` : "No new data imported",
      color: parts.length ? "success" : "warning",
    })

    open.value = false
    emit('imported')
  } catch (error: unknown) {
    importError.value = errorMessage(error, "Import error")
  } finally {
    importing.value = false
  }
}
</script>
