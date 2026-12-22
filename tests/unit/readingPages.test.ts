import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

/** Source guards for the reading pages, the status and error page and the bar at the bottom edge. */
const read = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8')
const template = (rel: string) => read(rel).split('<script setup')[0]!

const FILES = [
  'pages/changelog.vue', 'pages/faq.vue', 'pages/status.vue', 'error.vue',
  'components/FaqItem.vue', 'components/ConsentBanner.vue', 'components/WhatsNewBanner.vue', 'components/PublicSearch.vue',
  'components/PageView/About.vue', 'components/PageView/Imprint.vue', 'components/PageView/Privacy.vue',
]

describe('reading pages', () => {
  it('follow the theme through the tokens, not through isDark or palette classes', () => {
    for (const file of FILES) {
      assert.doesNotMatch(read(file), /= useIsDark\(|isDark \?/, file)
      assert.doesNotMatch(template(file), /\b(?:text|bg|border|divide)-(?:white|black|gray|silver|brand|amber|red)(?:-\d+)?\b|-\[#/, file)
    }
  })

  it('have no label above a heading and no gold button (none of them has one main action)', () => {
    for (const file of FILES) assert.doesNotMatch(template(file), /mg-kicker|font-mono|uppercase|mg-btn--primary/, file)
  })

  it('the shared page views lay out by container width, so the narrow admin preview keeps one column', () => {
    for (const file of ['components/PageView/About.vue', 'components/PageView/Privacy.vue']) {
      assert.match(read(file), /container-type: inline-size/, file)
      assert.doesNotMatch(read(file), /@media|\b(?:sm|md|lg|xl):/, file)
    }
  })
})

describe('bar at the bottom edge', () => {
  it('every choice in the cookie bar has the same class', () => {
    const src = read('components/ConsentBanner.vue')
    const buttons = src.match(/<button\b[^>]*>/g) ?? []
    assert.equal(buttons.length, 6)
    for (const button of buttons) assert.match(button, /:class="buttonClass"/)
    assert.match(src, /const buttonClass = 'mg-btn mg-btn--secondary'/)
  })

  it('the release note uses the same bar and waits for the cookie choice', () => {
    const src = read('components/WhatsNewBanner.vue')
    assert.match(src, /v-if="shown && !consentOpen"/)
    for (const file of ['components/ConsentBanner.vue', 'components/WhatsNewBanner.vue']) assert.match(read(file), /import '~\/assets\/css\/notice-bar\.css'/)
    assert.doesNotMatch(read('assets/css/notice-bar.css').replace(/\/\*[\s\S]*?\*\//g, ''), /whats-new|#[0-9a-f]{3,8}\b/i)
  })
})
