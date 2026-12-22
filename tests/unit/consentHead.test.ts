/**
 * The inline head script decides before the first paint whether the cookie bar is shown. It repeats the rules of
 * consentFromCookieHeader and clientOptedOut, so it is run here against the same inputs as the real functions.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { runInNewContext } from 'node:vm'
import { CONSENT_MAX_AGE_MS, consentFromCookieHeader, consentValue } from '../../utils/consent'
import { CONSENT_ASK_CLASS, CONSENT_HEAD_SCRIPT } from '../../utils/consentHead'

type Click = (e: { target: unknown }) => void

function run(cookie: string, nav: Record<string, unknown> = {}, win: Record<string, unknown> = {}) {
  const classes: string[] = []
  const clicks: Click[] = []
  const window: Record<string, unknown> = { ...win }
  runInNewContext(CONSENT_HEAD_SCRIPT, {
    window,
    navigator: { doNotTrack: null, ...nav },
    document: {
      cookie,
      documentElement: { classList: { add: (c: string) => classes.push(c) } },
      addEventListener: (_: string, fn: Click) => clicks.push(fn),
    },
  })
  return { asks: classes.includes(CONSENT_ASK_CLASS), clicks, window }
}

const now = Date.now()
const enc = encodeURIComponent
const COOKIES: Record<string, string> = {
  'none': '',
  'another cookie only': 'a=1; b=2',
  'refused': `mg_consent=${enc(consentValue(false))}`,
  'accepted, between others': `a=1; mg_consent=${enc(consentValue(true))}; b=2`,
  'not encoded': `mg_consent=${consentValue(true)}`,
  'similar name': `xmg_consent=${enc(consentValue(true))}`,
  'empty': 'mg_consent=',
  'no equals sign': 'mg_consent',
  'broken encoding': 'mg_consent=%E0%A4%A',
  'not JSON': 'mg_consent=yes',
  'array': `mg_consent=${enc('[1,2,3]')}`,
  'null': 'mg_consent=null',
  'old version': `mg_consent=${enc(JSON.stringify({ v: 0, stats: true, ts: now }))}`,
  'stats is a string': `mg_consent=${enc(JSON.stringify({ v: 1, stats: 'true', ts: now }))}`,
  'ts is a string': `mg_consent=${enc(JSON.stringify({ v: 1, stats: true, ts: String(now) }))}`,
  'missing key': `mg_consent=${enc(JSON.stringify({ v: 1, stats: true }))}`,
  'extra key': `mg_consent=${enc(JSON.stringify({ v: 1, stats: true, ts: now, x: 1 }))}`,
  'expired': `mg_consent=${enc(consentValue(true, now - CONSENT_MAX_AGE_MS - 60_000))}`,
  'almost expired': `mg_consent=${enc(consentValue(true, now - CONSENT_MAX_AGE_MS + 60_000))}`,
  'from the future': `mg_consent=${enc(consentValue(true, now + 86_400_000 + 60_000))}`,
  'too long': `mg_consent=${enc(consentValue(true))}${'%20'.repeat(80)}`,
  'first of two counts (invalid first)': `mg_consent=no; mg_consent=${enc(consentValue(true))}`,
}

describe('consent head script', () => {
  for (const [name, cookie] of Object.entries(COOKIES)) {
    it(`agrees with consentFromCookieHeader: ${name}`, () => {
      assert.equal(run(cookie).asks, consentFromCookieHeader(cookie) === null)
    })
  }
  it('the matrix covers both answers', () => {
    assert.deepEqual(new Set(Object.values(COOKIES).map(c => run(c).asks)), new Set([true, false]))
  })

  it('a refusal signal keeps the bar hidden, like clientOptedOut', () => {
    assert.equal(run('', { doNotTrack: '1' }).asks, false)
    assert.equal(run('', { globalPrivacyControl: true }).asks, false)
    assert.equal(run('', { doNotTrack: undefined, msDoNotTrack: '1' }).asks, false)
    assert.equal(run('', { doNotTrack: undefined }, { doNotTrack: '1' }).asks, false)
    assert.equal(run('', { doNotTrack: '0', globalPrivacyControl: false }).asks, true)
    assert.equal(run('', { doNotTrack: 'unspecified' }).asks, true)
  })

  it('keeps an early click on a bar button and ignores every other click', () => {
    const { clicks, window } = run('')
    assert.equal(clicks.length, 1)
    clicks[0]!({ target: { closest: () => null } })
    clicks[0]!({ target: {} })
    assert.equal(window.__mgConsentClick, undefined)
    let asked = ''
    clicks[0]!({ target: { closest: (s: string) => { asked = s; return { getAttribute: () => 'necessary' } } } })
    assert.equal(window.__mgConsentClick, 'necessary')
    assert.match(asked, /data-prehydrate/) // after mount the component handles the click itself
    assert.equal(run(COOKIES.refused!).clicks.length, 0)
  })

  it('writes no cookie, uses no storage and sends nothing', () => {
    assert.doesNotMatch(CONSENT_HEAD_SCRIPT, /cookie\s*=[^=]|localStorage|sessionStorage|fetch|sendBeacon|XMLHttp|<\/script/i)
  })
})

describe('the server HTML of the bar is the same for everyone', () => {
  const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
  it('neither the bar nor its state reads a request cookie or header on the server', () => {
    for (const f of ['components/ConsentBanner.vue', 'composables/useConsent.ts', 'plugins/visitor-log.ts']) {
      assert.doesNotMatch(src(f), /useCookie|useRequestHeader|useRequestEvent|getCookie/, f)
    }
    assert.doesNotMatch(src('components/ConsentBanner.vue'), /= useIsDark\(|isDark \?/)
  })
  it('is rendered outside ClientOnly', () => {
    assert.match(src('layouts/default.vue'), /<ConsentBanner v-if="consentUi\.enabled\.value" \/>\s*<ClientOnly>/)
  })
})
