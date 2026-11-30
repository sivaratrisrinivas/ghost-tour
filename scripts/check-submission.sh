#!/usr/bin/env bash
# Submission guard for Ghost Tour.
#   bash scripts/check-submission.sh          -> run checks, exit 1 on failure
#   bash scripts/check-submission.sh --hook   -> Kiro PreToolUse hook: reads the event JSON on stdin,
#                                                only checks when the command is a `git commit`,
#                                                exits 2 to block the commit on failure.
set -u
cd "$(dirname "$0")/.." || exit 1

mode="manual"
if [ "${1:-}" = "--hook" ]; then
  mode="hook"
  event="$(cat || true)"
  if ! printf '%s' "$event" | grep -Eq 'git[[:space:]]+([^"]*[[:space:]])?commit'; then
    exit 0
  fi
fi

fail=0
report() { echo "submission-check: $1" >&2; fail=1; }

[ -f LICENSE ] || report "LICENSE file is missing (MIT required)."
if [ -f LICENSE ] && ! grep -q "MIT License" LICENSE; then
  report "LICENSE exists but is not the MIT License."
fi

for p in .kiro .kiro/specs/ghost-tour/requirements.md .kiro/steering/product.md .kiro/hooks/submission-guard.json; do
  [ -e "$p" ] || { report "$p is missing."; continue; }
  if git check-ignore -q "$p" 2>/dev/null; then
    report "$p is git-ignored. Never ignore .kiro."
  fi
done

if [ -f .gitignore ] && grep -Eq '^[[:space:]]*/?\.kiro' .gitignore; then
  report ".gitignore contains a .kiro entry. Remove it."
fi

if [ "$fail" -ne 0 ]; then
  [ "$mode" = "hook" ] && exit 2
  exit 1
fi
[ "$mode" = "manual" ] && echo "submission-check: OK (LICENSE present, .kiro tracked and not ignored)"
exit 0
