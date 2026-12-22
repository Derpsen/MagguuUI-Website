<!-- Admin shortcuts: "?" lists them, "g" plus a letter opens a page. -->
<template>
  <AdminDialog v-model:open="isOpen" title="Keyboard shortcuts">
    <section v-for="group in shortcutGroups" :key="group.title">
      <h3 class="admin-subtitle">{{ group.title }}</h3>
      <ul class="admin-rows">
        <li v-for="s in group.items" :key="s.label">
          <span>{{ s.label }}</span>
          <span class="flex gap-1"><kbd v-for="key in s.keys" :key="key" class="admin-kbd">{{ key }}</kbd></span>
        </li>
      </ul>
    </section>
  </AdminDialog>
</template>

<script setup lang="ts">
const router = useRouter()
const isOpen = ref(false)
let gPending = false
let gTimer: ReturnType<typeof setTimeout> | null = null

const shortcutGroups = [
  {
    title: 'General',
    items: [
      { label: 'Show shortcuts', keys: ['?'] },
      { label: 'Search', keys: ['Ctrl/⌘', 'K'] },
      { label: 'Save the open form', keys: ['Ctrl/⌘', 'S'] },
    ],
  },
  {
    title: 'Navigation',
    items: [
      { label: 'Go to Dashboard', keys: ['G', 'D'] },
      { label: 'Go to Profiles', keys: ['G', 'P'] },
      { label: 'Go to WowUp', keys: ['G', 'W'] },
      { label: 'Go to Layouts', keys: ['G', 'L'] },
      { label: 'Go to Settings', keys: ['G', 'S'] },
      { label: 'Go to Activity', keys: ['G', 'A'] },
      { label: 'Go to Changelog', keys: ['G', 'C'] },
      { label: 'Go to Statistics', keys: ['G', 'T'] },
    ],
  },
]

const navMap: Record<string, string> = {
  d: '/admin',
  p: '/admin/strings/profiles',
  w: '/admin/strings/wowup',
  l: '/admin/strings/layouts',
  s: '/admin/system/settings',
  a: '/admin/system/activity',
  c: '/admin/content/changelog',
  t: '/admin/system/stats',
}

function handleKeydown(e: KeyboardEvent) {
  // Ignore when typing in inputs
  const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target as HTMLElement)?.isContentEditable) return

  if (isOpen.value) return

  // ? → open shortcuts
  if (e.key === '?' || (e.shiftKey && e.key === '/')) {
    e.preventDefault()
    isOpen.value = true
    return
  }

  // g prefix → start navigation combo
  if (e.key === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (gPending) return
    gPending = true
    gTimer = setTimeout(() => { gPending = false }, 800)
    return
  }

  // Second key after g
  if (gPending) {
    gPending = false
    if (gTimer) clearTimeout(gTimer)
    const dest = navMap[e.key.toLowerCase()]
    if (dest) {
      e.preventDefault()
      router.push(dest)
    }
    return
  }
}

onMounted(() => {
  if (import.meta.client) {
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', handleKeydown)
    if (gTimer) clearTimeout(gTimer)
  }
})
</script>
