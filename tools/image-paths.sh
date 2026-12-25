#!/usr/bin/env bash
# Changed file names on stdin. Exit 0 if one of them can change the image, else 1.
# Excluded = in .dockerignore (tests, docs, .github, unraid, playwright.config.ts) or unused by `nuxt build`.
# docker.yml itself counts.
set -euo pipefail
while IFS= read -r file; do
  case "$file" in
    .github/workflows/docker.yml) exit 0 ;;
    '' | *.md | docs/* | .github/* | .githooks/* | tools/* | tests/* | unraid/*) ;;
    playwright.config.ts | scripts/mutation/* | scripts/run-limited.sh | osv-scanner.toml | renovate.json | .gitignore) ;;
    *) exit 0 ;;
  esac
done
exit 1
