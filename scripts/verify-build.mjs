import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { verifyAdsProdStarts } from './verify-ads-runtime.mjs'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'

const requestedPort = Number(process.env.SMOKE_PORT || 3210)
const serverEntrypoint = '.output/server/index.mjs'
const startupTimeoutMs = 30000
const seededAdminPassword = process.env.NUXT_ADMIN_PASSWORD || 'smoke-test-password-not-for-production'
const authSmokeUsername = process.env.SMOKE_ADMIN_USERNAME || 'admin'
const authSmokePassword = process.env.SMOKE_ADMIN_PASSWORD || seededAdminPassword
const authSmokeExplicit = Boolean(process.env.SMOKE_ADMIN_PASSWORD)
const authSmokeRequired = process.env.SMOKE_REQUIRE_AUTH === 'true'
let port = Number.isFinite(requestedPort) ? requestedPort : 3210
let baseUrl = process.env.SMOKE_BASE_URL || `http://127.0.0.1:${port}`
const endpoints = [
  { path: '/', expectedStatus: 200, mustInclude: '<!DOCTYPE html>' },
  { path: '/api/health', expectedStatus: 200, mustInclude: '"status":"ok"' },
  { path: '/api/v1/faqs', expectedStatus: 200, mustInclude: '"success":true' },
  { path: '/api/v1/settings', expectedStatus: 200, mustInclude: '"site_name"' },
]

// The browser-facing projections remain public. API_BEARER_TOKEN protects
// only the canonical server-to-server /api/v1/sync/* contract.
const bearerToken = process.env.API_BEARER_TOKEN || ''

if (!existsSync(serverEntrypoint)) {
  throw new Error(`Smoke test requires a built server at ${serverEntrypoint}. Run "npm run build" or "npm run verify" first.`)
}

function fail(message, cause) {
  const error = cause instanceof Error ? cause : new Error(String(cause || message))
  error.message = message + (cause ? `\n${error.message}` : '')
  throw error
}


function collectOutputTextFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) {
      collectOutputTextFiles(full, acc)
      continue
    }
    if (/\.(mjs|js|cjs|map|json)$/.test(name)) acc.push(full)
  }
  return acc
}

function assertNewsSeedsEmbeddedInOutput() {
  const catalogPath = 'server/utils/newsSeedEmbedded.ts'
  if (!existsSync(catalogPath)) {
    fail(`Missing ${catalogPath}. Run "npm run embed:news-seeds" or "npm run postinstall" first.`)
  }
  const catalog = readFileSync(catalogPath, 'utf8')
  const slugs = [...catalog.matchAll(/^ {2}"([a-z0-9-]+)\.md":/gm)].map(match => match[1])
  if (slugs.length === 0) {
    fail('Embedded news catalog does not list any seed markdown files')
  }
  const files = collectOutputTextFiles('.output/server')
  const haystack = files.map(file => readFileSync(file, 'utf8')).join('\n')
  const missing = slugs.filter(slug => !haystack.includes(slug))
  if (missing.length) {
    fail(`Production build is missing embedded news seed slug(s): ${missing.join(', ')}`)
  }
  console.log(`[verify] production output includes ${slugs.length} embedded news seed slug(s)`)
}

assertNewsSeedsEmbeddedInOutput()

function headerIncludes(response, name, expectedValue) {
  const actual = response.headers.get(name) || ''
  return actual.toLowerCase().includes(expectedValue.toLowerCase())
}

function assertPrivateApiHeaders(response, path) {
  if (!headerIncludes(response, 'cache-control', 'no-store')) {
    fail(`Expected ${path} to include Cache-Control: no-store`)
  }

  if (!headerIncludes(response, 'x-robots-tag', 'noindex')) {
    fail(`Expected ${path} to include X-Robots-Tag: noindex`)
  }

  const vary = (response.headers.get('vary') || '').toLowerCase()
  if (!vary.includes('cookie') || !vary.includes('authorization')) {
    fail(`Expected ${path} to vary on Cookie and Authorization`)
  }
}

async function tryReservePort(candidatePort) {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.unref()

    server.once('error', (error) => {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'EADDRINUSE') {
        resolve(null)
        return
      }

      reject(error)
    })

    server.listen(candidatePort, '127.0.0.1', () => {
      const address = server.address()
      const resolvedPort = typeof address === 'object' && address ? address.port : candidatePort
      server.close(() => resolve(resolvedPort))
    })
  })
}

async function resolveSmokePort() {
  if (process.env.SMOKE_BASE_URL) {
    return port
  }

  const preferredPort = await tryReservePort(port)
  if (preferredPort !== null) {
    return preferredPort
  }

  const fallbackPort = await tryReservePort(0)
  if (fallbackPort !== null) {
    console.log(`[verify] Port ${port} was already in use, using ${fallbackPort} instead`)
    return fallbackPort
  }

  fail('Could not reserve a free port for the smoke test server')
}

async function waitForServer() {
  const deadline = Date.now() + startupTimeoutMs

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/health`)
      if (response.ok) return
    } catch {
      // Keep polling until the timeout is reached.
    }

    await delay(500)
  }

  fail(`Smoke test server did not become ready within ${startupTimeoutMs / 1000}s`)
}

async function verifyEndpoints() {
  for (const endpoint of endpoints) {
    const response = await fetch(`${baseUrl}${endpoint.path}`)
    const body = await response.text()

    if (response.status !== endpoint.expectedStatus) {
      fail(`Expected ${endpoint.path} to return ${endpoint.expectedStatus}, got ${response.status}`)
    }

    if (!body.includes(endpoint.mustInclude)) {
      fail(`Response for ${endpoint.path} did not contain expected marker: ${endpoint.mustInclude}`)
    }

    console.log(`[verify] ${endpoint.path} -> ${response.status}`)
  }
}

// Drafts are admin-only: nothing a public page loads (its HTML, payload and initial scripts) may mention the draft
// storage or the draft endpoints. The admin SPA chunks are loaded lazily by /admin routes and are not scanned here.
const DRAFT_MARKERS = ['content_drafts', 'admin/content/drafts', 'admin/content/publish', 'useContentDraft']

async function verifyDraftsNotPublic() {
  for (const path of ['/', '/guide', '/faq', '/strings', '/changelog']) {
    const response = await fetch(`${baseUrl}${path}`)
    const html = await response.text()
    if (response.status !== 200) fail(`Expected ${path} to return 200 for the draft check, got ${response.status}`)
    const assets = new Set([...html.matchAll(/(?:href|src)="(\/_nuxt\/[^"?#]+\.js)"/g)].map(m => m[1]))
    const sources = [[path, html]]
    for (const asset of assets) {
      const res = await fetch(`${baseUrl}${asset}`)
      sources.push([asset, await res.text()])
    }
    for (const [name, text] of sources) {
      const hit = DRAFT_MARKERS.find(marker => text.includes(marker))
      if (hit) fail(`Draft marker "${hit}" is reachable from the public page ${path} (${name})`)
    }
    console.log(`[verify] ${path} -> no draft markers in the HTML and ${assets.size} initial scripts`)
  }
}

// A scoped `:global(html.light) .x :deep(y)` compiles to a bare `html.light{...}` rule that restyles the whole page.

async function verifyTipTapNotPrefetched() {
  const manifestPath = '.output/server/chunks/virtual/precomputed.mjs'
  if (!existsSync(manifestPath)) {
    fail(`missing client manifest at ${manifestPath}`)
  }
  const manifest = readFileSync(manifestPath, 'utf8')
  if (!manifest.includes('TipTapEditor')) {
    fail(`${manifestPath} has no TipTapEditor entry`)
  }
  const objects = []
  const collect = (index) => {
    const start = manifest.lastIndexOf('{', index)
    const end = manifest.indexOf('}', index)
    if (start >= 0 && end > start) objects.push(manifest.slice(start, end + 1))
  }
  for (let from = 0; ;) {
    const i = manifest.indexOf('name:"TipTapEditor"', from)
    if (i < 0) break
    collect(i)
    from = i + 1
  }
  for (let from = 0; ;) {
    const i = manifest.indexOf('TipTapEditor', from)
    if (i < 0) break
    const start = manifest.lastIndexOf('{', i)
    const end = manifest.indexOf('}', i)
    if (start >= 0 && end > start) {
      const obj = manifest.slice(start, end + 1)
      if (obj.includes('.css') || obj.includes('resourceType:"style"')) objects.push(obj)
    }
    from = i + 1
  }
  const leftovers = objects.filter(obj => obj.includes('prefetch:true') || obj.includes('preload:true'))
  if (leftovers.length) {
    fail(`TipTap chunk is still prefetched/preloaded in ${manifestPath}: ${leftovers[0].slice(0, 240)}`)
  }

  const response = await fetch(`${baseUrl}/guide`)
  if (response.status !== 200) fail(`/guide returned ${response.status}`)
  const html = await response.text()
  const tags = [...html.matchAll(/<link[^>]+rel=["'](prefetch|modulepreload)["'][^>]*>/gi)].map(m => m[0])
  const bad = tags.filter(tag => /tiptap|prosemirror/i.test(tag))
  if (bad.length) fail(`/guide HTML prefetches TipTap: ${bad[0]}`)
  console.log('[verify] /guide -> TipTap chunk is not prefetched in the client manifest or HTML')
}

async function verifyNoBareThemeRules() {
  for (const path of ['/', '/guide', '/faq', '/strings', '/changelog', '/about']) {
    const html = await (await fetch(`${baseUrl}${path}`)).text()
    const sheets = [...html.matchAll(/href="(\/_nuxt\/[^"?#]+\.css)"/g)].map(m => m[1])
    const sources = [[path, html]]
    for (const sheet of sheets) sources.push([sheet, await (await fetch(`${baseUrl}${sheet}`)).text()])
    for (const [name, text] of sources) {
      const bare = text.match(/(?:^|[}>])\s*html\.(?:light|dark)\s*\{[^}]*\}/)
      if (bare) fail(`A bare theme rule "${bare[0].trim().slice(0, 80)}" in ${name} (public page ${path}) restyles the whole page`)
    }
    console.log(`[verify] ${path} -> no bare html.light / html.dark rules in ${sheets.length} stylesheets and the inline styles`)
  }
}

/** The cached page is shared by all visitors: the cookie bar in it must not depend on one visitor's cookie or headers. */
async function verifyConsentBarInCachedHtml() {
  const choice = stats => `mg_consent=${encodeURIComponent(JSON.stringify({ v: 1, stats, ts: Date.now() }))}`
  // A query of its own, so the first request (with a cookie) is the one that fills the cache entry.
  const path = '/?verify=consent-bar'
  const bodies = []
  for (const headers of [{ cookie: choice(true) }, {}, { cookie: choice(false) }, { 'sec-gpc': '1', dnt: '1' }]) {
    const response = await fetch(`${baseUrl}${path}`, { headers })
    if (response.status !== 200) fail(`${path} returned ${response.status}`)
    if (response.headers.get('set-cookie')) fail(`${path} sets a cookie before any choice`)
    bodies.push(await response.text())
  }
  if (new Set(bodies).size !== 1) fail(`${path} is not served from one shared cache entry`)
  const html = bodies[0]
  const bar = html.match(/<section[^>]*data-testid="consent-banner"[^>]*>/)?.[0] || ''
  if (!bar.includes('data-prehydrate')) fail(`${path} has no server-rendered cookie bar`)
  const script = [...html.slice(0, html.indexOf('</head>')).matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .find(match => match[2].includes('consent-ask'))
  if (!script || !/\bnonce="[^"]+"/.test(script[1])) fail(`${path} has no nonced consent script in the head`)
  if (/adsbygoogle\.js/.test(html)) fail(`${path} references the ad script before any choice`)
  console.log(`[verify] ${path} -> cookie bar in the cached HTML, identical with and without a stored choice`)
}

async function verifyHotlinkLogos() {
  for (const path of ['/logo.png', '/logo-300.png']) {
    const response = await fetch(`${baseUrl}${path}`)
    if (!response.ok) {
      fail(`Expected ${path} to return 200, got ${response.status}`)
    }
    const corp = (response.headers.get('cross-origin-resource-policy') || '').toLowerCase()
    if (corp !== 'cross-origin') {
      fail(`Expected ${path} Cross-Origin-Resource-Policy: cross-origin, got ${corp || '(missing)'}`)
    }
    console.log(`[verify] ${path} -> ${response.status} CORP=${corp}`)
  }
}

async function verifyPublicApiFlows() {
  const homeContentResponse = await fetch(`${baseUrl}/api/v1/content/home`)
  const homeContentBody = await homeContentResponse.json()

  if (!homeContentResponse.ok || !homeContentBody?.success) {
    fail(`Expected public home content lookup to succeed, got ${homeContentResponse.status}`)
  }

  const heroTitle = homeContentBody?.data?.hero?.title
  if (typeof heroTitle !== 'string' || heroTitle.length === 0) {
    const keys = homeContentBody?.data ? Object.keys(homeContentBody.data) : []
    const heroKeys = homeContentBody?.data?.hero ? Object.keys(homeContentBody.data.hero) : []
    fail(`Public home content response did not include a non-empty hero title. sections=${JSON.stringify(keys)} hero_keys=${JSON.stringify(heroKeys)} body=${JSON.stringify(homeContentBody).slice(0, 800)}`)
  }

  const homeContentFallbackResponse = await fetch(`${baseUrl}/api/v1/content/home?locale=de`)
  const homeContentFallbackBody = await homeContentFallbackResponse.json()

  if (!homeContentFallbackResponse.ok || !homeContentFallbackBody?.success) {
    fail(`Expected public home content locale fallback to succeed, got ${homeContentFallbackResponse.status}`)
  }

  const fallbackHeroTitle = homeContentFallbackBody?.data?.hero?.title
  if (typeof fallbackHeroTitle !== 'string' || fallbackHeroTitle.length === 0) {
    fail('Public home content locale fallback did not return a non-empty hero title')
  }

  const passkeyOptionsResponse = await fetch(`${baseUrl}/api/v1/auth/webauthn/login-options`, {
    method: 'POST',
  })
  const passkeyOptionsBody = await passkeyOptionsResponse.json()

  if (!passkeyOptionsResponse.ok || !passkeyOptionsBody?.success) {
    fail(`Expected public passkey options lookup to succeed, got ${passkeyOptionsResponse.status}`)
  }

  if (typeof passkeyOptionsBody?.meta?.hasPasskeys !== 'boolean') {
    fail('Passkey options response did not include meta.hasPasskeys')
  }

  assertPrivateApiHeaders(passkeyOptionsResponse, '/api/v1/auth/webauthn/login-options')

  const publicProfilesResponse = await fetch(`${baseUrl}/api/v1/profiles`)
  const publicProfilesBody = await publicProfilesResponse.json()

  if (!publicProfilesResponse.ok || !publicProfilesBody?.success || typeof publicProfilesBody?.data !== 'object') {
    fail(`Expected public profiles lookup to succeed, got ${publicProfilesResponse.status}`)
  }

  if (typeof publicProfilesBody?.meta?.count !== 'number') {
    fail('Public profiles response did not include numeric meta.count')
  }

  const publicLayoutsResponse = await fetch(`${baseUrl}/api/v1/layouts`)
  const publicLayoutsBody = await publicLayoutsResponse.json()

  if (!publicLayoutsResponse.ok || !publicLayoutsBody?.success || !Array.isArray(publicLayoutsBody?.data)) {
    fail(`Expected public layouts lookup to succeed, got ${publicLayoutsResponse.status}`)
  }

  if (typeof publicLayoutsBody?.meta?.count !== 'number') {
    fail('Public layouts response did not include numeric meta.count')
  }

  const publicWowupResponse = await fetch(`${baseUrl}/api/v1/wowup`)
  const publicWowupBody = await publicWowupResponse.json()

  if (!publicWowupResponse.ok || !publicWowupBody?.success || typeof publicWowupBody?.data !== 'object') {
    fail(`Expected public WowUp lookup to succeed, got ${publicWowupResponse.status}`)
  }

  if (typeof publicWowupBody?.meta?.count !== 'number') {
    fail('Public WowUp response did not include numeric meta.count')
  }

  const catalogSummaryResponse = await fetch(`${baseUrl}/api/v1/catalog-summary`)
  const catalogSummaryBody = await catalogSummaryResponse.json()

  if (!catalogSummaryResponse.ok || !catalogSummaryBody?.success || typeof catalogSummaryBody?.data !== 'object') {
    fail(`Expected catalog summary lookup to succeed, got ${catalogSummaryResponse.status}`)
  }

  const catalog = catalogSummaryBody.data
  if (!Array.isArray(catalog?.addonNames)
    || typeof catalog?.profileCount !== 'number'
    || typeof catalog?.layoutCount !== 'number'
    || typeof catalog?.wowupCount !== 'number'
    || typeof catalog?.changelogCount !== 'number') {
    fail('Catalog summary response missing addonNames/count fields')
  }

  const publicAddonsResponse = await fetch(`${baseUrl}/api/v1/addons`)
  const publicAddonsBody = await publicAddonsResponse.json()

  if (!publicAddonsResponse.ok || !publicAddonsBody?.success) {
    fail(`Expected public addons lookup to succeed, got ${publicAddonsResponse.status}`)
  }

  const addonData = publicAddonsBody?.data
  if (!addonData
    || !Array.isArray(addonData.required)
    || !Array.isArray(addonData.core)
    || !Array.isArray(addonData.optional)) {
    fail('Public addons response missing required/core/optional arrays')
  }

  if (typeof addonData.total !== 'number' || addonData.total === 0) {
    fail('Public addons response total should be a positive number')
  }

  console.log('[verify] /api/v1/content/home -> ' + homeContentResponse.status)
  console.log('[verify] /api/v1/content/home?locale=de -> ' + homeContentFallbackResponse.status)
  console.log('[verify] /api/v1/auth/webauthn/login-options -> ' + passkeyOptionsResponse.status)
  console.log('[verify] /api/v1/profiles -> ' + publicProfilesResponse.status)
  console.log('[verify] /api/v1/layouts -> ' + publicLayoutsResponse.status)
  console.log('[verify] /api/v1/wowup -> ' + publicWowupResponse.status)
  console.log('[verify] /api/v1/catalog-summary -> ' + catalogSummaryResponse.status)
  console.log('[verify] /api/v1/addons -> ' + publicAddonsResponse.status + ' (total: ' + addonData.total + ')')
}

async function verifySyncApiFlow() {
  const unauthorized = await fetch(`${baseUrl}/api/v1/sync/profiles`)
  const expectedUnauthorizedStatus = bearerToken ? 401 : 503
  if (unauthorized.status !== expectedUnauthorizedStatus) {
    fail(`Expected unauthenticated sync API to return ${expectedUnauthorizedStatus}, got ${unauthorized.status}`)
  }
  assertPrivateApiHeaders(unauthorized, '/api/v1/sync/profiles')

  if (!bearerToken) {
    console.log('[verify] /api/v1/sync/profiles -> 503 (API_BEARER_TOKEN unset)')
    return
  }

  const headers = { Authorization: `Bearer ${bearerToken}` }
  const endpoints = [
    { path: '/api/v1/sync/snapshot', shape: 'object' },
    { path: '/api/v1/sync/profiles', shape: 'object' },
    { path: '/api/v1/sync/wowup', shape: 'object' },
    { path: '/api/v1/sync/layouts/grouped', shape: 'object' },
  ]
  for (const endpoint of endpoints) {
    const response = await fetch(`${baseUrl}${endpoint.path}`, { headers })
    const body = await response.json()
    if (!response.ok || !body?.success || typeof body?.data !== endpoint.shape) {
      fail(`Expected authenticated ${endpoint.path} lookup to succeed, got ${response.status}`)
    }
    assertPrivateApiHeaders(response, endpoint.path)
    console.log(`[verify] ${endpoint.path} -> ${response.status}`)
  }
}

function readCookieHeader(response) {
  const getSetCookie = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie.bind(response.headers)
    : null
  const cookieLines = getSetCookie
    ? getSetCookie()
    : [response.headers.get('set-cookie')].filter(Boolean)

  return cookieLines
    .map((value) => value.split(';', 1)[0])
    .filter(Boolean)
    .join('; ')
}

async function verifyAdminAuthFlow() {
  const unauthenticatedSessionResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`)
  if (unauthenticatedSessionResponse.status !== 401) {
    fail(`Expected unauthenticated current session lookup to return 401, got ${unauthenticatedSessionResponse.status}`)
  }

  assertPrivateApiHeaders(unauthenticatedSessionResponse, '/api/v1/admin/sessions/current (unauthenticated)')

  const unauthenticatedSystemInfoResponse = await fetch(`${baseUrl}/api/v1/admin/system/info`)
  if (unauthenticatedSystemInfoResponse.status !== 401) {
    fail(`Expected unauthenticated system info lookup to return 401, got ${unauthenticatedSystemInfoResponse.status}`)
  }

  assertPrivateApiHeaders(unauthenticatedSystemInfoResponse, '/api/v1/admin/system/info (unauthenticated)')

  const invalidLoginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      username: `${authSmokeUsername}-invalid`,
      password: authSmokePassword,
    }),
  })

  if (invalidLoginResponse.status !== 401) {
    fail(`Expected invalid admin login to return 401, got ${invalidLoginResponse.status}`)
  }

  assertPrivateApiHeaders(invalidLoginResponse, '/api/v1/auth/login (invalid)')

  const loginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      username: authSmokeUsername,
      password: authSmokePassword,
    }),
  })

  if (loginResponse.status === 401 && !authSmokeExplicit && !authSmokeRequired) {
    console.log('[verify] Auth smoke skipped: existing admin password does not match the seeded smoke password.')
    return
  }

  const loginBody = await loginResponse.json()
  if (!loginResponse.ok || !loginBody?.success) {
    fail(`Expected admin login to succeed, got ${loginResponse.status}`)
  }

  assertPrivateApiHeaders(loginResponse, '/api/v1/auth/login')

  const authCookie = readCookieHeader(loginResponse)

  if (!authCookie) {
    fail('Admin login did not return an auth cookie')
  }

  const sessionResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`, {
    headers: {
      cookie: authCookie,
    },
  })
  const sessionBody = await sessionResponse.json()

  if (!sessionResponse.ok || !sessionBody?.success) {
    fail(`Expected current session lookup to succeed, got ${sessionResponse.status}`)
  }

  assertPrivateApiHeaders(sessionResponse, '/api/v1/admin/sessions/current')

  if (sessionBody?.data?.user?.username !== authSmokeUsername) {
    fail('Current session response did not return the expected admin user')
  }

  const sessionsResponse = await fetch(`${baseUrl}/api/v1/admin/sessions`, {
    headers: {
      cookie: authCookie,
    },
  })
  const sessionsBody = await sessionsResponse.json()

  if (!sessionsResponse.ok || !sessionsBody?.success || !Array.isArray(sessionsBody?.data)) {
    fail(`Expected session list lookup to succeed, got ${sessionsResponse.status}`)
  }

  assertPrivateApiHeaders(sessionsResponse, '/api/v1/admin/sessions')

  if (!sessionsBody.data.some((session) => session?.isCurrent === true)) {
    fail('Session list response did not mark a current session')
  }

  const passkeysResponse = await fetch(`${baseUrl}/api/v1/admin/passkeys`, {
    headers: {
      cookie: authCookie,
    },
  })
  const passkeysBody = await passkeysResponse.json()

  if (!passkeysResponse.ok || !passkeysBody?.success || !Array.isArray(passkeysBody?.data)) {
    fail(`Expected passkeys lookup to succeed, got ${passkeysResponse.status}`)
  }

  assertPrivateApiHeaders(passkeysResponse, '/api/v1/admin/passkeys')

  const loginAttemptsResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/login-attempts?limit=5`, {
    headers: {
      cookie: authCookie,
    },
  })
  const loginAttemptsBody = await loginAttemptsResponse.json()

  if (!loginAttemptsResponse.ok || !loginAttemptsBody?.success || !Array.isArray(loginAttemptsBody?.data)) {
    fail(`Expected login attempts lookup to succeed, got ${loginAttemptsResponse.status}`)
  }

  assertPrivateApiHeaders(loginAttemptsResponse, '/api/v1/admin/sessions/login-attempts')

  if (typeof loginAttemptsBody?.meta?.stats?.totalAttempts !== 'number') {
    fail('Login attempts response did not include numeric stats')
  }

  const systemInfoResponse = await fetch(`${baseUrl}/api/v1/admin/system/info`, {
    headers: {
      cookie: authCookie,
    },
  })
  const systemInfoBody = await systemInfoResponse.json()

  if (!systemInfoResponse.ok || !systemInfoBody?.success) {
    fail(`Expected admin system info lookup to succeed, got ${systemInfoResponse.status}`)
  }

  assertPrivateApiHeaders(systemInfoResponse, '/api/v1/admin/system/info')

  const adminSettingsResponse = await fetch(`${baseUrl}/api/v1/admin/settings`, {
    headers: {
      cookie: authCookie,
    },
  })
  const adminSettingsBody = await adminSettingsResponse.json()

  if (!adminSettingsResponse.ok || !adminSettingsBody?.success || typeof adminSettingsBody?.data !== 'object') {
    fail(`Expected admin settings lookup to succeed, got ${adminSettingsResponse.status}`)
  }

  assertPrivateApiHeaders(adminSettingsResponse, '/api/v1/admin/settings')

  const notificationsResponse = await fetch(`${baseUrl}/api/v1/admin/notifications`, {
    headers: {
      cookie: authCookie,
    },
  })
  const notificationsBody = await notificationsResponse.json()

  if (!notificationsResponse.ok || !notificationsBody?.success || !Array.isArray(notificationsBody?.data)) {
    fail(`Expected admin notifications lookup to succeed, got ${notificationsResponse.status}`)
  }

  assertPrivateApiHeaders(notificationsResponse, '/api/v1/admin/notifications')

  const statsResponse = await fetch(`${baseUrl}/api/v1/admin/stats`, {
    headers: {
      cookie: authCookie,
    },
  })
  const statsBody = await statsResponse.json()

  if (!statsResponse.ok || !statsBody?.success || typeof statsBody?.data !== 'object') {
    fail(`Expected admin stats lookup to succeed, got ${statsResponse.status}`)
  }

  if (typeof statsBody?.data?.profiles !== 'number' || typeof statsBody?.data?.totalCopies !== 'number') {
    fail('Admin stats response did not include numeric summary counts')
  }

  assertPrivateApiHeaders(statsResponse, '/api/v1/admin/stats')

  const apiKeysResponse = await fetch(`${baseUrl}/api/v1/admin/api-keys`, {
    headers: {
      cookie: authCookie,
    },
  })
  const apiKeysBody = await apiKeysResponse.json()

  if (!apiKeysResponse.ok || !apiKeysBody?.success || !Array.isArray(apiKeysBody?.data)) {
    fail(`Expected admin api keys lookup to succeed, got ${apiKeysResponse.status}`)
  }

  assertPrivateApiHeaders(apiKeysResponse, '/api/v1/admin/api-keys')

  const githubStatusResponse = await fetch(`${baseUrl}/api/v1/admin/github/status`, {
    headers: {
      cookie: authCookie,
    },
  })
  const githubStatusBody = await githubStatusResponse.json()

  if (!githubStatusResponse.ok || !githubStatusBody?.success || typeof githubStatusBody?.data !== 'object') {
    fail(`Expected admin GitHub status lookup to succeed, got ${githubStatusResponse.status}`)
  }

  if (typeof githubStatusBody?.data?.configured !== 'boolean') {
    fail('Admin GitHub status response did not include configured state')
  }

  assertPrivateApiHeaders(githubStatusResponse, '/api/v1/admin/github/status')

  const contentResponse = await fetch(`${baseUrl}/api/v1/admin/content/home`, {
    headers: {
      cookie: authCookie,
    },
  })
  const contentBody = await contentResponse.json()

  if (!contentResponse.ok || !contentBody?.success || typeof contentBody?.data !== 'object') {
    fail(`Expected admin content lookup to succeed, got ${contentResponse.status}`)
  }

  assertPrivateApiHeaders(contentResponse, '/api/v1/admin/content/home')

  const faqsAdminResponse = await fetch(`${baseUrl}/api/v1/admin/faqs`, {
    headers: {
      cookie: authCookie,
    },
  })
  const faqsAdminBody = await faqsAdminResponse.json()

  if (!faqsAdminResponse.ok || !faqsAdminBody?.success || !Array.isArray(faqsAdminBody?.data)) {
    fail(`Expected admin FAQ lookup to succeed, got ${faqsAdminResponse.status}`)
  }

  assertPrivateApiHeaders(faqsAdminResponse, '/api/v1/admin/faqs')

  const fieldsResponse = await fetch(`${baseUrl}/api/v1/admin/fields`, {
    headers: {
      cookie: authCookie,
    },
  })
  const fieldsBody = await fieldsResponse.json()

  if (!fieldsResponse.ok || !fieldsBody?.success || !Array.isArray(fieldsBody?.data)) {
    fail(`Expected admin fields lookup to succeed, got ${fieldsResponse.status}`)
  }

  assertPrivateApiHeaders(fieldsResponse, '/api/v1/admin/fields')

  const changelogsResponse = await fetch(`${baseUrl}/api/v1/admin/changelogs`, {
    headers: {
      cookie: authCookie,
    },
  })
  const changelogsBody = await changelogsResponse.json()

  if (!changelogsResponse.ok || !changelogsBody?.success || !Array.isArray(changelogsBody?.data)) {
    fail(`Expected admin changelogs lookup to succeed, got ${changelogsResponse.status}`)
  }

  assertPrivateApiHeaders(changelogsResponse, '/api/v1/admin/changelogs')

  const adminProfilesResponse = await fetch(`${baseUrl}/api/v1/admin/profiles`, {
    headers: {
      cookie: authCookie,
    },
  })
  const adminProfilesBody = await adminProfilesResponse.json()

  if (!adminProfilesResponse.ok || !adminProfilesBody?.success || !Array.isArray(adminProfilesBody?.data)) {
    fail(`Expected admin profiles lookup to succeed, got ${adminProfilesResponse.status}`)
  }

  assertPrivateApiHeaders(adminProfilesResponse, '/api/v1/admin/profiles')

  const adminLayoutsResponse = await fetch(`${baseUrl}/api/v1/admin/layouts`, {
    headers: {
      cookie: authCookie,
    },
  })
  const adminLayoutsBody = await adminLayoutsResponse.json()

  if (!adminLayoutsResponse.ok || !adminLayoutsBody?.success || !Array.isArray(adminLayoutsBody?.data)) {
    fail(`Expected admin layouts lookup to succeed, got ${adminLayoutsResponse.status}`)
  }

  assertPrivateApiHeaders(adminLayoutsResponse, '/api/v1/admin/layouts')

  const adminWowupResponse = await fetch(`${baseUrl}/api/v1/admin/wowup`, {
    headers: {
      cookie: authCookie,
    },
  })
  const adminWowupBody = await adminWowupResponse.json()

  if (!adminWowupResponse.ok || !adminWowupBody?.success || !Array.isArray(adminWowupBody?.data)) {
    fail(`Expected admin WowUp lookup to succeed, got ${adminWowupResponse.status}`)
  }

  assertPrivateApiHeaders(adminWowupResponse, '/api/v1/admin/wowup')

  const usersResponse = await fetch(`${baseUrl}/api/v1/admin/users`, {
    headers: {
      cookie: authCookie,
    },
  })
  const usersBody = await usersResponse.json()

  if (!usersResponse.ok || !usersBody?.success || !Array.isArray(usersBody?.data)) {
    fail(`Expected admin users lookup to succeed, got ${usersResponse.status}`)
  }

  if (!usersBody.data.some((user) => user?.username === authSmokeUsername)) {
    fail('Admin users response did not include the active admin user')
  }

  assertPrivateApiHeaders(usersResponse, '/api/v1/admin/users')

  // Fresh bootstrap databases historically lacked physical foreign keys even
  // though the Drizzle schema declares cascades. Verify deletion invalidates a
  // real cookie and does not leave an orphaned authenticated session behind.
  const disposableUsername = `smoke-viewer-${Date.now()}`
  const disposablePassword = 'SmokeDelete1-password'
  const createDisposableResponse = await fetch(`${baseUrl}/api/v1/admin/users`, {
    method: 'POST',
    headers: {
      cookie: authCookie,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      username: disposableUsername,
      password: disposablePassword,
      role: 'viewer',
    }),
  })
  const createDisposableBody = await createDisposableResponse.json()
  const disposableUserId = createDisposableBody?.data?.id
  if (!createDisposableResponse.ok || !createDisposableBody?.success || !Number.isInteger(disposableUserId)) {
    fail(`Expected disposable user creation to succeed, got ${createDisposableResponse.status}`)
  }

  const disposableLoginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: disposableUsername, password: disposablePassword }),
  })
  const disposableLoginBody = await disposableLoginResponse.json()
  const disposableCookie = readCookieHeader(disposableLoginResponse)
  if (!disposableLoginResponse.ok || !disposableLoginBody?.success || !disposableCookie) {
    fail(`Expected disposable user login to succeed, got ${disposableLoginResponse.status}`)
  }

  const deleteDisposableResponse = await fetch(`${baseUrl}/api/v1/admin/users/${disposableUserId}`, {
    method: 'DELETE',
    headers: { cookie: authCookie },
  })
  const deleteDisposableBody = await deleteDisposableResponse.json()
  if (!deleteDisposableResponse.ok || !deleteDisposableBody?.success) {
    fail(`Expected disposable user deletion to succeed, got ${deleteDisposableResponse.status}`)
  }

  const deletedUserSessionResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`, {
    headers: { cookie: disposableCookie },
  })
  if (deletedUserSessionResponse.status !== 401) {
    fail(`Expected deleted-user session to return 401, got ${deletedUserSessionResponse.status}`)
  }

  assertPrivateApiHeaders(deletedUserSessionResponse, 'deleted-user /api/v1/admin/sessions/current')

  const activityStatsResponse = await fetch(`${baseUrl}/api/v1/admin/activity/stats`, {
    headers: {
      cookie: authCookie,
    },
  })
  const activityStatsBody = await activityStatsResponse.json()

  if (!activityStatsResponse.ok || !activityStatsBody?.success) {
    fail(`Expected admin activity stats lookup to succeed, got ${activityStatsResponse.status}`)
  }

  if (typeof activityStatsBody?.data?.created !== 'number') {
    fail('Admin activity stats response did not include numeric counters')
  }

  assertPrivateApiHeaders(activityStatsResponse, '/api/v1/admin/activity/stats')

  const activityResponse = await fetch(`${baseUrl}/api/v1/admin/activity?limit=5`, {
    headers: {
      cookie: authCookie,
    },
  })
  const activityBody = await activityResponse.json()

  if (!activityResponse.ok || !activityBody?.success || !Array.isArray(activityBody?.data?.items)) {
    fail(`Expected admin activity lookup to succeed, got ${activityResponse.status}`)
  }

  if (typeof activityBody?.data?.total !== 'number') {
    fail('Admin activity response did not include numeric totals')
  }

  assertPrivateApiHeaders(activityResponse, '/api/v1/admin/activity')

  const secondLoginResponse = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      username: authSmokeUsername,
      password: authSmokePassword,
    }),
  })
  const secondLoginBody = await secondLoginResponse.json()

  if (!secondLoginResponse.ok || !secondLoginBody?.success) {
    fail(`Expected second admin login to succeed, got ${secondLoginResponse.status}`)
  }

  const secondAuthCookie = readCookieHeader(secondLoginResponse)

  if (!secondAuthCookie) {
    fail('Second admin login did not return an auth cookie')
  }

  const revokeOthersResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/revoke-others`, {
    method: 'POST',
    headers: {
      cookie: authCookie,
    },
  })
  const revokeOthersBody = await revokeOthersResponse.json()

  if (!revokeOthersResponse.ok || !revokeOthersBody?.success) {
    fail(`Expected revoke-others to succeed, got ${revokeOthersResponse.status}`)
  }

  assertPrivateApiHeaders(revokeOthersResponse, '/api/v1/admin/sessions/revoke-others')

  if ((revokeOthersBody?.data?.revokedCount ?? 0) < 1) {
    fail('Expected revoke-others to revoke at least one additional session')
  }

  const revokedOtherSessionResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`, {
    headers: {
      cookie: secondAuthCookie,
    },
  })

  if (revokedOtherSessionResponse.status !== 401) {
    fail(`Expected revoked secondary session check to return 401, got ${revokedOtherSessionResponse.status}`)
  }

  assertPrivateApiHeaders(revokedOtherSessionResponse, 'revoked secondary /api/v1/admin/sessions/current')

  const survivingSessionResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`, {
    headers: {
      cookie: authCookie,
    },
  })
  const survivingSessionBody = await survivingSessionResponse.json()

  if (!survivingSessionResponse.ok || !survivingSessionBody?.success) {
    fail(`Expected primary session to remain valid after revoke-others, got ${survivingSessionResponse.status}`)
  }

  assertPrivateApiHeaders(survivingSessionResponse, 'surviving /api/v1/admin/sessions/current')

  const logoutResponse = await fetch(`${baseUrl}/api/v1/auth/logout`, {
    method: 'POST',
    headers: {
      cookie: authCookie,
    },
  })

  if (!logoutResponse.ok) {
    fail(`Expected logout to succeed, got ${logoutResponse.status}`)
  }

  assertPrivateApiHeaders(logoutResponse, '/api/v1/auth/logout')

  const revokedResponse = await fetch(`${baseUrl}/api/v1/admin/sessions/current`, {
    headers: {
      cookie: authCookie,
    },
  })

  if (revokedResponse.status !== 401) {
    fail(`Expected revoked session check to return 401, got ${revokedResponse.status}`)
  }

  assertPrivateApiHeaders(revokedResponse, 'revoked /api/v1/admin/sessions/current')

  console.log('[verify] unauthenticated /api/v1/admin/sessions/current -> ' + unauthenticatedSessionResponse.status)
  console.log('[verify] unauthenticated /api/v1/admin/system/info -> ' + unauthenticatedSystemInfoResponse.status)
  console.log('[verify] invalid /api/v1/auth/login -> ' + invalidLoginResponse.status)
  console.log('[verify] /api/v1/auth/login -> ' + loginResponse.status)
  console.log('[verify] /api/v1/admin/sessions/current -> ' + sessionResponse.status)
  console.log('[verify] /api/v1/admin/sessions -> ' + sessionsResponse.status)
  console.log('[verify] /api/v1/admin/passkeys -> ' + passkeysResponse.status)
  console.log('[verify] /api/v1/admin/sessions/login-attempts -> ' + loginAttemptsResponse.status)
  console.log('[verify] /api/v1/admin/system/info -> ' + systemInfoResponse.status)
  console.log('[verify] /api/v1/admin/settings -> ' + adminSettingsResponse.status)
  console.log('[verify] /api/v1/admin/notifications -> ' + notificationsResponse.status)
  console.log('[verify] /api/v1/admin/stats -> ' + statsResponse.status)
  console.log('[verify] /api/v1/admin/api-keys -> ' + apiKeysResponse.status)
  console.log('[verify] /api/v1/admin/github/status -> ' + githubStatusResponse.status)
  console.log('[verify] /api/v1/admin/content/home -> ' + contentResponse.status)
  console.log('[verify] /api/v1/admin/faqs -> ' + faqsAdminResponse.status)
  console.log('[verify] /api/v1/admin/fields -> ' + fieldsResponse.status)
  console.log('[verify] /api/v1/admin/changelogs -> ' + changelogsResponse.status)
  console.log('[verify] /api/v1/admin/profiles -> ' + adminProfilesResponse.status)
  console.log('[verify] /api/v1/admin/layouts -> ' + adminLayoutsResponse.status)
  console.log('[verify] /api/v1/admin/wowup -> ' + adminWowupResponse.status)
  console.log('[verify] /api/v1/admin/users -> ' + usersResponse.status)
  console.log('[verify] deleted-user session -> ' + deletedUserSessionResponse.status)
  console.log('[verify] /api/v1/admin/activity/stats -> ' + activityStatsResponse.status)
  console.log('[verify] /api/v1/admin/activity -> ' + activityResponse.status)
  console.log('[verify] second /api/v1/auth/login -> ' + secondLoginResponse.status)
  console.log('[verify] /api/v1/admin/sessions/revoke-others -> ' + revokeOthersResponse.status)
  console.log('[verify] revoked secondary session -> ' + revokedOtherSessionResponse.status)
  console.log('[verify] /api/v1/auth/logout -> ' + logoutResponse.status)
  console.log('[verify] revoked admin session -> ' + revokedResponse.status)
}

port = await resolveSmokePort()
baseUrl = process.env.SMOKE_BASE_URL || `http://127.0.0.1:${port}`

const child = spawn(process.execPath, [serverEntrypoint], {
  env: {
    ...process.env,
    NODE_ENV: 'production',
    NITRO_PORT: String(port),
    PORT: String(port),
    HOST: '127.0.0.1',
    NITRO_HOST: '127.0.0.1',
    NUXT_JWT_SECRET: process.env.NUXT_JWT_SECRET || 'smoke-test-secret-not-for-production',
    NUXT_ADMIN_PASSWORD: seededAdminPassword,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
})

let stdout = ''
let stderr = ''

child.stdout.on('data', (chunk) => {
  const text = chunk.toString()
  stdout += text
  process.stdout.write(text)
})

child.stderr.on('data', (chunk) => {
  const text = chunk.toString()
  stderr += text
  process.stderr.write(text)
})

try {
  await waitForServer()
  await verifyEndpoints()
  await verifyDraftsNotPublic()
  await verifyTipTapNotPrefetched()
  await verifyNoBareThemeRules()
  await verifyHotlinkLogos()
  await verifyConsentBarInCachedHtml()
  await verifyPublicApiFlows()
  await verifySyncApiFlow()
  await verifyAdminAuthFlow()
  console.log('[verify] Smoke test passed')
} catch (error) {
  const details = [stdout.trim(), stderr.trim()].filter(Boolean).join('\n')
  if (details) console.error('[verify] Captured server output:\n' + details)
  throw error
} finally {
  child.kill('SIGTERM')
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    delay(5000).then(() => {
      if (!child.killed) child.kill('SIGKILL')
    }),
  ])
}

// Sequential: never overlap the smoke server (OOM). Empty/missing NUXT_ADS must not crash prod start.
await verifyAdsProdStarts()
