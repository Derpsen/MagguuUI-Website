<!-- Bell in the admin header with its panel. -->
<template>
  <div ref="wrap" class="relative" @keydown.escape="notifOpen = false">
    <button class="vben-header-btn relative inline-flex" :aria-label="notifCount > 0 ? `Notifications, ${notifCount} active` : 'Notifications'" :aria-expanded="notifOpen" @click="notifOpen = !notifOpen">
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
        class="fixed inset-x-4 top-14 z-[100] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem] rounded-md border shadow-lg border-mg-line bg-mg-surface-2"
      >
        <div class="flex items-center justify-between px-4 py-3 border-b border-mg-line">
          <h2 class="text-sm font-semibold text-mg-fg">Notifications</h2>
          <span v-if="notifCount > 0" class="text-xs font-medium text-mg-fg-muted">{{ notifCount }} active</span>
        </div>

        <div v-if="notifItems.length" class="max-h-72 overflow-y-auto py-1">
          <div
            v-for="item in notifItems"
            :key="item.id"
            class="flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-mg-surface-3"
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
</template>

<script setup lang="ts">
const route = useRoute()
const { notifications: notifItems, count: notifCount, refresh: notifRefresh, dismiss: notifDismiss } = useAdminNotifications()
const notifOpen = ref(false)
const wrap = ref<HTMLElement | null>(null)

function onDocumentClick(event: Event) {
  if (notifOpen.value && !wrap.value?.contains(event.target as Node)) notifOpen.value = false
}

onMounted(() => {
  notifRefresh(true)
  document.addEventListener('click', onDocumentClick)
})
onUnmounted(() => document.removeEventListener('click', onDocumentClick))
watch(() => route.fullPath, () => { notifOpen.value = false })
</script>
