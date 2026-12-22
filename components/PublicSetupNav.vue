<!--
  Guide / Import Strings / Configurator switcher for the setup pages. Same look as .mg-tabs (assets/css/ui.css).
-->
<template>
  <nav class="public-setup-nav" aria-label="Setup pages">
    <div class="public-setup-nav__list mg-tabs">
      <NuxtLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="public-setup-nav__link mg-tab"
        :class="{ 'is-active': isActive(link.to) }"
      >
        {{ link.label }}
      </NuxtLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import '~/assets/css/setup.css'
const route = useRoute()

const links = [
  { to: '/guide', label: 'Guide' },
  { to: '/strings', label: 'Import Strings' },
  { to: '/configurator', label: 'Configurator' },
]

function isActive(path: string): boolean {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>
