#!/usr/bin/env node
// Exact package.json overrides must match package-lock.json.
// A Renovate override bump without a lock update makes `npm ci` fail with EUSAGE.
// Range overrides (^ ~) are skipped there. This script does not change either file.
// Second check, for exact and range overrides: npm accepts any version an override allows, so an override
// left behind by a Nuxt update silently keeps a package below what Nuxt asks for. `npm ls` does not see it.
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

const parts = version => (/(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(version)?.slice(1) ?? []).map(n => Number(n ?? 0))
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]

/** Lowest version a range allows (`^1.2.3 || ^2` is 1.2.3), or null without a lower bound (`*`, `<3`, a tag). */
function lowestAllowed(range) {
  const floors = range.split('||').map(part => /^\s*(?:\^|~|>=?|=|v)?\s*(\d[\d.]*)/.exec(part)?.[1])
  if (floors.some(floor => !floor)) return null
  return floors.sort((a, b) => compare(parts(a), parts(b)))[0]
}

/** The copy Node resolves for `name` from the package at `from`: nested first, then up to the root. */
function resolveInLock(packages, from, name) {
  for (let base = from; ; base = base.slice(0, Math.max(0, base.lastIndexOf('/node_modules/')))) {
    const path = `${base ? `${base}/` : ''}node_modules/${name}`
    if (packages[path]) return packages[path]
    if (!base) return null
  }
}

/** Overridden packages whose locked version is lower than nuxt or an @nuxt/* package asks for. */
export function overridesBelowNuxt(pkg, lock) {
  const packages = lock.packages ?? {}
  const overridden = new Set(Object.keys(pkg.overrides ?? {}).map(key => key.replace(/(?<=.)@.*$/, '')))
  const problems = []
  for (const [path, meta] of Object.entries(packages)) {
    const consumer = path.split('node_modules/').pop()
    if (consumer !== 'nuxt' && !consumer.startsWith('@nuxt/')) continue
    for (const [name, range] of Object.entries(meta.dependencies ?? {})) {
      if (!overridden.has(name)) continue
      const have = resolveInLock(packages, path, name)?.version
      const floor = lowestAllowed(range)
      if (have && floor && compare(parts(have), parts(floor)) < 0) {
        problems.push(`${name} is locked at ${have} through an override, but ${consumer}@${meta.version} asks for ${range}`)
      }
    }
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
  const problems = [...exactOverrideMismatches(pkg, lock), ...overridesBelowNuxt(pkg, lock)]
  if (problems.length) {
    for (const line of problems) console.error(`override-lock: ${line}`)
    process.exit(1)
  }
  console.log('override-lock: overrides match package-lock.json and are not below what Nuxt asks for')
}
