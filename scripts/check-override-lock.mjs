#!/usr/bin/env node
// Exact package.json overrides must match package-lock.json.
// A Renovate override bump without a lock update makes `npm ci` fail with EUSAGE.
// Range overrides (^ ~) are skipped. This script does not change either file.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function exactOverrideMismatches(pkg, lock) {
  const versions = new Map()
  for (const [path, meta] of Object.entries(lock.packages ?? {})) {
    if (!path || !meta?.version) continue
    const name = path.split('node_modules/').pop()
    if (!name || name.includes('/')) continue
    const list = versions.get(name) ?? []
    list.push(meta.version)
    versions.set(name, list)
  }
  const problems = []
  for (const [key, pin] of Object.entries(pkg.overrides ?? {})) {
    if (typeof pin !== 'string' || !/^\d/.test(pin)) continue
    const at = key.startsWith('@') ? -1 : key.indexOf('@')
    if (at > 0) {
      const name = key.slice(0, at)
      const replaced = key.slice(at + 1)
      const have = versions.get(name) ?? []
      if (have.includes(replaced)) problems.push(`${key} is still in the lock as ${replaced}`)
      continue
    }
    const have = [...new Set(versions.get(key) ?? [])]
    if (have.length === 0) continue
    if (have.length !== 1 || have[0] !== pin) {
      problems.push(`${key}@${pin} but lock has ${have.join(', ')}`)
    }
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  const problems = exactOverrideMismatches(pkg, lock)
  if (problems.length) {
    for (const line of problems) console.error(`override-lock: ${line}`)
    process.exit(1)
  }
  console.log('override-lock: exact overrides match package-lock.json')
}
