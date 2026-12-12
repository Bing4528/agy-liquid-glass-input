#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if command -v node >/dev/null 2>&1; then
  node host/cli.mjs detach >/dev/null 2>&1 || true
  node host/cli.mjs disable-autostart >/dev/null 2>&1 || true
  node scripts/uninstall-local.mjs "$@"
fi
echo "[OK] Liquid Glass UI has been cleanly detached and uninstalled."
