/**
 * The API key admin page is gone, its table is not. `drizzle-kit push` drops tables that are missing from the schema,
 * so both the Drizzle definition and the bootstrap statement have to stay.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { getTableName } from 'drizzle-orm'
import { apiKeys } from '../../server/database/schema'

test('the unused api_keys table stays defined and is never dropped', () => {
  assert.equal(getTableName(apiKeys), 'api_keys')
  const bootstrap = readFileSync(new URL('../../server/database/bootstrap.ts', import.meta.url), 'utf8')
  assert.match(bootstrap, /CREATE TABLE IF NOT EXISTS api_keys \(/)
  assert.doesNotMatch(bootstrap, /(?:DROP TABLE|DELETE FROM)[^;`]*api_keys/i)
})
