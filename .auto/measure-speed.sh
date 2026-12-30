#!/usr/bin/env bash
# Speed track: median nps on a fixed bench, plus non-regression SPRT if the search changed.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/autoresearch/pipeline.mjs measure speed "$@"
