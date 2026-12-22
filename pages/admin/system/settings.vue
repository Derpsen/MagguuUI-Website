<template>
  <div class="admin-page">
    <AdminPageHeader title="Settings" description="Site defaults, access rules and tracking.">
      <template v-if="sysInfo" #meta>
        <span v-if="versionLabel" data-testid="admin-settings-build">App {{ versionLabel }}</span>
        <span v-if="sysInfo.app?.uptimeFormatted">Up {{ sysInfo.app.uptimeFormatted }}</span>
        <span>Active sessions: {{ sysInfo.activeSessions || 0 }}</span>
      </template>
    </AdminPageHeader>

    <p v-if="loading" class="admin-loading">Loading…</p>
    <!-- No form without the stored values: saving it would overwrite them with the defaults. -->
    <AdminEmptyState v-else-if="loadError" title="Could not load the settings" :description="loadError">
      <template #actions><UButton color="neutral" variant="soft" @click="load">Try again</UButton></template>
    </AdminEmptyState>

    <div v-else>
      <AdminTabs v-model="activeTab" :tabs="tabs" label="Settings sections" />

      <div class="admin-form">
        <template v-if="activeTab === 'general'">
          <AdminField label="Site name"><UInput v-model="form.site_name" :disabled="saving" placeholder="MagguuUI" /></AdminField>
          <AdminField label="Description"><UInput v-model="form.site_description" :disabled="saving" placeholder="World of Warcraft UI Configuration" /></AdminField>
          <AdminField label="Banner text" hint="Shown on every public page. Empty hides it."><UInput v-model="form.banner_text" :disabled="saving" placeholder="New update is live" /></AdminField>
          <AdminField label="Contact email" hint="Used in the legal notice."><UInput v-model="form.contact_email" :disabled="saving" placeholder="contact@magguu.xyz" /></AdminField>
          <AdminSwitch :model-value="form.maintenance_mode === 'true'" label="Maintenance mode" description="Shows a maintenance banner on the public site." :disabled="saving" @update:model-value="setFlag('maintenance_mode', $event)" />
        </template>

        <template v-else-if="activeTab === 'seo'">
          <AdminField label="Meta title" :hint="`${form.meta_title?.length || 0}/70`" :over="(form.meta_title?.length || 0) > 70"><UInput v-model="form.meta_title" :disabled="saving" placeholder="MagguuUI - WoW UI Profiles" /></AdminField>
          <AdminField label="Meta description" :hint="`${form.meta_description?.length || 0}/160`" :over="(form.meta_description?.length || 0) > 160"><UTextarea v-model="form.meta_description" :disabled="saving" :rows="3" placeholder="Standalone WoW Retail setup with optional addon integrations..." /></AdminField>
          <AdminField label="OG image URL"><UInput v-model="form.og_image_url" :disabled="saving" placeholder="https://ui.magguu.xyz/og-image.png" /></AdminField>
          <AdminField v-for="link in linkFields" :key="link.key" :label="`${link.label} link`">
            <UInput v-model="form[link.key]" :disabled="saving" :placeholder="link.placeholder" />
            <template v-if="form[link.key]" #hint><a :href="form[link.key]" target="_blank" rel="noopener" class="admin-textlink">Open {{ link.label }}</a></template>
          </AdminField>
        </template>

        <template v-else-if="activeTab === 'security'">
          <AdminField label="Session timeout"><USelect v-model="form.session_timeout_hours" aria-label="Session timeout" :items="sessionTimeoutOptions" value-key="value" :disabled="saving" /></AdminField>
          <AdminField label="Max login attempts"><USelect v-model="form.max_login_attempts" aria-label="Max login attempts" :items="loginAttemptOptions" value-key="value" :disabled="saving" /></AdminField>
          <AdminField
            label="Max login delay"
            :hint="`After ${form.max_login_attempts} failed attempts, password login for that account slows down (doubling delay, up to ${form.lockout_duration_minutes} minutes). Signed-in sessions stay valid.`"
          >
            <USelect v-model="form.lockout_duration_minutes" aria-label="Max login delay" :items="lockoutOptions" value-key="value" :disabled="saving" />
          </AdminField>
          <AdminSwitch :model-value="form.tracking_pageviews_enabled === 'true'" label="Page view tracking" description="Anonymous traffic collection for analytics." :disabled="saving" @update:model-value="setFlag('tracking_pageviews_enabled', $event)" />
          <AdminSwitch :model-value="form.tracking_copyevents_enabled === 'true'" label="Copy tracking" description="Tracks string copy events for demand signals." :disabled="saving" @update:model-value="setFlag('tracking_copyevents_enabled', $event)" />
        </template>

        <template v-else-if="activeTab === 'ads'">
          <AdminSwitch :model-value="form.adsense_enabled === 'true'" label="Enable ads" description="Show Google AdSense ads on public pages." :disabled="saving" @update:model-value="setFlag('adsense_enabled', $event)" />
          <p v-if="form.adsense_enabled === 'true' && !form.adsense_publisher_id" class="admin-note admin-note--warn">Ads are enabled but no publisher ID is set. Ads won't show until a valid publisher ID is configured.</p>
          <AdminField label="Publisher ID" hint="From your AdSense dashboard."><UInput v-model="form.adsense_publisher_id" :disabled="saving" placeholder="ca-pub-XXXXXXXXXXXXXXXX" /></AdminField>
          <AdminField label="Header slot" hint="Above the main content on public pages."><UInput v-model="form.adsense_slot_header" :disabled="saving" placeholder="1234567890" /></AdminField>
          <AdminField label="Content slot" hint="Between content sections, for example below strings and in guides."><UInput v-model="form.adsense_slot_content" :disabled="saving" placeholder="1234567890" /></AdminField>
          <AdminField label="Footer slot" hint="Above the footer on all public pages."><UInput v-model="form.adsense_slot_footer" :disabled="saving" placeholder="1234567890" /></AdminField>
        </template>

        <template v-else>
          <AdminField label="Data retention" hint="Anonymous page-view and copy detail rows are always deleted after 14 days, independent of this setting. Daily totals (no visitor codes) are kept for 400 days.">
            <USelect v-model="form.data_retention_days" aria-label="Data retention" :items="retentionOptions" value-key="value" :disabled="saving" />
          </AdminField>
          <AdminDatabasePanel :info="sysInfo" />
          <AdminPanel title="Reset" description="Fills this form with the defaults. Nothing changes on the server until you save.">
            <template #actions><UButton size="sm" color="error" variant="soft" @click="resetOpen = true">Reset to Defaults</UButton></template>
          </AdminPanel>
        </template>
      </div>
    </div>

    <AdminStickyBar :show="hasChanges" :saving="saving" @save="save" />
    <AdminConfirm v-model:open="resetOpen" title="Reset all settings?" confirm-label="Reset" @confirm="doReset">
      This fills in the defaults here. Save afterwards if you want to apply them.
    </AdminConfirm>
  </div>
</template>

<script setup lang="ts">
import type { SystemInfo } from '~/components/admin/DatabasePanel.vue'
import { SITE_SETTINGS_DEFAULTS } from '~/utils/siteSettingsDefaults'

definePageMeta({ layout: "admin" })

const toast = useToast()
const { apiFetch } = useApi()

const loading = ref(true)
const loadError = ref("")
const saving = ref(false)
const resetOpen = ref(false)
const sysInfo = ref<SystemInfo | null>(null)
const versionLabel = computed(() => sysInfo.value?.app?.versionLabel || sysInfo.value?.app?.version || '')

type TabId = 'general' | 'seo' | 'security' | 'ads' | 'data'
const tabs: Array<{ id: TabId, label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'seo', label: 'SEO & Links' },
  { id: 'security', label: 'Security' },
  { id: 'ads', label: 'Ads' },
  { id: 'data', label: 'Data & Backup' },
]
const activeTab = useRouteTab<TabId>(tabs.map(t => t.id), 'general')

const sessionTimeoutOptions = [
  { label: "12 hours", value: "12" },
  { label: "24 hours", value: "24" },
  { label: "48 hours", value: "48" },
  { label: "7 days", value: "168" },
]

const loginAttemptOptions = [
  { label: "5 attempts", value: "5" },
  { label: "10 attempts", value: "10" },
  { label: "15 attempts", value: "15" },
  { label: "20 attempts", value: "20" },
]

const lockoutOptions = [
  { label: "15 minutes", value: "15" },
  { label: "30 minutes", value: "30" },
  { label: "1 hour", value: "60" },
  { label: "2 hours", value: "120" },
]

const retentionOptions = [
  { label: "30 days", value: "30" },
  { label: "60 days", value: "60" },
  { label: "90 days", value: "90" },
  { label: "180 days", value: "180" },
]

const linkFields = [
  { key: "github_url", label: "GitHub", placeholder: "https://github.com/… (public repos only)" },
  { key: "discord_url", label: "Discord", placeholder: "https://discord.gg/..." },
  { key: "curseforge_url", label: "CurseForge", placeholder: "https://www.curseforge.com/wow/addons/..." },
]

const defaults: Record<string, string> = { ...SITE_SETTINGS_DEFAULTS }
const form = reactive<Record<string, string>>({ ...defaults })
const original = ref<Record<string, string>>({ ...defaults })
const hasChanges = computed(() => Object.keys(form).some(key => form[key] !== original.value[key]))

/** Settings are stored as text, also the switches. */
function setFlag(key: string, on: boolean) {
  form[key] = on ? 'true' : 'false'
}

async function load() {
  loading.value = true
  loadError.value = ""
  // The version line is optional, the settings are not.
  void apiFetch<SystemInfo>("/api/v1/admin/system/info").then((info) => { sysInfo.value = info }, () => { sysInfo.value = null })
  try {
    const data = await apiFetch<Record<string, string>>("/api/v1/admin/settings")
    for (const [key, value] of Object.entries(data)) {
      if (key in form) form[key] = value
    }
    original.value = { ...form }
  } catch (error) {
    loadError.value = errorMessage(error, "The server did not answer.")
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true

  try {
    await apiFetch("/api/v1/admin/settings", { method: "PUT", body: { ...form } })
    original.value = { ...form }
    toast.add({ title: "Settings saved", color: "success" })
  } catch (error: unknown) {
    toast.add({ title: errorMessage(error, "Error"), color: "error" })
  } finally {
    saving.value = false
  }
}

function doReset() {
  Object.assign(form, { ...defaults })
  resetOpen.value = false
  toast.add({ title: "Settings reset - save to apply", color: "warning" })
}

onMounted(load)

useUnsavedGuard(() => hasChanges.value)
</script>
