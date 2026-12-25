# CI and deploy path

What happens after a push to `main`. The workflows are authoritative.

1. `docker.yml` runs the whole suite once per run (`tests.yml`: checks and 4 Playwright shards). `build (26, false)` reports the result.
2. Beside the tests it builds the image, smokes, signs and attests it, under the `sha-<short>` tag only.
3. The job `publish` moves `:latest` after all tests and the image job succeeded. It never moves it back to an older commit.
4. Unraid (`magguu-autoupdate`, every 5 minutes) pulls the new image. `Post-deploy smoke` waits for the new sha on `/api/health`, then the live link check runs.

No image is built when only docs, tests or tooling differ from the published one (`tools/image-paths.sh`); the tests still run.

Pull requests are tested by `build.yml` with the same `tests.yml`, without publishing. CodeQL runs on pushes and pull requests.

First measurement (2026-12-25, one run): about 5 minutes from push to `:latest`, then the Unraid pull. The serial `admin-content-live.spec.ts` sets the longest shard.

## Small text and design fixes

- Allowed: copy, labels, spacing, colours, static content in `components/`, `pages/`, `utils/pageCopyDefaults.ts`, `assets/`; no auth, passkey, lockout, database or server changes.
- Local gate: lint, typecheck, unit and the Playwright specs of the touched page (full suite when layout or shared components change).
- Push to `main`, watch `docker`. After the smoke, open the page once with a cache-busting query (public pages use `swr: 120`) and check Dark and Light.
- A bad fix is reverted by a new small commit.
