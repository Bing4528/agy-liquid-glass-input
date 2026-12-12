#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js >= 18.18.0 is required. Install Node.js LTS from https://nodejs.org/ and retry." >&2
  exit 1
fi

node scripts/setup.mjs "$@"
