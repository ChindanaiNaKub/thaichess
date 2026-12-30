#!/usr/bin/env bash
# Freeze the current engine and net as the baseline.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec node scripts/autoresearch/baseline.mjs "$@"
