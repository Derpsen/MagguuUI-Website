/** Passkey failures: the client gets a fixed message, the library detail goes only to the server log. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { createError } from 'h3'
import { passkeyDeviceNameSchema } from '../../server/utils/validation'
import { passkeyFailure, passkeyLoginFailure } from '../../server/utils/passkeyError'

describe('passkeyFailure', () => {
  it('keeps the library detail out of the client error and logs it', () => {
    const lines: string[] = []
    const detail = 'Unexpected registration response origin "https://evil.example", expected "https://ui.magguu.xyz"'
    const err = passkeyFailure(400, 'Passkey verification failed', new Error(detail), l => lines.push(l))
    assert.equal(err.statusCode, 400)
    assert.equal(err.message, 'Passkey verification failed')
    assert.ok(!JSON.stringify(err).includes('evil.example'))
    assert.equal(lines.length, 1)
    assert.ok(lines[0]!.includes(detail))
  })

  it('handles non-Error throws', () => {
    const lines: string[] = []
    const err = passkeyFailure(401, 'Passkey authentication failed', 'raw string', l => lines.push(l))
    assert.equal(err.statusCode, 401)
    assert.equal(err.message, 'Passkey authentication failed')
    assert.ok(lines[0]!.includes('raw string'))
  })

  it('webauthn.ts no longer interpolates the caught error into a client message', () => {
    const src = readFileSync(new URL('../../server/utils/webauthn.ts', import.meta.url), 'utf8')
    assert.doesNotMatch(src, /message: `[^`]*\$\{msg\}/)
    assert.equal(src.match(/passkeyFailure\(/g)?.length, 2)
  })
})

describe('passkeyLoginFailure (unauthenticated route)', () => {
  it('does not send configuration, database or type errors to the client', () => {
    for (const err of [
      createError({ statusCode: 500, message: 'WebAuthn RP configuration missing — set NUXT_WEBAUTHN_RP_ID and NUXT_WEBAUTHN_ORIGIN.' }),
      new Error('SQLITE_BUSY: database is locked'),
      new TypeError('SQLite3 can only bind numbers, strings, bigints, buffers, and null'),
    ]) {
      const lines: string[] = []
      const out = passkeyLoginFailure(err, l => lines.push(l))
      assert.equal(out.statusCode, 401)
      assert.equal(out.message, 'Passkey authentication failed')
      assert.ok(lines[0]!.includes(err.message))
    }
  })

  it('keeps our own 401 texts', () => {
    const out = passkeyLoginFailure(createError({ statusCode: 401, message: 'Unknown passkey' }), () => assert.fail('nothing to log'))
    assert.deepEqual([out.statusCode, out.message], [401, 'Unknown passkey'])
  })

  it('the route uses it and never forwards a caught message itself', () => {
    const src = readFileSync(new URL('../../server/api/v1/auth/webauthn/login-verify.post.ts', import.meta.url), 'utf8')
    assert.match(src, /throw passkeyLoginFailure\(e\)/)
    assert.doesNotMatch(src, /e instanceof Error \? e\.message/)
  })
})

describe('passkey device name on registration', () => {
  it('accepts what the admin page sends and rejects other types and long names', () => {
    for (const ok of [undefined, null, '', 'MacBook Pro', 'x'.repeat(100)]) assert.ok(passkeyDeviceNameSchema.safeParse(ok).success)
    for (const bad of [{ a: 1 }, 42, ['x'], 'x'.repeat(101)]) assert.equal(passkeyDeviceNameSchema.safeParse(bad).success, false)
  })

  it('is validated before the one-time challenge is consumed', () => {
    const src = readFileSync(new URL('../../server/api/v1/auth/webauthn/register-verify.post.ts', import.meta.url), 'utf8')
    assert.ok(src.indexOf('validateBody(passkeyDeviceNameSchema') > 0)
    assert.ok(src.indexOf('validateBody(passkeyDeviceNameSchema') < src.indexOf('await verifyPasskeyRegistration('))
  })
})
