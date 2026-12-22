<template>
  <UApp>
    <div class="admin-shell" :style="adminShellStyle">
      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-40 flex flex-col border-r transition-all duration-200"
        :class="[
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          'bg-mg-surface border-mg-line',
        ]"
        :style="{ width: `var(--admin-sidebar-width)` }"
      >
        <!-- Logo -->
        <div class="flex items-center gap-2.5 px-3 shrink-0" :style="{ height: '50px' }">
          <NuxtLink to="/admin" class="flex min-w-0 items-center gap-2.5">
            <img src="/favicon-32.png" alt="MagguuUI" width="28" height="28" class="h-7 w-7 shrink-0">
            <span v-if="!collapsed" class="admin-brand-name text-sm font-semibold text-mg-fg">MagguuUI</span>
          </NuxtLink>
          <button
            v-if="!collapsed"
            class="ml-auto p-1 rounded-sm transition-colors shrink-0 text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            @click="collapsed = !collapsed"
          >
            <UIcon name="i-heroicons-chevron-double-left" class="h-4 w-4" />
          </button>
          <button
            v-else
            class="mx-auto p-1 rounded-sm transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2"
            title="Expand sidebar"
            aria-label="Expand sidebar"
            @click="collapsed = !collapsed"
          >
            <UIcon name="i-heroicons-chevron-double-right" class="h-4 w-4" />
          </button>
        </div>

        <!-- Nav -->
        <nav class="flex-1 overflow-y-auto overflow-x-hidden py-1.5 px-1.5">
          <NuxtLink
            to="/admin"
            class="vben-nav-item"
            :class="[
              collapsed ? 'justify-center px-0' : '',
              isRouteActive('/admin', true) ? 'vben-nav-item--active' : '',
            ]"
          >
            <UIcon name="i-heroicons-squares-2x2" class="h-[18px] w-[18px] shrink-0" />
            <span v-if="!collapsed" class="truncate">Dashboard</span>
          </NuxtLink>

          <div v-for="section in sections" :key="section.title" class="mt-2">
            <div v-if="collapsed" class="mx-3 my-2 h-px bg-mg-line" />
            <button
              v-else
              class="flex w-full items-center justify-between px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition-colors text-mg-accent-text hover:text-mg-fg"
              :aria-expanded="openSections[section.title] ? 'true' : 'false'"
              @click="toggleSection(section.title)"
            >
              <span>{{ section.title }}</span>
              <UIcon
                name="i-heroicons-chevron-down"
                class="h-3 w-3 transition-transform duration-200"
                :class="openSections[section.title] ? '' : '-rotate-90'"
              />
            </button>

            <div class="nav-collapse" :class="collapsed || openSections[section.title] ? 'nav-collapse--open' : ''">
              <div class="nav-collapse__inner mt-0.5 space-y-0.5">
                <template v-for="item in section.links" :key="item.to">
                  <!-- Parent with children: button toggle (like vben) -->
                  <button
                    v-if="item.children?.length && !collapsed"
                    class="vben-nav-item w-full"
                    :class="isRouteActive(item.to) ? 'vben-nav-item--active' : ''"
                    @click="toggleItemExpand(item.to)"
                  >
                    <UIcon :name="item.icon" class="h-[18px] w-[18px] shrink-0" />
                    <span class="min-w-0 flex-1 truncate text-left">{{ item.label }}</span>
                    <UIcon name="i-heroicons-chevron-down" class="h-3 w-3 shrink-0 transition-transform duration-200"
                      :class="[isItemExpanded(item.to) ? '' : '-rotate-90', 'text-mg-fg-subtle']" />
                  </button>

                  <!-- Leaf item or collapsed: normal link -->
                  <NuxtLink
                    v-else
                    :to="item.to"
                    class="vben-nav-item"
                    :class="[
                      collapsed ? 'justify-center px-0' : '',
                      isRouteActive(item.to) ? 'vben-nav-item--active' : '',
                    ]"
                    :title="collapsed ? item.label : undefined"
                    :aria-label="collapsed ? item.label : undefined"
                  >
                    <UIcon :name="item.icon" class="h-[18px] w-[18px] shrink-0" />
                    <span v-if="!collapsed" class="min-w-0 flex-1 truncate">{{ item.label }}</span>
                  </NuxtLink>

                  <!-- Children -->
                  <div v-if="item.children?.length && !collapsed" class="nav-collapse" :class="isItemExpanded(item.to) ? 'nav-collapse--open' : ''">
                    <div class="nav-collapse__inner ml-5 space-y-0.5 border-l pl-2 border-mg-line">
                      <NuxtLink
                        v-for="child in item.children"
                        :key="child.to"
                        :to="child.to"
                        class="vben-nav-child"
                        :class="isChildActive(child.to) ? 'vben-nav-child--active' : ''"
                      >
                        <span class="truncate">{{ child.label }}</span>
                      </NuxtLink>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </nav>

        <!-- Sidebar Footer -->
        <div class="shrink-0 border-t px-3 py-3 border-mg-line">
          <div class="flex items-center gap-2" :class="collapsed ? 'flex-col' : ''">
            <div class="flex min-w-0 items-center gap-2" :class="collapsed ? 'justify-center' : 'flex-1'">
              <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold border border-current text-primary">
                {{ userInitial }}
              </span>
              <span v-if="!collapsed" class="truncate text-sm font-medium text-mg-fg">{{ user?.username || 'Admin' }}</span>
            </div>
            <div class="flex items-center gap-1">
              <button class="p-1.5 rounded-md transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2" :title="isDark ? 'Light mode' : 'Dark mode'" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'" @click="toggleTheme">
                <UIcon :name="isDark ? 'i-heroicons-sun' : 'i-heroicons-moon'" class="h-4 w-4" />
              </button>
              <button class="p-1.5 rounded-md transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2" title="Logout" aria-label="Logout" @click="handleLogout">
                <UIcon name="i-heroicons-arrow-right-on-rectangle" class="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <!-- Mobile overlay -->
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 z-30 bg-black/40 lg:hidden"
        @click="sidebarOpen = false"
      />

      <!-- Main -->
      <div class="admin-shell-main min-w-0 flex-1">
        <!-- Header -->
        <header
          class="sticky top-0 z-20 flex h-[50px] items-center gap-3 border-b px-4 bg-mg-surface border-mg-line"
        >
          <button class="p-1.5 rounded-md lg:hidden text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2" :aria-label="sidebarOpen ? 'Close menu' : 'Open menu'" @click="sidebarOpen = !sidebarOpen">
            <UIcon name="i-heroicons-bars-3" class="h-5 w-5" />
          </button>

          <!-- Breadcrumbs -->
          <nav class="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-sm" aria-label="Breadcrumb">
            <NuxtLink to="/admin" class="shrink-0 transition-colors text-primary hover:opacity-80" aria-label="Dashboard">
              <UIcon name="i-heroicons-squares-2x2" class="h-4 w-4" />
            </NuxtLink>
            <Transition name="breadcrumb-slide" mode="out-in">
              <div :key="route.path" class="flex min-w-0 items-center gap-1.5 overflow-hidden">
                <template v-if="currentContext.section">
                  <span class="hidden min-[360px]:flex min-w-0 shrink items-center gap-1.5 overflow-hidden">
                    <UIcon name="i-heroicons-chevron-right" class="h-3.5 w-3.5 shrink-0 text-mg-fg-subtle" />
                    <span class="min-w-0 truncate text-mg-fg-muted">{{ currentContext.section }}</span>
                  </span>
                </template>
                <UIcon name="i-heroicons-chevron-right" class="h-3.5 w-3.5 shrink-0 text-mg-fg-subtle" />
                <span data-testid="admin-breadcrumb-current" class="min-w-[5ch] flex-1 truncate font-medium text-mg-fg">{{ pageHeading }}</span>
              </div>
            </Transition>
          </nav>

          <div class="ml-auto flex shrink-0 items-center gap-1">
            <button
              class="vben-header-btn hidden md:inline-flex"
              @click="cmdPalette?.open()"
            >
              <UIcon name="i-heroicons-magnifying-glass" class="h-4 w-4" />
              <span class="sr-only">Open command palette: </span>
              <span class="text-xs ml-1 hidden lg:inline text-mg-fg-muted">Search</span>
              <kbd class="hidden lg:inline-flex ml-2 h-5 items-center rounded border px-1.5 text-[10px] font-medium border-mg-line text-mg-fg-muted">
                {{ searchShortcut }}
              </kbd>
            </button>

            <button class="vben-header-btn inline-flex md:hidden" aria-label="Open command palette" @click="cmdPalette?.open()">
              <UIcon name="i-heroicons-magnifying-glass" class="h-4 w-4" />
            </button>

            <!-- Notifications -->
            <div ref="notifWrapRef" class="relative">
              <button ref="notifButtonRef" class="vben-header-btn relative inline-flex" :aria-label="notifCount > 0 ? `Notifications, ${notifCount} active` : 'Notifications'" :aria-expanded="notifOpen" @click="toggleNotifMenu">
                <UIcon name="i-heroicons-bell" class="h-4 w-4" />
                <span v-if="notifCount > 0" class="admin-notif-badge">
                  {{ notifCount }}
                </span>
              </button>

              <Transition
                enter-active-class="transition duration-200 ease-out"
                enter-from-class="opacity-0 translate-y-2 scale-95"
                enter-to-class="opacity-100 translate-y-0 scale-100"
                leave-active-class="transition duration-100 ease-in"
                leave-from-class="opacity-100 translate-y-0 scale-100"
                leave-to-class="opacity-0 translate-y-2 scale-95"
              >
                <div
                  v-if="notifOpen"
                  ref="notifPanelRef"
                  class="absolute right-0 top-full z-[100] mt-2 w-[22rem] rounded-xl border shadow-xl border-mg-line bg-mg-surface-2"
                >
                  <div class="flex items-center justify-between px-4 py-3 border-b border-mg-line">
                    <h2 class="text-sm font-semibold text-mg-fg">Notifications</h2>
                    <span v-if="notifCount > 0" class="text-xs font-medium text-mg-fg-muted">{{ notifCount }} active</span>
                  </div>

                  <div v-if="notifItems.length" class="max-h-72 overflow-y-auto py-1">
                    <div
                      v-for="item in notifItems"
                      :key="item.id"
                      class="flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-mg-surface-2"
                    >
                      <UIcon
                        :name="item.type === 'error' ? 'i-heroicons-x-circle' : item.type === 'warning' ? 'i-heroicons-exclamation-triangle' : 'i-heroicons-information-circle'"
                        class="mt-0.5 h-4 w-4 shrink-0"
                        :class="item.type === 'error' ? 'text-mg-danger' : item.type === 'warning' ? 'text-mg-warn' : 'text-mg-accent-text'"
                        aria-hidden="true"
                      />
                      <div class="min-w-0 flex-1">
                        <NuxtLink v-if="item.link" :to="item.link" class="text-sm font-medium transition-colors text-mg-fg hover:underline" @click="notifOpen = false">{{ item.title }}</NuxtLink>
                        <p v-else class="text-sm font-medium text-mg-fg">{{ item.title }}</p>
                        <p class="mt-0.5 text-xs text-mg-fg-muted">{{ item.message }}</p>
                      </div>
                      <button class="mt-0.5 p-1 rounded-md shrink-0 transition-colors text-mg-fg-subtle hover:text-mg-fg hover:bg-mg-surface-2" aria-label="Dismiss notification" @click="notifDismiss(item.id)">
                        <UIcon name="i-heroicons-x-mark" class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div v-else class="py-8 text-center">
                    <UIcon name="i-heroicons-bell-slash" class="h-6 w-6 mx-auto mb-1.5 text-mg-fg-subtle" />
                    <p class="text-xs text-mg-fg-muted">No notifications</p>
                  </div>
                </div>
              </Transition>
            </div>

            <button class="vben-header-btn hidden md:inline-flex" title="Settings" aria-label="Settings" data-testid="admin-settings-trigger" @click="settingsDrawer?.toggle()">
              <UIcon name="i-heroicons-cog-6-tooth" class="h-4 w-4" />
            </button>

            <button class="vben-header-btn hidden md:inline-flex" title="Fullscreen" data-testid="admin-fullscreen-trigger" :aria-label="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'" @click="toggleFullscreen">
              <UIcon :name="isFullscreen ? 'i-heroicons-arrows-pointing-in' : 'i-heroicons-arrows-pointing-out'" class="h-4 w-4" />
            </button>

            <!-- Below md, Settings and Fullscreen stay reachable from this disclosure. -->
            <div ref="moreWrapRef" class="relative md:hidden" @keydown.escape="onMoreEscape" @focusout="onMoreFocusOut">
              <button
                ref="moreButtonRef"
                type="button"
                class="vben-header-btn inline-flex"
                aria-label="More actions"
                :aria-expanded="moreOpen"
                aria-controls="admin-header-more-panel"
                @click="toggleMoreMenu"
              >
                <UIcon name="i-heroicons-ellipsis-vertical" class="h-4 w-4" />
              </button>
              <div
                v-if="moreOpen"
                id="admin-header-more-panel"
                class="absolute right-0 top-full z-[100] mt-2 min-w-[12rem] rounded-xl border py-1 shadow-xl border-mg-line bg-mg-surface-2"
              >
                <button
                  type="button"
                  class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-mg-fg hover:bg-mg-surface-3"
                  @click="openSettingsFromMenu"
                >
                  <UIcon name="i-heroicons-cog-6-tooth" class="h-4 w-4 shrink-0" />
                  Settings
                </button>
                <button
                  type="button"
                  class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-mg-fg hover:bg-mg-surface-3"
                  @click="toggleFullscreenFromMenu"
                >
                  <UIcon :name="isFullscreen ? 'i-heroicons-arrows-pointing-in' : 'i-heroicons-arrows-pointing-out'" class="h-4 w-4 shrink-0" />
                  {{ isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen' }}
                </button>
              </div>
            </div>

            <button class="vben-header-btn inline-flex" :title="isDark ? 'Light mode' : 'Dark mode'" :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'" @click="toggleTheme">
              <UIcon :name="isDark ? 'i-heroicons-sun' : 'i-heroicons-moon'" class="h-4 w-4" />
            </button>

            <NuxtLink to="/" class="vben-header-btn inline-flex" title="View site" aria-label="View site">
              <UIcon name="i-heroicons-arrow-top-right-on-square" class="h-4 w-4" />
            </NuxtLink>
          </div>
        </header>

        <!-- Tab Bar -->
        <AdminTabBar />

        <!-- Content -->
        <main class="admin-main min-h-[calc(100vh-88px)] px-6 py-6 bg-mg-bg">
          <!-- Keyed by path, not fullPath: a tab or filter in the query must not remount the page and drop what was typed. -->
          <div :key="route.path" class="mx-auto max-w-[1600px]">
            <slot />
          </div>
        </main>
      </div>

      <!-- Mobile Dock -->
      <nav class="admin-mobile-dock lg:hidden" aria-label="Mobile navigation">
        <NuxtLink
          v-for="item in dockLinks"
          :key="item.to"
          :to="item.to"
          class="admin-mobile-dock__link"
          :class="isRouteActive(item.to, item.to === '/admin') ? 'admin-mobile-dock__link--active' : ''"
        >
          <UIcon :name="item.icon" class="h-4.5 w-4.5" />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <CommandPalette ref="cmdPalette" />
      <KeyboardShortcuts />
      <AdminSettingsDrawer ref="settingsDrawer" v-model:compact-sidebar="collapsed" />
    </div>
  </UApp>
</template>

<script setup lang="ts">
import '~/assets/css/admin.css'
const route = useRoute()
const colorMode = useColorMode()
const appConfig = useAppConfig()
const { user, logout } = useAuth()
const isDark = useIsDark()
const { notifications: notifItems, count: notifCount, refresh: notifRefresh, dismiss: notifDismiss } = useAdminNotifications()
const { sections, dockLinks, currentContext } = useAdminNavigation()

const { loadFromStorage: loadTabs, trackCurrentRoute } = useAdminTabs()
const isFullscreen = ref(false)
const sidebarOpen = ref(false)
const collapsed = ref(false)
const notifOpen = ref(false)
const moreOpen = ref(false)
const isMac = ref(false)
const cmdPalette = ref<{ open: () => void } | null>(null)
const settingsDrawer = ref<{ toggle: () => void, openFrom: (el?: HTMLElement | null) => void } | null>(null)
const notifWrapRef = ref<HTMLElement | null>(null)
const notifButtonRef = ref<HTMLElement | null>(null)
const notifPanelRef = ref<HTMLElement | null>(null)
const moreWrapRef = ref<HTMLElement | null>(null)
const moreButtonRef = ref<HTMLButtonElement | null>(null)
const expandedItems = reactive<Record<string, boolean>>({})

const searchShortcut = computed(() => isMac.value ? '⌘K' : 'Ctrl K')
const userInitial = computed(() => (user.value?.username || 'A').charAt(0).toUpperCase())
const pageHeading = computed(() => currentContext.value.heading || currentContext.value.label)
const adminShellStyle = computed(() => ({
  '--admin-sidebar-width': collapsed.value ? '3.5rem' : '12rem',
}))
const openSections = reactive(
  Object.fromEntries(sections.map(section => [section.title, section.title !== 'System'])) as Record<string, boolean>,
)

function toggleTheme() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
}

function toggleNotifMenu() {
  notifOpen.value = !notifOpen.value
  if (notifOpen.value) moreOpen.value = false
}

function closeMoreMenu(restoreFocus = false) {
  if (!moreOpen.value) return
  moreOpen.value = false
  if (restoreFocus) {
    nextTick(() => moreButtonRef.value?.focus())
  }
}

function toggleMoreMenu() {
  if (moreOpen.value) {
    closeMoreMenu()
    return
  }
  moreOpen.value = true
  notifOpen.value = false
}

function onMoreEscape(event: KeyboardEvent) {
  if (!moreOpen.value) return
  event.preventDefault()
  closeMoreMenu(true)
}

function onMoreFocusOut(event: FocusEvent) {
  if (!moreOpen.value) return
  const next = event.relatedTarget as Node | null
  if (next && moreWrapRef.value?.contains(next)) return
  if (!next) return
  moreOpen.value = false
}

function openSettingsFromMenu() {
  const trigger = moreButtonRef.value
  moreOpen.value = false
  settingsDrawer.value?.openFrom(trigger)
}

function isVisibleControl(el: HTMLElement | null): boolean {
  if (!el?.isConnected) return false
  const style = getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  return el.getClientRects().length > 0
}

function restoreFullscreenFocus(trigger: HTMLElement | null) {
  if (isVisibleControl(trigger)) {
    trigger.focus()
    return
  }
  const desktop = document.querySelector<HTMLElement>('[data-testid="admin-fullscreen-trigger"]')
  if (isVisibleControl(desktop)) desktop.focus()
}

async function toggleFullscreenFromMenu() {
  closeMoreMenu()
  await toggleFullscreen()
  await nextTick()
  restoreFullscreenFocus(moreButtonRef.value)
}

async function toggleFullscreen() {
  const trigger = import.meta.client ? document.activeElement as HTMLElement | null : null
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
      isFullscreen.value = true
    } else {
      await document.exitFullscreen()
      isFullscreen.value = false
    }
  } catch {
    // Fullscreen may be denied by browser policy
  }
  await nextTick()
  restoreFullscreenFocus(trigger)
}

function toggleSection(title: string) {
  openSections[title] = !openSections[title]
}

function isItemExpanded(path: string): boolean {
  return expandedItems[path] ?? false
}

function toggleItemExpand(path: string) {
  expandedItems[path] = !isItemExpanded(path)
}

function expandActiveItems() {
  for (const section of sections) {
    for (const link of section.links) {
      if (link.children?.length && isRouteActive(link.to)) {
        expandedItems[link.to] = true
      }
    }
  }
}

function isRouteActive(path: string, exact = false) {
  if (path === '/admin' || path === '/admin/content') return route.path === path
  if (exact) return route.path === path
  return route.path === path || route.path.startsWith(`${path}/`)
}

function isChildActive(to: string): boolean {
  const url = new URL(to, 'http://x')
  if (url.pathname !== route.path) return false
  const tab = url.searchParams.get('tab')
  if (!tab) return !route.query.tab
  return route.query.tab === tab
}

function handleLogout() {
  logout()
}

function onDocumentClick(event: Event) {
  const target = event.target as Node | null
  if (!target) return
  if (notifOpen.value && !(
    notifWrapRef.value?.contains(target)
    || notifButtonRef.value?.contains(target)
    || notifPanelRef.value?.contains(target)
  )) {
    notifOpen.value = false
  }
  if (moreOpen.value && !moreWrapRef.value?.contains(target)) {
    moreOpen.value = false
  }
}

onMounted(() => {
  notifRefresh(true)
  loadTabs()
  trackCurrentRoute()
  expandActiveItems()

  if (!import.meta.client) return

  isMac.value = /Mac|iPhone|iPad/.test(window.navigator.platform)
  collapsed.value = window.localStorage.getItem('admin-sidebar-collapsed') === '1'

  // Restore primary color from localStorage — SettingsDrawer owns the
  // palette definitions and CSS variable injection, so we only need to
  // keep appConfig in sync here for the first paint.
  const savedColor = window.localStorage.getItem('admin-primary-color')
  if (savedColor) appConfig.ui.colors.primary = savedColor
  document.addEventListener('click', onDocumentClick)
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('click', onDocumentClick)
  }
})

watch(collapsed, value => {
  if (import.meta.client) window.localStorage.setItem('admin-sidebar-collapsed', value ? '1' : '0')
})

watch(() => route.fullPath, () => {
  notifOpen.value = false
  moreOpen.value = false
  sidebarOpen.value = false
  trackCurrentRoute()
})
</script>

<style scoped>
.admin-shell-main {
  padding-left: 0;
  transition: padding-left 0.2s ease;
}
@media (min-width: 1024px) {
  .admin-shell-main {
    padding-left: var(--admin-sidebar-width);
  }
}
.vben-nav-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.625rem;
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 500;
  transition: background 0.15s, color 0.15s;
  color: var(--admin-fg-muted);
}
.vben-nav-item:hover {
  background: var(--admin-accent-bg-hover);
  color: var(--admin-fg);
}
.vben-nav-item--active {
  background: transparent;
  color: var(--admin-card-fg);
  font-weight: 600;
  box-shadow: inset 2px 0 0 var(--admin-label);
}
.vben-nav-item--active :deep(.iconify) { color: var(--admin-label); }

.vben-header-btn {
  /* No display: here — Tailwind hidden/md:inline-flex must keep desktop-only
     actions (search, settings, fullscreen) off the mobile header. */
  align-items: center;
  justify-content: center;
  padding: 0.375rem;
  border-radius: 0.375rem;
  transition: background 0.15s, color 0.15s;
  color: var(--admin-fg-muted);
}
.vben-header-btn:hover {
  background: var(--admin-accent-bg-hover);
  color: var(--admin-fg);
}

.vben-nav-child {
  display: block;
  padding: 0.28rem 0.625rem;
  border-radius: 0.35rem;
  font-size: 0.75rem;
  font-weight: 400;
  transition: background 0.15s, color 0.15s;
  color: var(--admin-fg-faint);
}
.vben-nav-child:hover {
  color: var(--admin-fg);
  background: var(--admin-accent-bg-hover);
}
.vben-nav-child--active {
  color: var(--admin-fg);
  font-weight: 500;
}

/* Smooth collapse/expand (grid trick for height animation) */
.nav-collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.nav-collapse--open {
  grid-template-rows: 1fr;
}
.nav-collapse__inner {
  overflow: hidden;
}

/* Breadcrumb slide transition */
.breadcrumb-slide-enter-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.breadcrumb-slide-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.breadcrumb-slide-enter-from {
  opacity: 0;
  transform: translateX(8px);
}
.breadcrumb-slide-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
</style>
