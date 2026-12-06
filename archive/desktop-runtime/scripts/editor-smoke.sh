#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${DISPLAY:-}" ]; then
  echo "DISPLAY is required (X11/XTEST)" >&2
  exit 2
fi

WORK=$(mktemp -d /tmp/tardis-editor-smoke-XXXXXX)
cp -r examples/editor/workspace/. "$WORK/"

TARDIS_EDITOR_ROOT="$WORK" node bin/tardis.mjs examples/editor/app.tsx --dev \
  >/tmp/tardis-editor-smoke.log 2>&1 &
APP=$!
cleanup() {
  kill "$APP" 2>/dev/null || true
  rm -rf "$WORK"
}
trap cleanup EXIT

sleep 3
python3 scripts/editor-smoke.py
grep -q hello "$WORK/README.md"
echo "editor smoke ok: README contains typed text"
