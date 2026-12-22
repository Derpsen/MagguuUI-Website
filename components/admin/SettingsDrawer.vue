<template>
  <Teleport to="#admin-portal" defer>
    <Transition name="fade">
      <div v-if="open" class="admin-settings-backdrop fixed inset-0 z-50" @click="close()" />
    </Transition>

    <Transition name="slide">
      <div
        v-if="open"
        ref="panelRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-settings-title"
        data-testid="admin-settings-drawer"
        class="admin-settings-drawer fixed inset-y-0 right-0 z-50 flex w-[300px] flex-col border-l border-mg-line bg-mg-surface"
      >
        <div class="flex items-center justify-between px-5 py-4 border-b border-mg-line">
          <h2 id="admin-settings-title" class="text-sm font-semibold text-mg-fg" tabindex="-1">Settings</h2>
          <button
            type="button"
            class="p-1 rounded-md transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2"
            aria-label="Close settings"
            @click="close()"
          >
            <UIcon name="i-heroicons-x-mark" class="h-4 w-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          <section>
            <h3 class="text-xs font-semibold uppercase tracking-wider mb-3 text-mg-accent-text">Theme</h3>
            <div class="flex gap-2">
              <button
                v-for="mode in themes"
                :key="mode.value"
                type="button"
                class="admin-settings-theme flex-1 flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold"
                :class="colorMode.preference === mode.value ? 'is-on' : ''"
                @click="colorMode.preference = mode.value"
              >
                <UIcon :name="mode.icon" class="h-3.5 w-3.5" />
                {{ mode.label }}
              </button>
            </div>
          </section>

          <section>
            <h3 class="text-xs font-semibold uppercase tracking-wider mb-3 text-mg-accent-text">Layout</h3>
            <label class="flex items-center justify-between cursor-pointer">
              <span class="text-sm text-mg-fg">Compact sidebar</span>
              <USwitch v-model="compactSidebar" />
            </label>
          </section>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const colorMode = useColorMode()

const open = ref(false)
const triggerEl = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)

function isVisible(el: HTMLElement | null): boolean {
  if (!el?.isConnected) return false
  const style = getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  return el.getClientRects().length > 0
}

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )].filter(el => isVisible(el))
}

function focusAfterClose(el: HTMLElement | null) {
  if (isVisible(el)) {
    el.focus()
    return
  }
  // After a resize to md+, the mobile More-actions trigger is hidden — use the desktop gear.
  const desktop = document.querySelector<HTMLElement>('[data-testid="admin-settings-trigger"]')
  if (isVisible(desktop)) desktop.focus()
}

function close() {
  if (!open.value) return
  open.value = false
  const el = triggerEl.value
  triggerEl.value = null
  nextTick(() => focusAfterClose(el))
}

function focusDrawer() {
  const root = panelRef.value
  if (!root) return
  const first = focusables(root)[0]
  if (first) first.focus()
  else root.querySelector<HTMLElement>('#admin-settings-title')?.focus()
}

function openFrom(el?: HTMLElement | null) {
  triggerEl.value = el ?? (import.meta.client ? document.activeElement as HTMLElement | null : null)
  open.value = true
  nextTick(() => focusDrawer())
}

function toggle() {
  if (open.value) close()
  else openFrom()
}

function onDocumentKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panelRef.value) return
  const list = focusables(panelRef.value)
  if (!list.length) return
  const first = list[0]!
  const last = list[list.length - 1]!
  const active = document.activeElement
  if (event.shiftKey && (active === first || !panelRef.value.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !panelRef.value.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

watch(open, (isOpen) => {
  if (!import.meta.client) return
  if (isOpen) document.addEventListener('keydown', onDocumentKeydown)
  else document.removeEventListener('keydown', onDocumentKeydown)
})

onUnmounted(() => {
  if (import.meta.client) document.removeEventListener('keydown', onDocumentKeydown)
})

defineExpose({ toggle, openFrom, close })

const compactSidebar = defineModel<boolean>('compactSidebar', { default: false })

const themes = [
  { value: 'light', label: 'Light', icon: 'i-heroicons-sun' },
  { value: 'dark', label: 'Dark', icon: 'i-heroicons-moon' },
  { value: 'system', label: 'System', icon: 'i-heroicons-computer-desktop' },
] as const
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.slide-enter-active, .slide-leave-active { transition: transform 0.25s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(100%); }

.admin-settings-backdrop {
  background: rgb(0 0 0 / 0.5);
}

.admin-settings-theme {
  border: 1px solid var(--mg-line);
  color: var(--mg-fg-muted);
  background: transparent;
  transition: background-color var(--mg-dur, 0.15s) var(--mg-ease, ease), color var(--mg-dur, 0.15s) var(--mg-ease, ease), border-color var(--mg-dur, 0.15s) var(--mg-ease, ease);
}
.admin-settings-theme:hover {
  color: var(--mg-fg);
  background: var(--mg-surface-2);
}
.admin-settings-theme.is-on {
  border-color: var(--mg-accent-text);
  color: var(--mg-accent-text);
  background: color-mix(in srgb, var(--mg-accent) 14%, var(--mg-surface));
}
</style>
