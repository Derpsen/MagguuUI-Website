/**
 * Passkey verification failures: fixed text for the client, the library detail only in the server log.
 * The simplewebauthn message names expected origins, RP IDs and challenge state, which the client must not see.
 */
import { createError, isError } from 'h3'

export function passkeyFailure(statusCode: 400 | 401, clientMessage: string, err: unknown, log: (line: string) => void = console.warn) {
  const detail = err instanceof Error ? err.message : String(err)
  log(`[passkey] ${clientMessage}: ${detail}`)
  return createError({ statusCode, message: clientMessage })
}

/**
 * Error for a failed passkey sign-in. Our own 401s keep their text. Everything else (missing WebAuthn configuration,
 * a database error, a TypeError from a malformed credential) used to reach the unauthenticated client with its raw
 * message, including environment variable names; it now gets the fixed text and the detail goes to the server log.
 */
export function passkeyLoginFailure(err: unknown, log?: (line: string) => void) {
  if (isError(err) && err.statusCode === 401) return createError({ statusCode: 401, message: err.message })
  return passkeyFailure(401, 'Passkey authentication failed', err, log)
}
