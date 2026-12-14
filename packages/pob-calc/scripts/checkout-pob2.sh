#!/usr/bin/env bash
# PoB2's calc files come from the repo's vendor/pob2 (npm run pob2:sync -- --pinned; pinned in vendor/pob2/PIN.json).
# This script only adds what the engine's own spec run needs on top of them and pob2:sync does not vendor: PoB2's
# spec/ and src/Export/Scripts/ at the pinned commit. Writes build/pob2-full/ (a copy of vendor/pob2 plus those),
# which scripts/pob-specs.sh points the spec runner at (POB2_VENDOR). vendor/pob2 itself is never touched.
#   scripts/checkout-pob2.sh --specs
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PIN_FILE=vendor/pob2/PIN.json
[ -f "$PIN_FILE" ] && [ -d vendor/pob2/src ] || { echo "vendor/pob2 is empty: run npm run pob2:sync -- --pinned at the repo root" >&2; exit 1; }
[ "${1:-}" = "--specs" ] || { echo "vendor/pob2 is ready ($(node -p "require('./$PIN_FILE').commit.slice(0, 9)"))"; exit 0; }
SHA="$(node -p "require('./$PIN_FILE').commit")"
URL="https://github.com/$(node -p "require('./$PIN_FILE').repo").git"
FULL=build/pob2-full
if [ -f "$FULL/.pin" ] && [ "$(cat "$FULL/.pin")" = "$SHA" ]; then echo "$FULL already at $SHA"; exit 0; fi
rm -rf "$FULL" build/pob2-spec-src
mkdir -p "$FULL"
cp -RL vendor/pob2/. "$FULL/"
git init -q build/pob2-spec-src
git -C build/pob2-spec-src remote add origin "$URL"
git -C build/pob2-spec-src sparse-checkout set --no-cone '/spec/' '/src/Export/Scripts/'
for i in 1 2 3 4; do
  git -C build/pob2-spec-src fetch -q --depth 1 --filter=blob:none origin "$SHA" && break
  [ "$i" = 4 ] && { echo "fetch of $SHA failed" >&2; exit 1; }
  echo "fetch failed, retrying in $((i * 5)) s" >&2; sleep $((i * 5))
done
git -C build/pob2-spec-src checkout -q FETCH_HEAD
cp -R build/pob2-spec-src/spec "$FULL/spec"
mkdir -p "$FULL/src/Export"
cp -R build/pob2-spec-src/src/Export/Scripts "$FULL/src/Export/Scripts"
rm -rf build/pob2-spec-src
echo "$SHA" > "$FULL/.pin"
echo "$FULL at ${SHA:0:9}: vendor/pob2 + spec/ + src/Export/Scripts/"
