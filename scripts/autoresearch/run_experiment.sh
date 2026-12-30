#!/usr/bin/env bash
# Run one experiment and apply the fixed keep/discard rule.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec node scripts/autoresearch/run_experiment.mjs "$@"
