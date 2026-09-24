#!/usr/bin/env bash
# Blocklist grep (CLAUDE.md rule 7). See docs/context/code-standards.md § Blocklist Grep.
# Exit 0: pass. Exit 1: blocked lines found (printed). Exit 2: nothing to check against BASE.
set -euo pipefail

BASE="${BASE:-origin/master}"
BLOCKED='--color-|var\(--color-'

git fetch -q origin
if ! git rev-parse -q --verify "$BASE" >/dev/null; then
  echo "blocklist: base '$BASE' does not exist" >&2
  exit 2
fi

# No commits between BASE and HEAD means the base is wrong (for example, HEAD is already merged).
# An empty diff would pass whatever the code contains, so fail closed.
if [ "$(git rev-list --count "$BASE..HEAD")" -eq 0 ]; then
  echo "blocklist: HEAD has no commits beyond $BASE. Set BASE, for example BASE=<merge-commit>~1." >&2
  exit 2
fi

if git diff "$BASE...HEAD" -- src | grep '^+' | grep -E -- "$BLOCKED"; then
  exit 1
fi
echo "blocklist: pass ($(git rev-list --count "$BASE..HEAD") commits checked against $BASE)"
