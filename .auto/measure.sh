#!/usr/bin/env bash
# Strength track: SPRT of the candidate against .auto/best.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/autoresearch/pipeline.mjs measure strength "$@"
