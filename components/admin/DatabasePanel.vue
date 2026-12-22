<!-- Settings, "Data & Backup": what is in the database and a copy to download. -->
<template>
  <AdminPanel title="Database" :description="[info?.database?.sizeFormatted, info?.app?.nodeVersion && `Node ${info.app.nodeVersion}`, info?.app?.platform].filter(Boolean).join(' · ')">
    <template #actions>
      <UButton size="sm" variant="soft" icon="i-heroicons-arrow-down-tray" :loading="downloadingBackup" @click="downloadBackup">Download backup</UButton>
    </template>
    <AdminStats v-if="rows.length" :items="rows" />
  </AdminPanel>
</template>

<script setup lang="ts">
export interface SystemInfo {
  database?: { sizeFormatted?: string, tables?: Record<string, number> }
  app?: { version?: string, versionLabel?: string, nodeVersion?: string, platform?: string, uptimeFormatted?: string }
  activeSessions?: number
}

const props = defineProps<{ info: SystemInfo | null }>()
const toast = useToast()
const downloadingBackup = ref(false)

const TABLES = { Profiles: "profiles", WowUp: "wowupStrings", Layouts: "characterLayouts", Changelogs: "changelogs", Users: "users", Sessions: "sessions", Passkeys: "passkeys", Views: "pageViews" }
const rows = computed(() => {
  const tables = props.info?.database?.tables
  return tables ? Object.entries(TABLES).map(([label, key]) => ({ label, value: tables[key] ?? 0 })) : []
})

async function downloadBackup() {
  downloadingBackup.value = true

  try {
    const response = await fetch("/api/v1/admin/system/db-backup", {
      credentials: "include",
    })

    if (!response.ok) throw new Error("Download failed")

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = response.headers.get("content-disposition")?.match(/filename="(.+)"/)?.[1] || "magguuui-backup.db"
    document.body.appendChild(anchor)
    anchor.click()
    window.URL.revokeObjectURL(url)
    anchor.remove()
    toast.add({ title: "Backup downloaded", color: "success" })
  } catch {
    toast.add({ title: "Backup failed", color: "error" })
  } finally {
    downloadingBackup.value = false
  }
}
</script>
