/**
 * Which game client a changelog line is for. One changelog covers Retail and WoW Forever: a list item that starts with
 * `**Retail**` or `**WoW Forever**` applies only there, an unmarked item applies to both. Shared notes are never split
 * in the database; /changelog?client=retail|forever hides the lines of the other client while rendering.
 */
export type ChangelogClient = 'retail' | 'forever'

export const CHANGELOG_CLIENTS: readonly { value: ChangelogClient, label: string }[] = [
  { value: 'retail', label: 'Retail' },
  { value: 'forever', label: 'WoW Forever' },
]

export function parseChangelogClient(value: unknown): ChangelogClient | null {
  return value === 'retail' || value === 'forever' ? value : null
}

/** `**WoW Forever WowUp:**` in the install notes is a Forever line too. */
const MARKED_ITEM = /^[-*]\s+\*\*(Retail|WoW Forever)(?:\s+WowUp:)?\*\*/

function itemClient(line: string): ChangelogClient | null {
  const match = MARKED_ITEM.exec(line)
  if (!match) return null
  return match[1] === 'Retail' ? 'retail' : 'forever'
}

/** The notes without the list items of the other client. A heading left without content goes too. */
export function notesForClient(content: string, client: ChangelogClient): string {
  const kept: string[] = []
  let dropping = false
  for (const line of content.split('\n')) {
    if (/^\S/.test(line)) {
      const owner = itemClient(line)
      dropping = owner !== null && owner !== client
    }
    if (!dropping || !line.trim()) kept.push(line)
  }
  const out: string[] = []
  kept.forEach((line, i) => {
    if (/^#{2,6}\s/.test(line)) {
      const next = kept.slice(i + 1).find(l => l.trim())
      if (next === undefined || /^#{2,6}\s/.test(next)) return
    }
    out.push(line)
  })
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/**
 * Releases (newest first) for one client, with their notes narrowed down. The notes before the first release that has a
 * WoW Forever line are about Retail only, so the Forever list ends there.
 */
export function releasesForClient<T extends { content: string }>(releases: readonly T[], client: ChangelogClient | null): T[] {
  if (!client) return [...releases]
  let list = [...releases]
  if (client === 'forever') {
    const first = list.findLastIndex(entry => entry.content.split('\n').some(line => itemClient(line) === 'forever'))
    list = list.slice(0, first + 1)
  }
  return list.map(entry => ({ ...entry, content: notesForClient(entry.content, client) }))
}

/** What a release is about, for a collapsed row: the first list item, cut at the end of its first clause. */
export function releaseTeaser(content: string): string {
  const item = content.split('\n').find(line => /^[-*]\s+\S/.test(line))
  if (!item) return ''
  const text = item
    .replace(/^[-*]\s+/, '')
    .replace(/^\*\*(?:Retail|WoW Forever)\*\*\s*[-–—:]?\s*/, '')
    .replace(/\*\*|`/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .trim()
  return text.split(/[.:;](?:\s|$)|\s[–—-]\s/)[0]!.trim()
}

/** `Retail - ` / `WoW Forever - ` at the start of a rendered list item becomes a plain label instead of a second bold phrase. */
export function labelClientItems(html: string): string {
  return html.replace(/<li>(\s*<p>)?<strong>(Retail|WoW Forever)<\/strong>\s*[-–—]\s*/g, '<li>$1<span class="changelog-client">$2:</span> ')
}
