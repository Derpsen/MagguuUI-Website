#!/usr/bin/env bash
# Commit the published :latest image was built from (its org.opencontainers.image.revision label).
# Usage: published-revision.sh <owner/repo>. Public package, anonymous pull token. Non-zero exit if unknown.
set -euo pipefail
repo=$1
get() { curl -fsSL --retry 3 --max-time 20 "$@"; }
token=$(get "https://ghcr.io/token?scope=repository:${repo}:pull" | jq -er .token)
auth=(-H "Authorization: Bearer ${token}" -H 'Accept: application/vnd.oci.image.index.v1+json,application/vnd.oci.image.manifest.v1+json')
base="https://ghcr.io/v2/${repo}"
manifest=$(get "${auth[@]}" "${base}/manifests/latest")
platform=$(jq -r '[.manifests[]? | select(.platform.architecture == "amd64") | .digest][0] // empty' <<< "$manifest")
if [ -n "$platform" ]; then manifest=$(get "${auth[@]}" "${base}/manifests/${platform}"); fi
config=$(jq -er .config.digest <<< "$manifest")
revision=$(get "${auth[@]}" "${base}/blobs/${config}" | jq -er '.config.Labels["org.opencontainers.image.revision"]')
[[ $revision =~ ^[0-9a-f]{40}$ ]]
echo "$revision"
