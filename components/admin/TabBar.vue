<script setup lang="ts">
const { tabs, closeTab, closeAllTabs, closeOtherTabs, togglePin, isActive } = useAdminTabs()
const route = useRoute()

const scroller = ref<HTMLElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)

const contextTab = ref<string | null>(null)
const contextPos = ref({ x: 0, y: 0 })

function updateOverflow() {
  const el = scroller.value
  if (!el) {
    canScrollLeft.value = false
    canScrollRight.value = false
    return
  }
  const max = el.scrollWidth - el.clientWidth
  canScrollLeft.value = el.scrollLeft > 1
  canScrollRight.value = max > 1 && el.scrollLeft < max - 1
}

const router = useRouter()

function scrollBehavior(): ScrollBehavior {
  if (import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'auto'
  return 'smooth'
}

function switchPage(event: Event) {
  const picker = event.target as HTMLSelectElement
  const target = picker.value
  // Keep the current selection if a dirty form cancels navigation.
  picker.value = route.path
  void router.push(target)
}

function scrollTabs(dir: -1 | 1) {
  const el = scroller.value
  if (!el) return
  const delta = Math.max(160, Math.floor(el.clientWidth * 0.7))
  el.scrollBy({ left: dir * delta, behavior: scrollBehavior() })
}

function scrollActiveIntoView() {
  const el = scroller.value
  if (!el) return
  const active = el.querySelector('[data-active="true"]') as HTMLElement | null
  active?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: scrollBehavior() })
}

function onTabListKeydown(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const items = tabs.value
  if (!items.length) return
  event.preventDefault()
  let idx = items.findIndex(t => t.path === route.path)
  if (idx < 0) idx = 0
  if (event.key === 'ArrowRight') idx = Math.min(items.length - 1, idx + 1)
  else if (event.key === 'ArrowLeft') idx = Math.max(0, idx - 1)
  else if (event.key === 'Home') idx = 0
  else idx = items.length - 1
  const next = items[idx]
  if (!next) return
  void router.push(next.path)
  nextTick(() => {
    const el = scroller.value?.querySelector(`[data-tab-path="${CSS.escape(next.path)}"]`) as HTMLElement | null
    el?.focus()
    scrollActiveIntoView()
  })
}

function refreshOverflow() {
  nextTick(() => {
    updateOverflow()
    requestAnimationFrame(() => {
      updateOverflow()
      scrollActiveIntoView()
    })
  })
}

function closeTabAndMoveFocus(path: string) {
  const items = tabs.value
  const idx = items.findIndex(t => t.path === path)
  if (idx < 0) return
  const neighbour = items[idx + 1] ?? items[idx - 1]
  closeTab(path)
  nextTick(() => {
    const still = neighbour && items.some(t => t.path === neighbour.path)
      ? neighbour.path
      : tabs.value[Math.max(0, Math.min(idx, tabs.value.length - 1))]?.path
    if (!still) return
    const el = scroller.value?.querySelector(`[data-tab-path="${CSS.escape(still)}"]`) as HTMLElement | null
    el?.focus()
    scrollActiveIntoView()
  })
}

function onContextMenu(event: MouseEvent, path: string) {
  event.preventDefault()
  contextTab.value = path
  contextPos.value = { x: event.clientX, y: event.clientY }
}

function closeContextMenu() {
  contextTab.value = null
}

onMounted(() => {
  document.addEventListener('click', closeContextMenu)
  window.addEventListener('resize', updateOverflow)
  updateOverflow()
  const el = scroller.value
  if (el && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => updateOverflow())
    ro.observe(el)
    onUnmounted(() => ro.disconnect())
  }
  refreshOverflow()
})

onUnmounted(() => {
  document.removeEventListener('click', closeContextMenu)
  window.removeEventListener('resize', updateOverflow)
})

watch(() => tabs.value.map(t => t.path).join('\0'), () => {
  refreshOverflow()
})

watch(() => route.path, () => {
  refreshOverflow()
})
</script>

<template>
  <div
    data-testid="admin-tab-bar"
    class="flex h-[38px] min-w-0 items-center border-b bg-mg-surface border-mg-line"
  >
    <div class="relative min-w-0 flex-1">
      <div
        v-if="canScrollLeft"
        data-testid="admin-tab-fade-left"
        class="pointer-events-none absolute inset-y-0 left-0 z-[5] w-8 bg-gradient-to-r to-transparent from-mg-surface"
      />
      <button
        v-if="canScrollLeft"
        type="button"
        data-testid="admin-tab-scroll-left"
        class="absolute left-0 top-0 z-10 flex h-full w-7 items-center justify-center text-mg-fg-muted hover:text-mg-fg"
        aria-label="Scroll tabs left"
        @click="scrollTabs(-1)"
      >
        <UIcon name="i-heroicons-chevron-left" class="h-4 w-4" />
      </button>

      <!-- Scrollable tabs; min-w-0 so overflow works inside admin shell. Fade + arrows make overflow obvious (scrollbar stays hidden). -->
      <div
        ref="scroller"
        data-testid="admin-tab-scroller"
        class="flex h-[38px] items-center overflow-x-auto overflow-y-hidden scrollbar-hide scroll-px-7"
        :class="[canScrollLeft ? 'pl-7' : '', canScrollRight ? 'pr-7' : '']"
        @scroll="updateOverflow"
      >
        <!-- Route tabs with close buttons cannot use role=tablist (close would be a required-child violation, and a tab must not wrap a button). A nav of links is the right pattern. -->
        <nav class="flex h-[38px] w-max items-center gap-0" aria-label="Open admin pages" @keydown="onTabListKeydown">
          <div
            v-for="tab in tabs"
            :key="tab.path"
            class="group relative flex h-full shrink-0 items-center border-r border-mg-line"
            :data-active="isActive(tab.path) ? 'true' : 'false'"
            @contextmenu="onContextMenu($event, tab.path)"
          >
            <NuxtLink
              :to="tab.path"
              data-testid="admin-tab"
              :data-tab-path="tab.path"
              :aria-current="isActive(tab.path) ? 'page' : undefined"
              class="flex h-full items-center gap-1.5 px-3 text-[13px] transition-colors select-none"
              :class="isActive(tab.path) ? 'text-mg-fg' : 'text-mg-fg-muted hover:text-mg-fg'"
            >
              <span
                v-if="isActive(tab.path)"
                class="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
              />

              <UIcon v-if="tab.icon" :name="tab.icon" class="h-3.5 w-3.5 shrink-0 opacity-70" />

              <span class="max-w-[120px] truncate">{{ tab.label }}</span>

              <span v-if="tab.pinned" class="ml-0.5 text-[10px] opacity-40">
                <UIcon name="i-heroicons-map-pin" class="h-2.5 w-2.5" />
              </span>
            </NuxtLink>

            <button
              v-if="!tab.pinned"
              type="button"
              class="mr-2 -ml-1 rounded p-0.5 opacity-0 transition-all group-hover:opacity-100 focus-visible:opacity-100 hover:bg-mg-surface-3 text-mg-fg-muted hover:text-mg-fg"
              :aria-label="`Close tab ${tab.label}`"
              @click.prevent.stop="closeTabAndMoveFocus(tab.path)"
            >
              <UIcon name="i-heroicons-x-mark" class="h-3 w-3" />
            </button>
          </div>
        </nav>
      </div>

      <div
        v-if="canScrollRight"
        data-testid="admin-tab-fade-right"
        class="pointer-events-none absolute inset-y-0 right-0 z-[5] w-8 bg-gradient-to-l to-transparent from-mg-surface"
      />
      <button
        v-if="canScrollRight"
        type="button"
        data-testid="admin-tab-scroll-right"
        class="absolute right-0 top-0 z-10 flex h-full w-7 items-center justify-center text-mg-fg-muted hover:text-mg-fg"
        aria-label="Scroll tabs right"
        @click="scrollTabs(1)"
      >
        <UIcon name="i-heroicons-chevron-right" class="h-4 w-4" />
      </button>
    </div>

    <label
      v-if="canScrollLeft || canScrollRight"
      class="relative flex h-full w-9 shrink-0 items-center justify-center border-l border-mg-line text-mg-fg-muted hover:text-mg-fg focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary"
      title="Switch open page"
    >
      <UIcon name="i-heroicons-chevron-down" class="size-4" />
      <select
        :value="route.path"
        aria-label="Switch open page"
        class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        @change="switchPage"
      >
        <option v-for="tab in tabs" :key="tab.path" :value="tab.path">{{ tab.label }}</option>
      </select>
    </label>

    <button
      v-if="tabs.some(t => !t.pinned)"
      type="button"
      class="shrink-0 flex items-center gap-1 px-2.5 h-full text-[12px] transition-colors border-l text-mg-fg-muted hover:text-mg-fg border-mg-line"
      title="Close all tabs"
      aria-label="Close all tabs"
      @click="closeAllTabs()"
    >
      <UIcon name="i-heroicons-x-mark" class="h-3.5 w-3.5" />
    </button>

    <Teleport v-if="contextTab" to="#admin-portal">
      <div
        class="fixed rounded-md border py-1 shadow-lg text-sm min-w-[160px] bg-mg-surface-2 border-mg-line text-mg-fg"
        :style="{ left: contextPos.x + 'px', top: contextPos.y + 'px' }"
      >
        <button
          type="button"
          class="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-mg-surface-3"
          @click="togglePin(contextTab!)"
        >
          <UIcon name="i-heroicons-map-pin" class="h-3.5 w-3.5" />
          {{ tabs.find(t => t.path === contextTab)?.pinned ? 'Unpin' : 'Pin tab' }}
        </button>
        <button
          type="button"
          class="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-mg-surface-3"
          @click="closeTabAndMoveFocus(contextTab!)"
        >
          <UIcon name="i-heroicons-x-mark" class="h-3.5 w-3.5" />
          Close tab
        </button>
        <button
          type="button"
          class="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-mg-surface-3"
          @click="closeOtherTabs(contextTab!)"
        >
          <UIcon name="i-heroicons-arrows-pointing-in" class="h-3.5 w-3.5" />
          Close others
        </button>
        <button
          type="button"
          class="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors hover:bg-mg-surface-3"
          @click="closeAllTabs()"
        >
          <UIcon name="i-heroicons-x-circle" class="h-3.5 w-3.5" />
          Close all
        </button>
      </div>
    </Teleport>
  </div>
</template>
