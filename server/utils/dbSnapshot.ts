/**
 * One consistent copy of the live database, including everything that is still only in the write-ahead log.
 * Copying the .db file is not enough: `wal_checkpoint` reports a busy reader in its result row instead of throwing, so
 * the file can miss all recent writes, and a checkpoint during an async file read can tear the copy.
 */
import type Database from 'better-sqlite3'

export function snapshotDatabase(sqlite: Pick<Database.Database, 'serialize'>): Buffer {
  return sqlite.serialize()
}
