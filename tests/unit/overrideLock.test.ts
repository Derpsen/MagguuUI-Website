import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { exactOverrideMismatches, overridesBelowNuxt } from '../../scripts/check-override-lock.mjs'

describe('exact override pins match the lockfile', () => {
  it('accepts one resolved version equal to the pin and ignores ranges', () => {
    const problems = exactOverrideMismatches(
      { overrides: { 'js-yaml': '5.5.0', vue: '^3.5.44', 'brace-expansion@2.1.4': '2.1.7' } },
      { packages: {
        'node_modules/js-yaml': { version: '5.5.0' },
        'node_modules/vue': { version: '3.5.44' },
        'node_modules/brace-expansion': { version: '2.1.7' },
        'node_modules/other/node_modules/brace-expansion': { version: '5.0.12' },
      } },
    )
    assert.deepEqual(problems, [])
  })

  it('rejects an override bump that left the old lock version in place', () => {
    const problems = exactOverrideMismatches(
      { overrides: { 'js-yaml': '5.6.0', tar: '8.1.7', ws: '8.23.2' } },
      { packages: {
        'node_modules/js-yaml': { version: '5.5.0' },
        'node_modules/tar': { version: '8.1.3' },
        'node_modules/ws': { version: '8.23.1' },
      } },
    )
    assert.equal(problems.length, 3)
    assert.match(problems.join('\n'), /js-yaml@5\.6\.0 but lock has 5\.5\.0/)
    assert.match(problems.join('\n'), /tar@8\.1\.7 but lock has 8\.1\.3/)
    assert.match(problems.join('\n'), /ws@8\.23\.2 but lock has 8\.23\.1/)
  })

  it('ignores an exact override that nothing currently installs', () => {
    const problems = exactOverrideMismatches(
      { overrides: { svgo: '4.1.0', 'brace-expansion@2.1.4': '2.1.7' } },
      { packages: { 'node_modules/brace-expansion': { version: '5.0.12' } } },
    )
    assert.deepEqual(problems, [])
  })
})

describe('overrides are not below what Nuxt asks for', () => {
  const lock = (vue: string, extra: Record<string, unknown> = {}) => ({ packages: {
    'node_modules/nuxt': { version: '4.7.1', dependencies: { vue: '^3.5.46', '@vue/shared': '^3.5.46', undici: '>=7 || >=8.14.0' } },
    'node_modules/@nuxt/nitro-server': { version: '4.7.1', dependencies: { vue: '^3.5.46' } },
    'node_modules/vue': { version: vue },
    'node_modules/@vue/shared': { version: vue },
    'node_modules/undici': { version: '8.14.1' },
    ...extra,
  } })

  it('rejects a range override that keeps the locked version below the range of nuxt and @nuxt packages', () => {
    const problems = overridesBelowNuxt({ overrides: { vue: '^3.5.44', '@vue/shared': '^3.5.44' } }, lock('3.5.44'))
    assert.deepEqual(problems, [
      'vue is locked at 3.5.44 through an override, but nuxt@4.7.1 asks for ^3.5.46',
      '@vue/shared is locked at 3.5.44 through an override, but nuxt@4.7.1 asks for ^3.5.46',
      'vue is locked at 3.5.44 through an override, but @nuxt/nitro-server@4.7.1 asks for ^3.5.46',
    ])
  })

  it('accepts the floor itself and anything above it, also a major above the range', () => {
    for (const version of ['3.5.46', '3.5.100', '3.10.0', '4.0.0']) {
      assert.deepEqual(overridesBelowNuxt({ overrides: { vue: '^3.5.44', undici: '8.14.1' } }, lock(version)), [], version)
    }
  })

  it('reads the copy nested below the consumer and ignores packages without an override', () => {
    const nested = lock('3.5.44', { 'node_modules/nuxt/node_modules/vue': { version: '3.5.48' } })
    assert.deepEqual(overridesBelowNuxt({ overrides: { vue: '^3.5.44' } }, nested), [
      'vue is locked at 3.5.44 through an override, but @nuxt/nitro-server@4.7.1 asks for ^3.5.46',
    ])
    assert.deepEqual(overridesBelowNuxt({ overrides: { ws: '8.23.2' } }, lock('3.5.44')), [])
  })
})
