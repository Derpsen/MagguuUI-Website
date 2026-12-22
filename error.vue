<!--
  Error page (404 and everything else): what happened, then three ways on.
-->

<template>
  <!-- Same header, nav and footer as every public page. -->
  <NuxtLayout name="default">
    <div class="mg-page mg-container min-h-[50vh]">
      <div class="mg-page__head" data-testid="error-page">
        <h1 class="mg-h1">{{ errorTitle }}</h1>
        <p class="mg-lead">{{ errorDesc }}</p>
        <p class="error-facts">Error {{ error?.statusCode || 404 }}: <span>{{ route.path }}</span></p>
        <div class="mt-8 flex flex-wrap gap-3">
          <button type="button" class="mg-btn mg-btn--secondary" @click="goHome">Home</button>
          <button type="button" class="mg-btn mg-btn--secondary" @click="handleError">Go back</button>
          <NuxtLink :to="guide" class="mg-btn mg-btn--secondary">Installation guide</NuxtLink>
        </div>
      </div>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
import { productForPath } from '~/utils/productNav'

const error = useError()
const router = useRouter()
const route = useRoute()
const guide = computed(() => productForPath(route.path) === 'forever' ? '/forever/guide' : '/guide')

useSeoMeta({
  robots: 'noindex, nofollow',
})

const errorTitle = computed(() => {
  const code = error.value?.statusCode
  if (code === 404) return 'Page not found'
  if (code === 500) return 'Server error'
  if (code === 403) return 'Access denied'
  return 'Something went wrong'
})

const errorDesc = computed(() => {
  const code = error.value?.statusCode
  if (code === 404) return 'There is no page at this address. It was moved or removed, or the link has a typo.'
  if (code === 500) return 'The server could not build this page. Please try again in a moment.'
  return error.value?.message || 'Unknown error'
})

function goHome() {
  // clearError({ redirect: '/' }) can leave SPA clients on /home (404) after a
  // fatal error — especially from admin routes with ssr:false. Hard-nav to /.
  clearError()
  if (import.meta.client) {
    window.location.assign('/')
    return
  }
  return navigateTo('/', { external: true })
}

function handleError() {
  if (import.meta.client && window.history.length > 1) {
    // Nuxt clears the error when the navigation starts. Clearing it first would render the broken page once more.
    router.back()
    return
  }

  goHome()
}
</script>

<style scoped>
.error-facts { margin-top: 1rem; color: var(--mg-fg-muted); overflow-wrap: anywhere; }
</style>
