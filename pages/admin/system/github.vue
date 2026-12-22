<template>
  <div class="admin-page">
    <AdminPageHeader title="GitHub Sync" description="Repository connection, release check, nightly job and import/export.">
      <template #actions>
        <UButton icon="i-heroicons-arrow-path" variant="ghost" color="neutral" :loading="statusLoading" @click="loadStatus">Refresh</UButton>
        <UButton icon="i-heroicons-arrow-up-tray" :loading="pushing" :disabled="!status?.configured" title="Starts the sync workflow in the repository" @click="doPush">Trigger sync</UButton>
      </template>
    </AdminPageHeader>

    <UAlert v-if="pushError" color="error" variant="subtle" title="Last push failed" :description="[pushError, pushErrorHint].filter(Boolean).join(' – ')" />

    <dl class="admin-facts" data-testid="admin-github-scheduled-panel">
      <div>
        <dt>Repository</dt>
        <dd>
          {{ status?.repo || (statusLoading ? 'Loading…' : 'Not configured') }}
          <UBadge v-if="status && !status.configured" color="error" variant="subtle" size="sm">offline</UBadge>
          <p v-if="testResult" class="admin-facts__sub" :class="testResult.success ? '' : 'text-mg-danger'">{{ testSummary }}</p>
        </dd>
        <UButton size="xs" variant="soft" color="neutral" :loading="testing" :disabled="!status?.configured" @click="testConnection">Test connection</UButton>
      </div>
      <div>
        <dt>Release</dt>
        <dd>
          Site {{ versionInfo.local ? `v${versionInfo.local}` : '–' }} · GitHub {{ versionInfo.github ? `v${versionInfo.github}` : '–' }}
          <span v-if="versionInfo.github" :class="versionInfo.isUpToDate ? 'text-mg-fg-muted' : 'text-mg-warn'">{{ versionInfo.isUpToDate ? '(up to date)' : '(differs)' }}</span>
          <p class="admin-facts__sub">
            <template v-if="versionCheckDetails?.releaseName">{{ versionCheckDetails.releaseName }}, {{ adminDateTime(versionCheckDetails.publishedAt) }} · </template>
            Last check {{ adminDateTime(status?.lastCheck) }}
          </p>
        </dd>
        <UButton size="xs" variant="soft" color="neutral" :loading="checking" :disabled="!status?.configured" @click="doVersionCheck">Check release</UButton>
      </div>
      <div>
        <dt>Nightly job</dt>
        <dd>
          <p data-testid="admin-github-scheduled" :class="status?.scheduledRun?.status === 'error' ? 'text-mg-danger' : status?.scheduledRun?.status === 'partial' ? 'text-mg-warn' : ''">
            <template v-if="status?.scheduledRun">
              Scheduled {{ status.scheduledRun.status }} {{ formatBerlinTime(status.scheduledRun.at) }}<template v-if="status.scheduledRun.reason"> — {{ status.scheduledRun.reason }}</template>
            </template>
            <template v-else>No scheduled run yet</template>
          </p>
          <p v-if="status?.nextRunAt" class="admin-facts__sub" data-testid="admin-github-scheduled-next">Next {{ formatBerlinTime(status.nextRunAt) }}</p>
        </dd>
      </div>
      <div>
        <dt>Data</dt>
        <dd>Pull profiles from the repository, or move all admin data as JSON.</dd>
        <div class="flex flex-wrap gap-1.5">
          <UButton size="xs" variant="soft" color="neutral" :loading="pullingProfiles" :disabled="!status?.configured" @click="doPullProfiles">Pull profiles</UButton>
          <UButton size="xs" variant="soft" color="neutral" @click="doExport">Export backup</UButton>
          <UButton size="xs" variant="soft" color="neutral" @click="importOpen = true">Import backup</UButton>
        </div>
      </div>
    </dl>

    <AdminGithubSyncHistory v-model:page="syncPage" :syncs="status?.recentSyncs ?? []" :loading="statusLoading" :total-pages="status?.syncTotalPages ?? 1" />
    <AdminGithubImportDialog v-model:open="importOpen" @imported="loadStatus" />
  </div>
</template>

<script setup lang="ts">
import type { SyncEntry } from "~/components/admin/github/SyncHistory.vue"
import { formatBerlinTime } from "~/utils/githubSchedule"

definePageMeta({ layout: "admin" })

const toast = useToast()
const { apiFetch } = useApi()
const { refresh: refreshNotifications } = useAdminNotifications()

interface StatusData {
  configured: boolean
  repo: string
  latestVersion: string | null
  localVersion: string | null
  lastCheck: string | null
  scheduledRun: { at: string, status: "ok" | "error" | "skipped" | "partial", reason: string } | null
  nextRunAt: string | null
  syncTotalPages: number
  recentSyncs: SyncEntry[]
}
interface TestData {
  rateLimit?: { remaining?: number, limit?: number }
  permissions?: { push?: boolean, admin?: boolean }
  webhookSecretConfigured?: boolean
}
interface TestResult { success: boolean, data?: TestData, error?: string }
interface VersionCheckDetails { latestVersion?: string, localVersion?: string | null, releaseName?: string, publishedAt?: string }

const status = ref<StatusData | null>(null)
const statusLoading = ref(false)
const testResult = ref<TestResult | null>(null)
const testing = ref(false)
const checking = ref(false)
const versionCheckDetails = ref<VersionCheckDetails | null>(null)
const pushing = ref(false)
const pullingProfiles = ref(false)
const importOpen = ref(false)
const syncPage = ref(1)

const versionInfo = computed(() => {
  const github = versionCheckDetails.value?.latestVersion || status.value?.latestVersion || null
  const local = versionCheckDetails.value?.localVersion || status.value?.localVersion || null
  return { github, local, isUpToDate: !!(local && github && local === github) }
})

const testSummary = computed(() => {
  const { success, data, error } = testResult.value ?? {}
  if (!success) return error
  const flag = (on?: boolean) => on ? "yes" : "no"
  return `Connection works. Push ${flag(data?.permissions?.push)}, admin ${flag(data?.permissions?.admin)}, webhook secret ${data?.webhookSecretConfigured ? "set" : "missing"}, rate limit ${data?.rateLimit?.remaining ?? 0} of ${data?.rateLimit?.limit ?? 0} left.`
})

// Push error feedback — populated when doPush() fails so we can surface
// a helpful hint (Token scope, repo access, etc.) instead of a cryptic toast.
const pushError = ref<string | null>(null)
const pushErrorHint = computed(() => {
  const err = pushError.value?.toLowerCase() || ""
  if (err.includes("403") || err.includes("permission") || err.includes("scope")) {
    return "Check that the token has the \"repo\" scope (classic PAT) or \"Contents: write\" permission for this repo (fine-grained PAT)."
  }
  if (err.includes("401") || err.includes("invalid") || err.includes("expired")) {
    return "Regenerate NUXT_GITHUB_TOKEN in .env and restart the container."
  }
  if (err.includes("404") || err.includes("not found")) {
    return "Verify NUXT_GITHUB_REPO points to an existing repo and the token has access to it."
  }
  return null
})

async function loadStatus() {
  statusLoading.value = true
  try {
    status.value = await apiFetch(`/api/v1/admin/github/status?syncPage=${syncPage.value}&syncLimit=10`) as StatusData
  } catch (error: unknown) {
    toast.add({ title: errorMessage(error, "Status error"), color: "error" })
  } finally {
    statusLoading.value = false
  }
}

watch(syncPage, () => {
  loadStatus()
})

onMounted(loadStatus)

async function testConnection() {
  testing.value = true
  testResult.value = null
  try {
    const response = await $fetch<Partial<TestResult>>("/api/v1/admin/github/test", {
      method: "POST",
      credentials: "include",
    })

    if (response?.success && response?.data) {
      testResult.value = { success: true, data: response.data }
    } else {
      testResult.value = { success: false, error: response?.error || "Unknown error" }
    }
  } catch (error: unknown) {
    testResult.value = { success: false, error: errorMessage(error, "Connection failed") }
  } finally {
    testing.value = false
  }
}

async function doVersionCheck() {
  checking.value = true
  try {
    versionCheckDetails.value = await apiFetch("/api/v1/admin/version-check", { method: "POST" })
    toast.add({ title: "Version checked", color: "success" })
    await Promise.all([loadStatus(), refreshNotifications(true)])
  } catch (error: unknown) {
    toast.add({ title: errorMessage(error, "Version check failed"), color: "error" })
  } finally {
    checking.value = false
  }
}

async function doPullProfiles() {
  pullingProfiles.value = true
  try {
    interface PullSummary { created?: number, updated?: number, unchanged?: number }
    interface PullResponse { data?: { summary?: PullSummary }, summary?: PullSummary }
    const response = await apiFetch<PullResponse>("/api/v1/admin/github/pull", { method: "POST" })
    const summary = response?.data?.summary || response?.summary
    if (summary) {
      toast.add({
        title: `Pull: ${summary.created || 0} created, ${summary.updated || 0} updated, ${summary.unchanged || 0} unchanged`,
        color: (summary.created || summary.updated) ? "success" : "info",
      })
    } else {
      toast.add({ title: "Pull complete", color: "success" })
    }
    await loadStatus()
  } catch (error: unknown) {
    toast.add({ title: errorMessage(error, "Pull error"), color: "error" })
  } finally {
    pullingProfiles.value = false
  }
}

async function doPush() {
  pushing.value = true
  pushError.value = null
  try {
    await apiFetch("/api/v1/admin/github/push", { method: "POST", body: { reason: "manual-push" } })
    toast.add({ title: "GitHub sync triggered", color: "success" })
    await loadStatus()
  } catch (error: unknown) {
    const msg = errorMessage(error, "Push error")
    pushError.value = msg
    toast.add({ title: msg, color: "error" })
  } finally {
    pushing.value = false
  }
}

async function doExport() {
  try {
    const response = await $fetch("/api/v1/admin/github/export", {
      credentials: "include",
    })
    const blob = new Blob([JSON.stringify(response, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `magguuui-export-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
    toast.add({ title: "Export downloaded", color: "success" })
  } catch (error: unknown) {
    toast.add({ title: errorMessage(error, "Export error"), color: "error" })
  }
}
</script>
