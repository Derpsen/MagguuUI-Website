import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { adminDate, adminDateTime, pageWindow, timeAgo } from '../../utils/adminHelpers'

describe('admin helpers', () => {
  it('formats ISO strings and Unix seconds the same way', () => {
    const iso = '2026-12-22T12:37:00.000Z'
    const unix = Date.parse(iso) / 1000
    assert.equal(adminDateTime(iso), adminDateTime(unix))
    assert.match(adminDateTime(iso), /^2[23] Dec 2026, \d{2}:37$/)
    assert.match(adminDate(unix), /^2[23] Dec 2026$/)
  })

  it('shows a dash for a missing or broken time', () => {
    for (const value of [null, undefined, '', 'not a date']) {
      assert.equal(adminDate(value), '–')
      assert.equal(adminDateTime(value), '–')
      assert.equal(timeAgo(value), '')
    }
  })

  it('offers first, last and the pages around the current one', () => {
    assert.deepEqual(pageWindow(1, 1), [1])
    assert.deepEqual(pageWindow(7, 4), [1, 2, 3, 4, 5, 6, 7])
    assert.deepEqual(pageWindow(9, 1), [1, 2, null, 9])
    assert.deepEqual(pageWindow(9, 5), [1, null, 4, 5, 6, null, 9])
    assert.deepEqual(pageWindow(9, 9), [1, null, 8, 9])
    for (let page = 1; page <= 12; page++) assert.ok(pageWindow(12, page).includes(page))
  })
})
