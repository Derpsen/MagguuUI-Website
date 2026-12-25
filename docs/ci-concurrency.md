# CI concurrency and expensive jobs

Keep the Actions queue small, and never abort a GHCR publish.

## Docker publish

`docker.yml` uses `concurrency.group: docker-${{ github.ref }}` with `cancel-in-progress: false`: a newer push waits for
the running one. A run that is still waiting is replaced by a newer push, so `changes` compares with the published
`:latest`, not with the previous push.

## Expensive advisory jobs on feature branches

These run on feature branches only as `pull_request`, never on a branch push:

| Workflow | Feature branches | `main` |
|---|---|---|
| `lighthouse.yml` | PR to `main` (path-filtered) | weekly schedule + dispatch |
| `link-check.yml` | PR (path-filtered) | dispatch |
| `quality.yml` | PR | push to `main` + dispatch |

They keep `cancel-in-progress: true` on a per-ref group. That must not be copied onto `docker.yml`.

Guarded by `tests/unit/ciWorkflows.test.ts`.
