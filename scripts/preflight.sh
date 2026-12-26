#!/bin/bash
# CI's non-browser checks (`check` and `build-web` in .github/workflows/ci.yml), independent ones side by side.
# Usage: bash scripts/preflight.sh     Prints one line per check, then the end of each failed log. Exit 1 if any failed.
# Keep the list in step with ci.yml. Not covered: e2e, pob2-data and pob-calc.

cd "$(dirname "$0")/.." || exit 1
LOGS=$(mktemp -d)
export FORCE_COLOR=0 NEXT_TELEMETRY_DISABLED=1

# check <name> <command...>: log the output, print one result line, leave a .failed marker.
check() {
  local name="$1" start=$SECONDS
  shift
  if "$@" >"$LOGS/$name.log" 2>&1; then echo "ok:   $name ($((SECONDS - start))s)"; return 0; fi
  touch "$LOGS/$name.failed"
  echo "FAIL: $name ($((SECONDS - start))s)"
  return 1
}

finish() {
  local f name
  for f in "$LOGS"/*.failed; do
    [ -e "$f" ] || { echo "All checks passed. Logs: $LOGS"; exit 0; }
    name=$(basename "$f" .failed)
    echo; echo "=== $name: end of $LOGS/$name.log"; tail -n 60 "$LOGS/$name.log"
  done
  exit 1
}

# The web app reads @poe2/core from dist/, so nothing else means much if this fails.
check build-core npm run build -w @poe2/core || { echo "Not run: every other check needs the core build."; finish; }

check settings node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json', 'utf8'))"
check audit npm audit --omit=dev --audit-level=high &
check typecheck npm run typecheck --workspaces --if-present &
check lint npm run lint &
check scripts npm run test:scripts &
# The two big suites each use every core, so they take turns.
{ check core-coverage npm run test:coverage -w @poe2/core; check test-web npm run test -w @poe2/web; } &
wait

# Alone and last: the build rewrites core's dist/, which the checks above read.
if NEXT_PUBLIC_NINJA_PROXY_BASE=https://proxy.e2e.invalid check build-web npm run build -w @poe2/web; then
  check js-budget npm run js-budget -w @poe2/web
else
  echo "Not run: js-budget needs the web build."
fi
finish
