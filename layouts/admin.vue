<template>
  <UApp portal="#admin-portal">
    <div class="admin-shell" :style="{ '--admin-sidebar-width': collapsed ? '3.5rem' : '13rem' }">
      <AdminShellSidebar v-model:collapsed="collapsed" :open="sidebarOpen" />
      <div v-if="sidebarOpen" class="fixed inset-0 z-30 bg-black/40 lg:hidden" @click="sidebarOpen = false" />

      <div class="admin-shell-main">
        <AdminShellHeader v-model:menu-open="sidebarOpen" @search="palette?.open()" @settings="openSettings" />
        <AdminTabBar />
        <main class="admin-main">
          <!-- Keyed by path, not fullPath: a tab or filter in the query must not remount the page and drop what was typed. -->
          <div :key="route.path" class="mx-auto max-w-[1600px]">
            <slot />
          </div>
        </main>
      </div>

      <nav class="admin-mobile-dock" aria-label="Mobile navigation">
        <NuxtLink
          v-for="item in dockLinks"
          :key="item.to"
          :to="item.to"
          class="admin-mobile-dock__link"
          :class="isAdminPathActive(route.path, item.to, item.to === '/admin') ? 'admin-mobile-dock__link--active' : ''"
        >
          <UIcon :name="item.icon" class="h-4.5 w-4.5" />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <!-- Dialogs, selects and toasts render in here, inside .admin-shell, so they use the same design tokens. -->
      <div id="admin-portal" class="admin-portal" />
      <CommandPalette ref="palette" />
      <KeyboardShortcuts />
      <AdminSettingsDrawer ref="settingsDrawer" v-model:compact-sidebar="collapsed" />
    </div>
  </UApp>
</template>

<script setup lang="ts">
import '~/assets/css/admin.css'

const COLLAPSED_KEY = 'admin-sidebar-collapsed'
const route = useRoute()
const { dockLinks } = useAdminNavigation()
const { loadFromStorage: loadTabs, trackCurrentRoute } = useAdminTabs()

const sidebarOpen = ref(false)
const collapsed = ref(false)
const palette = ref<{ open: () => void } | null>(null)
const settingsDrawer = ref<{ toggle: () => void, openFrom: (el?: HTMLElement | null) => void } | null>(null)

function openSettings(trigger?: HTMLElement | null) {
  if (trigger) settingsDrawer.value?.openFrom(trigger)
  else settingsDrawer.value?.toggle()
}

onMounted(() => {
  loadTabs()
  trackCurrentRoute()
  collapsed.value = localStorage.getItem(COLLAPSED_KEY) === '1'
})
watch(collapsed, (value) => { localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0') })
watch(() => route.fullPath, () => {
  sidebarOpen.value = false
  trackCurrentRoute()
})
</script>
