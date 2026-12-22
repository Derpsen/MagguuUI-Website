<!--
  Admin Login Page — Password + Passkey
-->

<template>
  <div class="admin-shell admin-login min-h-screen flex items-start">

    <div class="admin-login__wrap relative z-10 w-full">
      <div class="admin-login__grid">
      <section class="admin-login__copy hidden lg:block">
        <div class="mb-6">
          <img src="/favicon-32.png" alt="MagguuUI" class="h-10 w-10 mb-5">
        </div>

        <p class="font-mono text-[11px] uppercase tracking-[0.16em] mb-3 text-mg-accent-text">Admin</p>
        <h1 class="text-4xl lg:text-5xl font-semibold tracking-tight leading-tight mb-4 text-mg-fg">
          Welcome back
        </h1>
        <p class="text-base lg:text-lg max-w-lg leading-relaxed text-mg-fg-muted">
          Sign in to manage import strings, content and site settings.
        </p>

        <div class="mt-10 max-w-lg space-y-5 border-t pt-8 border-mg-line">
          <div v-for="item in loginHighlights" :key="item.title">
            <p class="font-mono text-[11px] uppercase tracking-[0.14em] mb-1.5 text-mg-accent-text">{{ item.title }}</p>
            <p class="text-sm leading-relaxed text-mg-fg-muted">{{ item.text }}</p>
          </div>
        </div>
      </section>

      <section class="admin-login__card max-w-md lg:max-w-none mx-auto w-full border-mg-line">
        <div class="flex items-center justify-between gap-3 mb-8">
          <div class="flex items-start gap-3 min-w-0">
            <img src="/favicon-32.png" alt="MagguuUI" width="40" height="40" class="h-10 w-10 shrink-0 lg:hidden">
            <div class="min-w-0">
            <h2 class="font-mono text-[11px] uppercase tracking-[0.14em] mb-1.5 text-mg-accent-text">Sign in</h2>
            <p class="text-sm text-mg-fg-muted">
              Enter your credentials to access the admin panel.
            </p>
            </div>
          </div>

          <button type="button" class="p-2 rounded-md transition-colors text-mg-fg-muted hover:text-mg-fg hover:bg-mg-surface-2"
            :title="isDark ? 'Light mode' : 'Dark mode'"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleTheme">
            <UIcon :name="isDark ? 'i-heroicons-sun' : 'i-heroicons-moon'" class="w-4.5 h-4.5" />
          </button>
        </div>

        <div v-if="passkeySupported" class="mb-5">
          <UButton block size="lg" variant="outline" color="neutral" :loading="passkeyLoading" @click="handlePasskeyLogin"
            :disabled="!hasPasskeys && !passkeyLoading">
            <template #leading>
              <UIcon name="i-heroicons-finger-print" class="w-5 h-5" />
            </template>
            Sign in with Passkey
          </UButton>
          <p v-if="!hasPasskeys && !passkeyLoading" class="text-[11px] text-center mt-2 text-mg-fg-muted">
            No passkeys registered yet
          </p>
        </div>

        <div v-if="passkeySupported" class="flex items-center gap-3 mb-5">
          <div class="flex-1 h-px bg-mg-line" />
          <span class="text-xs font-medium text-mg-fg-muted">or use password</span>
          <div class="flex-1 h-px bg-mg-line" />
        </div>

        <form class="space-y-4" novalidate @submit.prevent="handleLogin">
          <div>
            <label for="login-username" class="block text-sm font-medium mb-1.5 text-mg-fg">Username</label>
            <UInput id="login-username" v-model="form.username" name="username" autocomplete="username" placeholder="admin" icon="i-heroicons-user" size="lg" autofocus @update:model-value="error = ''" />
          </div>
          <div>
            <label for="login-password" class="block text-sm font-medium mb-1.5 text-mg-fg">Password</label>
            <UInput id="login-password" v-model="form.password" type="password" name="password" autocomplete="current-password" placeholder="••••••••" icon="i-heroicons-lock-closed" size="lg" @update:model-value="error = ''" />
          </div>
          <UAlert v-if="error" :color="isLocked ? 'warning' : 'error'" variant="subtle" role="alert" aria-live="polite" :icon="isLocked ? 'i-heroicons-lock-closed' : 'i-heroicons-exclamation-circle'" :title="error" />
          <UButton type="submit" block size="lg" :loading="loading">Sign In</UButton>
        </form>

        <div class="flex items-center justify-between gap-3 mt-6 pt-5 border-t border-mg-line">
          <NuxtLink to="/" class="text-sm underline-offset-4 hover:underline text-mg-fg-muted hover:text-mg-fg">
            Back to website
          </NuxtLink>
        </div>
      </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import '~/assets/css/admin.css'
definePageMeta({ layout: false })

useSeoMeta({
  title: 'Login | MagguuUI',
  description: 'Sign in to the MagguuUI admin.',
  robots: 'noindex, nofollow',
})
const router = useRouter()
const colorMode = useColorMode()
const { login, isLoggedIn, restoreSession, setSession } = useAuth()
const isDark = useIsDark()
function toggleTheme() { colorMode.preference = isDark.value ? 'light' : 'dark' }

const form = reactive({ username: '', password: '' })
const loading = ref(false)
const passkeyLoading = ref(false)
const error = ref('')
const isLocked = computed(() => /locked|too many login attempts/i.test(error.value))
const hasPasskeys = ref(false)
const loginHighlights = [
  {
    icon: 'i-heroicons-book-open',
    title: 'Guided setup',
    text: 'Follow a clean install flow for your main character and keep alt setup predictable.',
  },
  {
    icon: 'i-heroicons-bolt',
    title: 'Curated imports',
    text: 'Profiles, packages and copy-ready strings stay organized instead of scattered across tools.',
  },
  {
    icon: 'i-heroicons-sparkles',
    title: 'Clear updates',
    text: 'Latest changes stay visible so you know what changed before importing again.',
  },
]

// Check WebAuthn support
const passkeySupported = ref(false)

async function checkPasskeys() {
  try {
    const res = await $fetch<{ meta?: { hasPasskeys?: boolean } }>('/api/v1/auth/webauthn/login-options', { method: 'POST' })
    hasPasskeys.value = res?.meta?.hasPasskeys || false
  } catch { hasPasskeys.value = false }
}

// ─── Password Login ────────────────────────
async function handleLogin() {
  if (!form.username || !form.password) { error.value = 'Please enter username and password'; return }
  loading.value = true; error.value = ''
  try { await login(form.username, form.password); router.push('/admin') }
  catch (e: unknown) {
    const status = errorStatus(e)
    if (status === 423) {
      error.value = 'Account temporarily locked. Try again in 30 minutes.'
    } else if (status === 429) {
      error.value = 'Too many attempts. Please wait and try again.'
    } else {
      error.value = errorMessage(e, 'Invalid credentials')
    }
  }
  finally { loading.value = false }
}

// ─── Passkey Login ─────────────────────────
async function handlePasskeyLogin() {
  passkeyLoading.value = true; error.value = ''
  try {
    // 1. Get authentication options from server
    const optionsRes = await $fetch<{ data?: import('@simplewebauthn/browser').PublicKeyCredentialRequestOptionsJSON }>('/api/v1/auth/webauthn/login-options', { method: 'POST' })
    if (!optionsRes?.data) {
      error.value = 'No passkeys registered yet'
      return
    }

    // 2. Start browser WebAuthn ceremony
    const { startAuthentication } = await import('@simplewebauthn/browser')
    const credential = await startAuthentication({ optionsJSON: optionsRes.data })

    // 3. Verify with server
    interface VerifyResponse {
      data?: {
        user?: { id: number, username: string, role: string }
        token?: string
      }
    }
    const verifyRes = await $fetch<VerifyResponse>('/api/v1/auth/webauthn/login-verify', {
      method: 'POST',
      body: { credential },
    })

    if (!verifyRes?.data?.user) {
      throw new Error('Passkey authentication failed')
    }

    // 4. Store auth data via shared auth composable
    setSession(verifyRes.data)
    router.push('/admin')
  } catch (e: unknown) {
    // User cancelled or error
    if (asApiError(e).name === 'NotAllowedError') {
      error.value = 'Passkey authentication cancelled'
    } else {
      const status = errorStatus(e)
      if (status === 423) {
        error.value = 'Account temporarily locked. Try again in 30 minutes.'
      } else if (status === 429) {
        error.value = 'Too many attempts. Please wait and try again.'
      } else {
        error.value = errorMessage(e, 'Passkey authentication failed')
      }
    }
  } finally { passkeyLoading.value = false }
}

onMounted(async () => {
  if (isLoggedIn.value || await restoreSession()) {
    router.replace('/admin')
    return
  }

  passkeySupported.value = !!window.PublicKeyCredential
  if (passkeySupported.value) {
    await checkPasskeys()
  }
})
</script>

<style scoped>
/* Same column as the public header (.mg-container): 72rem max, 1rem / 1.5rem gutters.
   Columns start from a shared top edge (no vertical centering of the shorter card). */
.admin-login__wrap {
  max-width: 72rem;
  margin-inline: auto;
  padding: 4.5rem 1rem 3rem;
}
@media (min-width: 640px) {
  .admin-login__wrap { padding-inline: 1.5rem; }
}
@media (min-width: 1024px) {
  .admin-login__wrap { padding-top: 5rem; }
}
.admin-login__grid {
  display: grid;
  gap: 1.5rem;
  align-items: start;
}
@media (min-width: 1024px) {
  .admin-login__grid { grid-template-columns: 1.05fr 0.95fr; gap: 0; }
  .admin-login__copy { padding-right: 1.5rem; }
  .admin-login__card {
    padding-left: 3rem;
    border-left-width: 1px;
    border-left-style: solid;
  }
}
</style>
