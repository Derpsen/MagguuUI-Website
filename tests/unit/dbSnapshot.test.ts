/** Admin database backup: the download must contain rows that are still only in the write-ahead log. */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import Database from 'better-sqlite3'
import { snapshotDatabase } from '../../server/utils/dbSnapshot'

const rows = (file: string) => {
  const db = new Database(file)
  try {
    assert.deepEqual(db.pragma('integrity_check'), [{ integrity_check: 'ok' }])
    return (db.prepare('SELECT COUNT(*) AS n FROM t').get() as { n: number }).n
  } finally { db.close() }
}

describe('snapshotDatabase', () => {
  it('includes WAL rows while another connection blocks the checkpoint', () => {
    const dir = mkdtempSync(join(tmpdir(), 'mg-snapshot-'))
    const file = join(dir, 'live.db')
    const db = new Database(file)
    const reader = new Database(file)
    try {
      db.pragma('journal_mode = WAL')
      db.exec('CREATE TABLE t (x); INSERT INTO t VALUES (0)')
      db.pragma('wal_checkpoint(TRUNCATE)')
      const open = reader.prepare('SELECT x FROM t').iterate()
      open.next()
      const insert = db.prepare('INSERT INTO t VALUES (?)')
      for (let i = 1; i <= 50; i++) insert.run(i)

      // The old way: the checkpoint is refused without an error and the file copy silently misses the 50 rows.
      assert.equal((db.pragma('wal_checkpoint(TRUNCATE)') as Array<{ busy: number }>)[0]!.busy, 1)
      writeFileSync(join(dir, 'copy.db'), readFileSync(file))
      assert.equal(rows(join(dir, 'copy.db')), 1)

      writeFileSync(join(dir, 'snapshot.db'), snapshotDatabase(db))
      assert.equal(rows(join(dir, 'snapshot.db')), 51)
      open.return?.()
    } finally {
      reader.close()
      db.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('the backup route uses the snapshot, not a file copy', () => {
    const src = readFileSync(new URL('../../server/api/v1/admin/system/db-backup.get.ts', import.meta.url), 'utf8')
    assert.match(src, /snapshotDatabase\(sqlite\)/)
    assert.doesNotMatch(src, /readFile|wal_checkpoint/)
    assert.match(src, /auth\.role !== 'admin'/)
  })
})
