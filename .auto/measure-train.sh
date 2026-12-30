#!/usr/bin/env bash
# Train track: fit a net from blood/train-params.json, then SPRT against .auto/best.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/autoresearch/pipeline.mjs measure train "$@"
