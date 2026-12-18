import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { exactOverrideMismatches } from '../../scripts/check-override-lock.mjs'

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
