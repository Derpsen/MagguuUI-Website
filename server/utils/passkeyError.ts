/**
 * Passkey verification failures: fixed text for the client, the library detail only in the server log.
 * The simplewebauthn message names expected origins, RP IDs and challenge state, which the client must not see.
 */
import { createError } from 'h3'

export function passkeyFailure(statusCode: 400 | 401, clientMessage: string, err: unknown, log: (line: string) => void = console.warn) {
  const detail = err instanceof Error ? err.message : String(err)
  log(`[passkey] ${clientMessage}: ${detail}`)
  return createError({ statusCode, message: clientMessage })
}
