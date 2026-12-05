#!/usr/bin/env bash
# Brings the fork up to upstream's latest release, as one commit on the
# current branch. The commit holds upstream's files as that release has them,
# this fork's own files (the paths in `keep`), and what bean/build.mjs makes of
# the two. bean/upstream names the release the fork holds.
# It commits and does not push. With --force it rebuilds from the latest
# release even when bean/upstream already names it.
set -euo pipefail
cd "$(dirname "$0")/.."

upstream=https://github.com/mattpocock/skills.git
keep=(bean .github/workflows/bean-sync.yml)

if [[ -n "$(git status --porcelain)" ]]; then
  echo "There are uncommitted changes. Commit or stash them first." >&2
  exit 1
fi

tag=$(git ls-remote --tags --refs "$upstream" 'v*' |
  sed 's|.*refs/tags/||' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1)
if [[ -z "$tag" ]]; then
  echo "Found no release tag upstream." >&2
  exit 1
fi

if [[ "${1:-}" != "--force" && "$tag" == "$(cat bean/upstream)" ]]; then
  echo "Already at upstream $tag."
  exit 0
fi

git fetch --quiet --no-tags "$upstream" "refs/tags/$tag"
git read-tree --reset -u FETCH_HEAD
git checkout --quiet HEAD -- "${keep[@]}"
for workflow in .github/workflows/*; do
  [[ "$workflow" == .github/workflows/bean-sync.yml ]] || git rm --quiet -f "$workflow"
done
echo "$tag" > bean/upstream
node bean/build.mjs
git add -A

if git diff --cached --quiet; then
  echo "Upstream $tag changes nothing here."
  exit 0
fi
git commit --quiet -m "Update to upstream $tag"
echo "Updated to upstream $tag. Push to publish it."
