/**
 * The SWR route cache must have an upper bound. Nitro keys every query variant on its own and the default memory driver
 * never evicts, so ?utm=1..N on `/` grew the process past the 1 GB container limit.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createStorage } from 'unstorage'
import lruCache from 'unstorage/drivers/lru-cache'

type CacheMount = { driver: string, max: number, maxSize: number }

async function cacheMount(): Promise<CacheMount> {
  Object.assign(globalThis, { defineNuxtConfig: (config: unknown) => config })
  const { default: config } = await import('../../nuxt.config')
  return (config as unknown as { nitro: { storage: { cache: CacheMount } } }).nitro.storage.cache
}

describe('SWR route cache', () => {
  it('is mounted on the LRU driver, bounded well below the container memory', async () => {
    const mount = await cacheMount()
    assert.equal(mount.driver, 'lru-cache')
    assert.ok(mount.maxSize > 0 && mount.maxSize <= 128 * 1024 * 1024)
    assert.ok(mount.max > 0)
  })

  it('evicts old query variants, keeps recent ones and can still be cleared by key prefix', async () => {
    const { driver: _driver, ...limits } = await cacheMount()
    const storage = createStorage()
    storage.mount('cache', lruCache({ ...limits, maxSize: 1024 * 1024 }))
    const html = 'x'.repeat(100_000)
    for (let i = 0; i < 40; i++) await storage.setItem(`cache:nitro:routes:_:${i}.json`, { value: html })
    const keys = await storage.getKeys('cache:nitro:routes')
    assert.ok(keys.length > 0 && keys.length <= 10, `${keys.length} entries kept`)
    assert.ok(await storage.hasItem('cache:nitro:routes:_:39.json'))
    assert.equal(await storage.hasItem('cache:nitro:routes:_:0.json'), false)
    // clearPublicRouteCache() after an admin write: list by prefix, remove each key.
    for (const key of keys) await storage.removeItem(key)
    assert.deepEqual(await storage.getKeys('cache:nitro:routes'), [])
  })
})
