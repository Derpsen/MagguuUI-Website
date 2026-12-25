import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

function workflow(name: string): string {
  return readFileSync(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8')
}

/** Slice the top-level `on:` / `concurrency:` mapping (stops at the next top-level key). */
function topLevelBlock(src: string, key: 'on' | 'concurrency'): string {
  const match = src.match(new RegExp(`^${key}:\\n`, 'm'))
  assert.ok(match && match.index !== undefined, `missing top-level ${key}:`)
  const start = match.index + match[0].length
  const rest = src.slice(start)
  const next = rest.search(/^[a-zA-Z].*:/m)
  return (next === -1 ? rest : rest.slice(0, next)).replace(/^[ \t]*#.*\n/gm, '')
}

function hasPushToNonMain(onBlock: string): boolean {
  // A top-level `push:` (2-space indent under `on:`) whose branches are missing
  // or include anything other than main.
  const push = onBlock.match(/^ {2}push:\n((?: {4}.+\n)*)/m)
  if (!push) return false
  const body = push[1] ?? ''
  if (!/^\s+branches:/m.test(body)) return true
  const branches = body.match(/branches:\s*\[([^\]]+)\]/)
  const list = branches?.[1]
  if (!list) return true
  const names = list.split(',').map(s => s.replace(/['"]/g, '').trim()).filter(Boolean)
  return names.some(name => name !== 'main')
}

describe('expensive CI jobs stay off feature-branch pushes', () => {
  it('Lighthouse, link-check and Quality do not push on feature branches', () => {
    const lighthouseOn = topLevelBlock(workflow('lighthouse.yml'), 'on')
    const linkOn = topLevelBlock(workflow('link-check.yml'), 'on')
    const qualityOn = topLevelBlock(workflow('quality.yml'), 'on')

    assert.equal(/^\s+push:/m.test(lighthouseOn), false, 'lighthouse.yml must not have a push trigger')
    assert.equal(/^\s+push:/m.test(linkOn), false, 'link-check.yml must not have a push trigger')
    assert.match(lighthouseOn, /^\s+pull_request:/m)
    assert.match(linkOn, /^\s+pull_request:/m)
    assert.match(qualityOn, /^\s+pull_request:/m)
    assert.equal(hasPushToNonMain(qualityOn), false, 'quality.yml push must stay on main only')
  })

  it('those advisory workflows cancel superseded runs on the same ref', () => {
    for (const name of ['lighthouse.yml', 'link-check.yml', 'quality.yml']) {
      const block = topLevelBlock(workflow(name), 'concurrency')
      assert.match(block, /cancel-in-progress:\s*true/, name)
      assert.match(block, /github\.ref/, `${name} concurrency must be per-ref`)
    }
  })

  it('does not cancel an in-progress docker publish on main or a version tag', () => {
    const block = topLevelBlock(workflow('docker.yml'), 'concurrency')
    assert.match(block, /cancel-in-progress:\s*false/)
    assert.match(block, /docker-\$\{\{\s*github\.ref\s*\}\}/)
  })
})

const tool = (name: string) => fileURLToPath(new URL(`../../tools/${name}`, import.meta.url))

/** The jobs of a workflow: name -> its block (comments removed). */
function jobs(name: string): Record<string, string> {
  const src = workflow(name).replace(/^[ \t]*#.*\n/gm, '')
  const body = src.slice(src.search(/^jobs:\n/m) + 'jobs:\n'.length)
  return Object.fromEntries(body.split(/^(?= {2}[\w-]+:\n)/m).filter(Boolean).map(block => [block.slice(2, block.indexOf(':')), block]))
}

const publishStep = 'Publish floating tags'

describe('one test run per commit, :latest only after everything', () => {
  it('pull requests are tested by Build, main by docker, both with the same tests.yml and required check', () => {
    assert.equal(/^ {2}push:/m.test(topLevelBlock(workflow('build.yml'), 'on')), false, 'build.yml must not test pushes a second time')
    const dockerOn = topLevelBlock(workflow('docker.yml'), 'on')
    assert.match(dockerOn, /^ {4}branches: \[main\]$/m)
    assert.equal(/paths/.test(dockerOn), false, 'a push filtered out here would reach main untested')
    for (const name of ['build.yml', 'docker.yml']) {
      const all = jobs(name)
      assert.match(all.tests!, /uses: \.\/\.github\/workflows\/tests\.yml/, name)
      assert.match(all.build!, /needs: \[tests\]\n\s+if: \$\{\{ !cancelled\(\) \}\}/, name)
      assert.match(all.build!, /node: 26\n\s+experimental: false/, name)
    }
    assert.match(jobs('build.yml').tests!, /cache: true/)
    assert.match(jobs('docker.yml').tests!, /cache: false/, 'no writable cache on the publishing path')
  })

  it('runs every shard of the suite', () => {
    const e2e = jobs('tests.yml').e2e!
    const shards = e2e.match(/shard: \[([\d, ]+)\]/)![1]!.split(',').map(Number)
    assert.deepEqual(shards, shards.map((_, i) => i + 1))
    assert.match(e2e, /SHARDS: \$\{\{ strategy\.job-total \}\}/)
    assert.match(e2e, /npm test -- --shard="\$\{SHARD\}\/\$\{SHARDS\}"/)
  })

  it('moves floating tags only in publish, which cannot run unless tests and image succeeded', () => {
    const all = jobs('docker.yml')
    assert.match(all.publish!, /needs: \[tests, build-and-push\]/)
    assert.equal(/^ {4}if:/m.test(all.publish!), false, 'a job condition could let publish run after a failed need')
    assert.equal(/continue-on-error/.test(all.publish! + all['build-and-push']!), false)
    assert.match(all['build-and-push']!, /tags: \$\{\{ steps\.meta-sha\.outputs\.tags \}\}/)
    for (const [job, block] of Object.entries(all)) {
      assert.equal(block.includes('imagetools create'), job === 'publish', job)
      assert.equal(block.includes('packages: write'), job === 'build-and-push' || job === 'publish', job)
      assert.equal(block.includes('id-token: write'), job === 'build-and-push', job)
    }
    assert.match(all['build-and-push']!, /cosign sign --yes/)
    assert.match(all.publish!, /tools\/publish-guard\.sh/)
  })

  it('the deploy smoke waits for a new sha only after a publish, and a skipped one cancels nothing', () => {
    assert.ok(jobs('docker.yml').publish!.includes(`- name: ${publishStep}`))
    const smoke = jobs('post-deploy-smoke.yml')
    assert.ok(smoke.published!.includes(`startswith("${publishStep}")`))
    assert.match(smoke.smoke!, /needs\.published\.outputs\.deployed == 'true'/)
    assert.match(smoke.smoke!, /concurrency:\n\s+group: post-deploy-smoke/)
    assert.equal(/^concurrency:/m.test(workflow('post-deploy-smoke.yml')), false)
    assert.ok(jobs('linkcheck.yml').deployed!.includes('.name == "smoke"'))
  })

  it('knows which changes need an image', () => {
    const needsImage = (...files: string[]) => spawnSync('bash', [tool('image-paths.sh')], { input: `${files.join('\n')}\n` }).status === 0
    for (const file of ['server/api/health.get.ts', 'package-lock.json', 'Dockerfile', 'public/sw.js', 'app.vue', '.github/workflows/docker.yml', 'scripts/verify-build.mjs']) {
      assert.equal(needsImage(file), true, file)
    }
    const quiet = ['README.md', 'server/database/news-seed/a.md', 'docs/env-vars.md', '.github/workflows/tests.yml', 'tools/x.sh', 'tests/unit/a.test.ts',
      '.githooks/pre-push', 'unraid/a.xml', 'playwright.config.ts', 'scripts/mutation/a.py', 'scripts/run-limited.sh', 'osv-scanner.toml', 'renovate.json', '.gitignore']
    assert.equal(needsImage(...quiet), false)
    assert.equal(needsImage(...quiet, 'nuxt.config.ts'), true)
    assert.equal(needsImage(''), false)
  })

  it('never moves :latest back from a newer published commit', () => {
    const dir = mkdtempSync(join(tmpdir(), 'publish-guard-'))
    try {
      const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_DIR: undefined, GIT_WORK_TREE: undefined, GIT_INDEX_FILE: undefined } }).trim()
      const commit = (name: string) => {
        writeFileSync(join(dir, name), name)
        git('add', name)
        git('commit', '-qm', name)
        return git('rev-parse', 'HEAD')
      }
      git('init', '-qb', 'main')
      const older = commit('a')
      const newer = commit('b')
      git('checkout', '-qb', 'side', older)
      const diverged = commit('c')
      const guard = (sha: string, published: string) => spawnSync('bash', [tool('publish-guard.sh'), sha, published], { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_DIR: undefined, GIT_WORK_TREE: undefined, GIT_INDEX_FILE: undefined } })
      assert.equal(guard(older, newer).stdout, 'stale\n')
      assert.equal(guard(newer, older).stdout, 'current\n')
      assert.equal(guard(newer, newer).stdout, 'current\n')
      assert.equal(guard(diverged, newer).stdout, 'current\n')
      assert.notEqual(guard(newer, 'f'.repeat(40)).status, 0, 'an unknown published commit fails the job instead of being overwritten')
    }
    finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
