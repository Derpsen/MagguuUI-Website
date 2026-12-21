import { defineConfig, devices } from '@playwright/test'

const isCI = !!process.env.CI

// The consent banner (shown while the visitor log is on, which is the default) would sit over every page in the
// other specs, so they start with a stored "necessary only" choice. tests/consent.spec.ts starts clean instead.
const consentCookie = encodeURIComponent(JSON.stringify({ v: 1, stats: false, ts: Date.now() }))

// Admin sessions are bound to the browser + OS family of the login user agent (server/utils/auth.ts revokes on drift).
// devices['Desktop Chrome'] emulates a Windows UA, but Chromium sometimes sends a request with its native UA instead
// (CI run 50463367835: an admin ContentHistory fetch arrived as "X11; Linux x86_64 ... HeadlessChrome" while the page
// navigated). On a Linux runner that looked like a stolen cookie, the server revoked the session and every later admin
// call in the spec got a 401. Emulate the host OS family, so a native-UA request stays inside the same family.
const HOST_UA_PLATFORM: Partial<Record<NodeJS.Platform, string>> = {
  linux: 'X11; Linux x86_64',
  darwin: 'Macintosh; Intel Mac OS X 10_15_7',
}
const desktopChrome = devices['Desktop Chrome']
const hostPlatform = HOST_UA_PLATFORM[process.platform]
const E2E_USER_AGENT = hostPlatform
  ? desktopChrome.userAgent.replace(/^Mozilla\/5\.0 \([^)]*\)/, `Mozilla/5.0 (${hostPlatform})`)
  : desktopChrome.userAgent

export default defineConfig({
  testDir: 'tests',
  // Dev-server warm-up (see tests/support/warmup.ts)
  globalSetup: './tests/support/warmup.ts',
  testMatch: /.*\.spec\.ts/,
  retries: isCI ? 1 : 0,
  // CI runners have 4 vCPUs: 3 workers cut the suite from ~6.3 min to ~4 min locally (2 workers: 288 s, 3 workers: 176-227 s,
  // same 211 tests, same retries). Locally stay at 2 so a dev machine keeps headroom.
  workers: isCI ? 3 : 2,

  use: {
    baseURL: 'http://localhost:3000',
    screenshot: 'only-on-failure',
    storageState: {
      cookies: [{ name: 'mg_consent', value: consentCookie, domain: 'localhost', path: '/', expires: Math.floor(Date.now() / 1000) + 86400, httpOnly: false, secure: false, sameSite: 'Lax' }],
      origins: [],
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...desktopChrome, userAgent: E2E_USER_AGENT },
    },
  ],

  webServer: {
    command: 'npm run dev',
    env: {
      NUXT_DEVTOOLS: 'false',
      NUXT_OG_IMAGE_SECRET: 'playwright-dummy-og-image-secret',
      // Admin E2E (tests/admin-content-live.spec.ts): a fresh DB creates `admin` with this password.
      // CI builds + verify:smoke first, which leaves data/magguuui.db with another
      // admin password; force-reset so the E2E login always matches this value.
      NUXT_ADMIN_PASSWORD: process.env.NUXT_ADMIN_PASSWORD || 'playwright-admin',
      NUXT_FORCE_PASSWORD_RESET: 'true',
      // No GitHub call from E2E: the Forever pages show their Coming-soon state.
      NUXT_FOREVER_REPO: 'off',
      // Seeds one WowUp pack (server/plugins/e2e-seed.ts) for the lazy-strings test.
      NUXT_E2E_SEED: 'true',
      // NUXT_VISITOR_LOG is deliberately NOT set: the detailed visitor log (banner, consent, capture) is on by default
      // and tests/consent.spec.ts exercises exactly that default. (NUXT_VISITOR_LOG=false switches it off.)
      NUXT_JWT_SECRET: process.env.NUXT_JWT_SECRET || 'playwright-dummy-jwt-secret-32-chars-long-XXXXXXXX',
      // Empty or unset = ads off. NUXT_ADS still gates reserved AdSlot markup (no page mounts it after Meta removal).
      NUXT_ADS: process.env.NUXT_ADS || '',
    },
    // Health probe: a cold SSR probe on / could hang past the timeout while
    // Vite optimizes deps. tests/support/warmup.ts then warms the pages.
    url: 'http://localhost:3000/api/health',
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
})
