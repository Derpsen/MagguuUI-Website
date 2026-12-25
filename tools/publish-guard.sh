#!/usr/bin/env bash
# Usage: publish-guard.sh <commit of this run> <commit of the published :latest>
# Prints "stale" if the published one already contains this commit and is newer, else "current".
set -euo pipefail
sha=$1 published=$2
if [ "$sha" = "$published" ]; then echo current; exit 0; fi
git cat-file -e "${published}^{commit}" 2>/dev/null || git fetch -q origin "$published"
rc=0
git merge-base --is-ancestor "$sha" "$published" || rc=$?
case $rc in
  0) echo stale ;;
  1) echo current ;;
  *) exit "$rc" ;;
esac
