<!-- Admin top bar: breadcrumb, search, notifications, display settings. -->
<template>
  <header
    class="sticky top-0 z-20 flex h-[50px] items-center gap-3 border-b px-4 bg-mg-surface border-mg-line"
  >
    <button class="p-1.5 rounded-md lg:hidden text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2" :aria-label="menuOpen ? 'Close menu' : 'Open menu'" @click="menuOpen = !menuOpen">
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
        @click="$emit('search')"
      >
        <UIcon name="i-heroicons-magnifying-glass" class="h-4 w-4" />
        <span class="sr-only">Open command palette: </span>
        <span class="text-xs ml-1 hidden lg:inline text-mg-fg-muted">Search</span>
        <kbd class="hidden lg:inline-flex ml-2 h-5 items-center rounded border px-1.5 text-[10px] font-medium border-mg-line text-mg-fg-muted">
          {{ searchShortcut }}
        </kbd>
      </button>

      <button class="vben-header-btn inline-flex md:hidden" aria-label="Open command palette" @click="$emit('search')">
        <UIcon name="i-heroicons-magnifying-glass" class="h-4 w-4" />
      </button>

      <AdminShellNotifications />

      <button class="vben-header-btn hidden md:inline-flex" title="Settings" aria-label="Settings" data-testid="admin-settings-trigger" @click="$emit('settings')">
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
          class="absolute right-0 top-full z-[100] mt-2 min-w-[12rem] rounded-md border py-1 shadow-lg border-mg-line bg-mg-surface-2"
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
</template>

<script setup lang="ts">
const emit = defineEmits<{
  search: []
  /** Open the display drawer; `trigger` is where focus returns. */
  settings: [trigger?: HTMLElement | null]
}>()
const menuOpen = defineModel<boolean>('menuOpen', { required: true })

const route = useRoute()
const colorMode = useColorMode()
const isDark = useIsDark()
const { currentContext } = useAdminNavigation()

const pageHeading = computed(() => currentContext.value.heading || currentContext.value.label)
const isMac = ref(false)
const searchShortcut = computed(() => isMac.value ? '⌘K' : 'Ctrl K')
const isFullscreen = ref(false)
const moreOpen = ref(false)
const moreWrapRef = ref<HTMLElement | null>(null)
const moreButtonRef = ref<HTMLButtonElement | null>(null)

function toggleTheme() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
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
  emit('settings', trigger)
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

function onDocumentClick(event: Event) {
  if (moreOpen.value && !moreWrapRef.value?.contains(event.target as Node)) moreOpen.value = false
}

onMounted(() => {
  isMac.value = /Mac|iPhone|iPad/.test(window.navigator.platform)
  document.addEventListener('click', onDocumentClick)
})
onUnmounted(() => document.removeEventListener('click', onDocumentClick))
watch(() => route.fullPath, () => { moreOpen.value = false })
</script>

<style scoped>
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
