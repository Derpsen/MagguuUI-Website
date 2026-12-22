import { displayRichText } from './richText'

/** The guide numbers its steps itself, so a number typed into the title ("1. Install EllesmereUI") is dropped for display. */
export function guideStepTitle(title: string, index: number): string {
  const text = title.trim()
  const match = text.match(/^(\d+)[.)]\s+(.+)$/)
  if (match && Number(match[1]) === index + 1) return match[2]!
  return text || `Step ${index + 1}`
}

/**
 * Step text as sanitized HTML with slash commands marked (`<code class="guide-cmd">/mui</code>`), so the server HTML already
 * has their final size. composables/useCommandCodes.ts makes them copyable. SafeHtml sanitizes the result once more.
 */
export function guideStepHtml(content: string): string {
  return displayRichText(content, { breaks: true })
    .replace(/<code>(\/[a-z][^<]*)<\/code>/gi, '<code class="guide-cmd">$1</code>')
}

export type GuideStepAid = 'ellesmereui' | 'magguuui' | 'packs' | 'setup'

/** What the page puts next to a step (download, WowUp packs, command and picture). Read from the text, so steps can move in the admin. */
export function guideStepAid(title: string, content: string): GuideStepAid | null {
  if (/\binstall\b.*\bellesmereui\b/i.test(title)) return 'ellesmereui'
  if (/\binstall\b.*\bmagguuui\b/i.test(title)) return 'magguuui'
  if (/\bsetup\b|\bapply\b/i.test(title) && /\/mui\b/.test(content)) return 'setup'
  if (/\bwowup\b/i.test(content)) return 'packs'
  return null
}
