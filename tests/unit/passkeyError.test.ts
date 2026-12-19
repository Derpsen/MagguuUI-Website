/** Passkey failures: the client gets a fixed message, the library detail goes only to the server log. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { passkeyFailure } from '../../server/utils/passkeyError'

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
