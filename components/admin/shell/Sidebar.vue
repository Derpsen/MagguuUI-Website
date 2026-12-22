<!-- Admin navigation: sections from useAdminNavigation(); account, theme and logout at the bottom. -->
<template>
  <aside
    class="fixed inset-y-0 left-0 z-40 flex flex-col border-r transition-all duration-200"
    :class="[
      open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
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
          isActive('/admin', true) ? 'vben-nav-item--active' : '',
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
                :class="isActive(item.to) ? 'vben-nav-item--active' : ''"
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
                  isActive(item.to) ? 'vben-nav-item--active' : '',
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
          <button class="p-1.5 rounded-md transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2" title="Logout" aria-label="Logout" @click="logout()">
            <UIcon name="i-heroicons-arrow-right-on-rectangle" class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
defineProps<{ /** Slid in on small screens. */ open: boolean }>()
const collapsed = defineModel<boolean>('collapsed', { required: true })

const route = useRoute()
const colorMode = useColorMode()
const isDark = useIsDark()
const { user, logout } = useAuth()
const { sections } = useAdminNavigation()

const userInitial = computed(() => (user.value?.username || 'A').charAt(0).toUpperCase())
const expandedItems = reactive<Record<string, boolean>>({})
const openSections = reactive(
  Object.fromEntries(sections.map(section => [section.title, section.title !== 'System'])) as Record<string, boolean>,
)

function toggleTheme() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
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

const isActive = (path: string, exact = false) => isAdminPathActive(route.path, path, exact)

function isChildActive(to: string): boolean {
  const url = new URL(to, 'http://x')
  if (url.pathname !== route.path) return false
  const tab = url.searchParams.get('tab')
  if (!tab) return !route.query.tab
  return route.query.tab === tab
}

/** The current page is never hidden in a closed section. */
watch(() => route.path, () => {
  for (const section of sections) {
    for (const link of section.links) {
      if (!isActive(link.to) && !link.children?.some(child => child.to === route.path)) continue
      openSections[section.title] = true
      if (link.children?.length) expandedItems[link.to] = true
    }
  }
}, { immediate: true })
</script>

<style scoped>
.vben-nav-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.625rem;
  border-radius: var(--mg-r-sm);
  font-size: var(--mg-fs-small);
  font-weight: 500;
  transition: background 0.15s, color 0.15s;
  color: var(--mg-fg-muted);
}
.vben-nav-item:hover {
  background: var(--mg-surface-2);
  color: var(--mg-fg);
}
.vben-nav-item--active {
  background: transparent;
  color: var(--mg-fg);
  font-weight: 600;
  box-shadow: inset 2px 0 0 var(--mg-accent-text);
}
.vben-nav-item--active :deep(.iconify) { color: var(--mg-accent-text); }

.vben-nav-child {
  display: block;
  padding: 0.28rem 0.625rem;
  border-radius: var(--mg-r-sm);
  font-size: var(--mg-fs-small);
  font-weight: 400;
  transition: background 0.15s, color 0.15s;
  color: var(--mg-fg-muted);
}
.vben-nav-child:hover {
  color: var(--mg-fg);
  background: var(--mg-surface-2);
}
.vben-nav-child--active {
  color: var(--mg-fg);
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
</style>
