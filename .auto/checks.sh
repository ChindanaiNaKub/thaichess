#!/usr/bin/env bash
# Build, perft, self-tests, UCI check and smoke games. Fails fast.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/autoresearch/pipeline.mjs checks "$@"
