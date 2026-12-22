/**
 * Shared helper functions for admin pages.
 * Auto-imported by Nuxt from utils/.
 */

/** The admin API sends ISO strings or Unix seconds. */
type AdminTime = string | number | Date | null | undefined

/** One figure of `<AdminStats>`. */
export interface AdminStat {
  label: string
  value: string | number
  /** Tooltip. */
  hint?: string
  /** Percent change; 0 and null show nothing. */
  trend?: number | null
  /** The figure needs attention. */
  alert?: boolean
}

function toDate(value: AdminTime): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : typeof value === 'number' ? new Date(value * 1000) : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** 22 Dec 2026 */
export function adminDate(value: AdminTime): string {
  return toDate(value)?.toLocaleDateString('en-GB', { dateStyle: 'medium' }) ?? '–'
}

/** 22 Dec 2026, 13:37 */
export function adminDateTime(value: AdminTime): string {
  return toDate(value)?.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) ?? '–'
}

/** Page numbers to offer around `current`; null is a gap. */
export function pageWindow(total: number, current: number): Array<number | null> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const from = Math.max(2, current - 1)
  const to = Math.min(total - 1, current + 1)
  const middle = Array.from({ length: to - from + 1 }, (_, i) => from + i)
  return [1, ...(from > 2 ? [null] : []), ...middle, ...(to < total - 1 ? [null] : []), total]
}

export function timeAgo(value: AdminTime): string {
  const date = toDate(value)
  if (!date) return ''
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en', { day: '2-digit', month: 'short' })
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  content: 'Content',
  changelog: 'Changelog',
  faq: 'FAQ',
  news: 'News',
  profile: 'Addon profile',
  wowup: 'WowUp string',
  layout: 'Character layout',
  community_preset: 'Community preset',
  addon: 'Addon',
  setting: 'Setting',
  status_notice: 'Status notice',
  user: 'User',
  field: 'Field',
  visitor_export: 'Visitor export',
}

/** What the activity and audit logs call a kind of entry. */
export function entityTypeLabel(type: string): string {
  return ENTITY_TYPE_LABELS[type] ?? type
}

/** Filter options for these types, "All types" first. */
export function entityTypeOptions(types: string[]): Array<{ label: string, value: string }> {
  return [{ label: 'All types', value: 'all' }, ...types.map(value => ({ label: entityTypeLabel(value), value }))]
}
