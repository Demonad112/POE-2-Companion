#!/usr/bin/env bash
# Build, then take screenshots and run the checks side by side. Exits non-zero if a check fails.
cd "$(dirname "$0")/.." || exit 1
mkdir -p work page/img
[ -z "$CHROMIUM" ] && [ -e /opt/pw-browsers/chromium ] && export CHROMIUM=/opt/pw-browsers/chromium
python3 src/build.py || exit 1
timeout 60 node src/shots.js > work/shots.log 2>&1 & a=$!
timeout 60 node src/check.js > work/check.log 2>&1 & b=$!
wait $a; ra=$?; wait $b; rb=$?
[ $ra = 0 ] && python3 src/sheet.py || cat work/shots.log
grep -v '^pass' work/check.log
[ $ra = 0 ] && [ $rb = 0 ] && grep -q '^all passed' work/check.log
