#!/usr/bin/env bash
# Session-only LuaJIT + lua-utf8 (Lua 5.1 ABI) + busted for running PoB2 headless (tools/pob2/snapshot.lua).
# Idempotent; makes no environment change (nothing is saved to the cloud environment or its setup script).
# If it fails, `npm run pob2:spec` and the other Lua tools fall back to Docker with PoB's tests image
# (vendor/pob2/PIN.json); CI's pob2-data job runs them there.
#
# busted: `luarocks install busted` fetches its dependencies (lua-term, ...) as github.com/<owner>/<repo>/archive/*.tar.gz.
# Cloud sessions' proxy answers those with 403 (only attached repos are reachable), so luarocks fails there. That is
# not a Lua 5.1 ABI problem (busted is pure Lua; luasystem is built for 5.1, which LuaJIT shares). Fallback: Debian's
# lua-busted (same 2.2.0) with LUA_PATH/LUA_CPATH pointed at its 5.1 dirs, behind a /usr/local/bin/busted wrapper.
#
# LuaJIT is built from source at the commit PoB's Dockerfile pins: PoB2 uses compound assignment (`x += 1`), which
# distro LuaJIT packages (2023 builds) cannot parse. luautf8 and busted match the versions in that image.
set -euo pipefail

LUAJIT_COMMIT=2460b3ff93a1c955de3d62cfc825de7d68dc272e # PoB Dockerfile (tests image)
LUAUTF8=0.1.6-1
BUSTED=2.2.0-1

ok() {
  command -v luajit >/dev/null 2>&1 &&
    luajit -e 'local a = 1; a += 1; assert(a == 2); require("lua-utf8")' >/dev/null 2>&1
}

# busted must run on LuaJIT (a distro busted on the system Lua would pass `command -v` but fail on PoB's specs).
busted_ok() {
  command -v busted >/dev/null 2>&1 || return 1
  local d; d="$(mktemp -d)"
  echo 'describe("x", function() it("y", function() assert.is_true(require("lua-utf8") ~= nil) end) end)' >"$d/x_spec.lua"
  busted --lua=luajit "$d" >/dev/null 2>&1; local rc=$?
  rm -rf "$d"; return $rc
}

if ok && busted_ok; then
  echo "luajit + lua-utf8 + busted: already installed"; exit 0
fi

SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
export DEBIAN_FRONTEND=noninteractive
if ! command -v luarocks >/dev/null 2>&1 || ! command -v make >/dev/null 2>&1 || ! command -v git >/dev/null 2>&1; then
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq build-essential git luarocks >/dev/null
fi

if ! ok; then
  src="$(mktemp -d)"
  trap 'rm -rf "$src"' EXIT
  git clone -q --filter=blob:none https://github.com/LuaJIT/LuaJIT "$src/LuaJIT"
  git -C "$src/LuaJIT" checkout -q "$LUAJIT_COMMIT"
  make -C "$src/LuaJIT" -j"$(nproc)" >/dev/null
  $SUDO make -C "$src/LuaJIT" install PREFIX=/usr/local >/dev/null
  $SUDO ln -sf "$(ls /usr/local/bin/luajit-2.1.* | head -1)" /usr/local/bin/luajit
  hash -r
fi

INC=/usr/local/include/luajit-2.1
rock() { $SUDO luarocks --lua-version=5.1 --lua-dir=/usr/local LUA_INCDIR="$INC" install "$@" >/dev/null; }
luajit -e 'require("lua-utf8")' >/dev/null 2>&1 || rock luautf8 "$LUAUTF8"
busted_apt() {
  # The toolchain step above skips apt-get update when its tools are already present.
  $SUDO apt-get update -qq && $SUDO apt-get install -y -qq lua-busted lua-luassert lua-system >/dev/null || return 1
  MULTIARCH=$(gcc -print-multiarch 2>/dev/null || echo x86_64-linux-gnu)
  $SUDO tee /usr/local/bin/busted >/dev/null <<WRAP
#!/bin/sh
# Debian lua-busted on LuaJIT (written by scripts/pob2/install-luajit.sh)
export LUA_PATH="/usr/share/lua/5.1/?.lua;/usr/share/lua/5.1/?/init.lua;;"
export LUA_CPATH="/usr/lib/$MULTIARCH/lua/5.1/?.so;;"
exec luajit /usr/bin/busted "\$@"
WRAP
  $SUDO chmod +x /usr/local/bin/busted
}
busted_ok || rock busted "$BUSTED" || busted_apt ||
  echo "busted: install failed; npm run pob2:spec will use the tests image via Docker"

if ok; then
  echo "luajit + lua-utf8: ok ($(luajit -v | cut -d' ' -f1-2))"
else
  echo "luajit + lua-utf8 not usable; the Lua tools will use the tests image via Docker"; exit 1
fi
