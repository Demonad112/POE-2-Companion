#!/bin/bash
# Setup script for the POE-2-Companion cloud environment. This file is the source: after changing it, paste the whole
# file into the environment's "Setup script" box (that also rebuilds the cached environment).
#
# How cloud sessions use it (code.claude.com/docs/en/cloud-environments):
# - It runs as root before Claude starts, then the disk is cached for about two days. Cached sessions skip it.
# - The cache is only kept if the script ends within about 5 minutes, so every step shares one time budget.
# - It can NOT see the environment's variables. Anything it needs is set below.
# - Allowed domains must include luarocks.org, or the LuaJIT step fails (only PoB2 data work needs it).
#
# It always exits 0: a failed step is reported with the end of its log, and the session still starts.

BUDGET=270 # seconds for everything, under the ~5 minute caching limit
LOG="${TMPDIR:-/tmp}/poe2-setup"
CHROMIUM="${POE2_CHROMIUM_LINK:-/opt/pw-browsers/chromium}" # same path as PLAYWRIGHT_CHROMIUM_EXECUTABLE
export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 NEXT_TELEMETRY_DISABLED=1
SECONDS=0
mkdir -p "$LOG"

# step <name> <max seconds> <command...>: run it within the time left, log it, print one result line.
step() {
  local name="$1" max="$2" start=$SECONDS left=$((BUDGET - SECONDS)) rc
  shift 2
  [ "$left" -lt "$max" ] && max=$left
  if [ "$max" -lt 5 ]; then echo "WARN: $name skipped, no time left"; return 1; fi
  timeout -k 5 "$max" "$@" >"$LOG/$name.log" 2>&1
  rc=$?
  if [ "$rc" -eq 0 ]; then echo "ok:   $name ($((SECONDS - start))s)"; return 0; fi
  [ "$rc" -eq 124 ] || [ "$rc" -eq 137 ] && echo "WARN: $name timed out after ${max}s" || echo "WARN: $name failed (exit $rc)"
  tail -n 15 "$LOG/$name.log" | sed "s/^/  [$name] /"
  return 1
}

# The docs don't say which folder the script starts in, so look around.
repo=""
for d in . ./*/ "$HOME"/*/ /home/user/*/ /workspace/*/; do
  if [ -f "$d/apps/web/pob-calc.lock.json" ]; then repo="$d"; break; fi
done
if [ -z "$repo" ] || ! cd "$repo"; then
  echo "WARN: POE-2-Companion not found from $PWD, nothing installed"
  exit 0
fi
echo "repo: $PWD, node $(node -v 2>/dev/null || echo missing)"

# npm packages, then the two things that need them: the core build and the pinned browser PoB engine.
web() {
  if ! step npm-ci 200 npm ci --no-audit --no-fund; then
    rm -rf node_modules # a half install would be cached and look finished
    echo "WARN: no node_modules; run npm ci in the session"
    return
  fi
  step core-build 60 npm run build -w @poe2/core
  step pob-engine 45 node apps/web/scripts/fetch-pob-calc.mjs
}
web &

# LuaJIT, lua-utf8 and busted, for PoB2 data work. Without them the Lua tools fall back to Docker.
step luajit 240 bash scripts/pob2/install-luajit.sh &

# Point the Playwright path at the preinstalled Chrome when nothing is there.
if [ ! -e "$CHROMIUM" ]; then
  chrome="$(command -v google-chrome || command -v chromium || true)"
  if [ -n "$chrome" ] && mkdir -p "$(dirname "$CHROMIUM")" && ln -sfn "$chrome" "$CHROMIUM"; then
    echo "ok:   chromium ($CHROMIUM -> $chrome)"
  else
    echo "WARN: no Chrome found for Playwright"
  fi
fi

wait
echo "setup finished in ${SECONDS}s (logs in $LOG)"
exit 0
