/**
 * A stored setting as a whole number inside [min, max], else the fallback. One rule for the code that acts on a
 * setting and for the copy that states it. `Number('')` is 0, so without the bounds a blank session timeout issued
 * tokens that were already expired (nobody could sign in) and a blank retention deleted every record at once.
 */
export function settingNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const text = typeof raw === 'string' ? raw.trim() : raw
  if (text === '' || text === null || text === undefined) return fallback
  const n = Number(text)
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback
}

/** `data_retention_days`: drives the deletion of page load measurements and sign-in attempts and the privacy text. */
export function retentionDays(raw: unknown): number {
  return settingNumber(raw, 90, 1, 3650)
}
