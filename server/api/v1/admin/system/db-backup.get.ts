/**
 * GET /api/v1/admin/system/db-backup
 *
 * Download a backup of the SQLite database.
 * The snapshot comes from SQLite itself, so it always includes the write-ahead log.
 */

import { sqlite } from '~/server/database'
import { snapshotDatabase } from '~/server/utils/dbSnapshot'

export default defineEventHandler((event) => {
  // Auth already enforced by server/middleware/admin-api.ts for /api/v1/admin/*.
  // The middleware allows GET requests for the viewer role — db-backup leaks
  // the entire DB (password hashes, session tokens, passkey public keys) so
  // explicitly require admin here.
  const auth = requireAdminAccess(event)
  if (auth.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'Admin role required' })
  }

  const ip = getClientIp(event)
  const { allowed, retryAfter } = checkRateLimit(`admin-db-backup:${ip}`, 6, 60 * 60 * 1000, 60 * 60 * 1000)
  if (!allowed) {
    setResponseHeader(event, 'Retry-After', retryAfter)
    throw createError({
      statusCode: 429,
      message: `Too many backup downloads. Please wait ${Math.ceil(retryAfter / 60)} minutes.`,
    })
  }

  let dbBuffer: Buffer
  try {
    dbBuffer = snapshotDatabase(sqlite)
  } catch (err) {
    console.error('[Backup] Database snapshot failed:', err)
    throw createError({ statusCode: 500, message: 'Could not read database file' })
  }

  // Generate filename with timestamp
  const now = new Date()
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const filename = `magguuui-backup-${timestamp}.db`

  // Set response headers for file download
  setResponseHeader(event, 'Content-Type', 'application/x-sqlite3')
  setResponseHeader(event, 'Content-Disposition', `attachment; filename="${filename}"`)
  setResponseHeader(event, 'Content-Length', dbBuffer.length)

  return dbBuffer
})
