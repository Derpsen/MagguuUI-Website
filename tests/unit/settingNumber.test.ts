/** Numeric settings: a blank or junk value must never turn into 0 (instant session expiry, delete-everything retention). */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fillCopyTokens } from '../../utils/pageCopyDefaults'
import { retentionDays, settingNumber } from '../../utils/settingNumber'

describe('settingNumber', () => {
  it('keeps valid whole numbers inside the bounds', () => {
    for (const [raw, want] of [['12', 12], [' 48 ', 48], ['168', 168], [24, 24]] as const) assert.equal(settingNumber(raw, 24, 1, 8760), want)
  })

  it('falls back for blank, zero, negative, fractional, huge and junk values', () => {
    for (const raw of ['', '   ', null, undefined, '0', '-5', '0.5', '1e9', 'NaN', 'Infinity', 'abc', {}]) {
      assert.equal(settingNumber(raw, 24, 1, 8760), 24, JSON.stringify(raw))
    }
  })

  it('the privacy text and the deletion use the same retention rule', () => {
    for (const raw of ['30', '', '0', 'junk', '9999']) {
      assert.equal(fillCopyTokens('{{retention_days}}', { retention_days: raw }), String(retentionDays(raw)))
    }
    assert.equal(retentionDays(''), 90)
  })

  it('every numeric server setting goes through the bounded helper', () => {
    const src = readFileSync(new URL('../../server/utils/settings.ts', import.meta.url), 'utf8')
    for (const key of ['session_timeout_hours', 'max_login_attempts', 'lockout_duration_minutes']) {
      assert.match(src, new RegExp(`settingNumber\\(getSetting\\('${key}'\\), \\d+, 1, \\d+\\)`))
    }
    assert.match(src, /retentionDays\(getSetting\('data_retention_days'\)\)/)
  })
})
