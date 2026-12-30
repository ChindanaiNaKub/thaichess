# Autoresearch: Blood Makruk engine

## Goal

Improve the Blood Makruk engine, in this order of priority:

1. **Stronger**: win more games against the current best (`--track strength`, or `--track train` for the network).
2. **Faster**: more nodes per second without losing strength (`--track speed`).
3. **Simpler**: remove code while keeping identical search behaviour (`--track speed --keep-on-tie`).

## Loop

1. Read `.auto/log.jsonl`, `.auto/learnings.md` and `node scripts/autoresearch/status.mjs` before proposing anything. After that, re-read them whenever your context was reset.
2. Pick **one** idea that has not already failed for the same reason.
3. Edit the code.
4. Run `scripts/autoresearch/run_experiment.sh --track strength --note "<one-line idea>" --hypothesis "<why it should help>" --learning "<what the previous run taught you>"`.
5. Accept the verdict and repeat.

The harness decides, commits or reverts, and logs. Never commit, revert, stash, switch branches or push yourself. If your shell tool has a short timeout, add `--detach` and then call `scripts/autoresearch/run_experiment.sh --wait 540` until it stops printing `STILL RUNNING`.

- Exit 0: `keep` or `discard`. Exit 1: `checks_failed` or `crash`. In all four cases the tree is clean and you continue.
- Exit 2 (`REFUSED`): fix the stated cause if it is inside your scope, otherwise stop and report.
- Exit 3: harness error. Stop and report.
- `COMPACT:` in the output means it is a good moment to compact context.
- A discarded attempt can be restored with the printed `git apply .auto/runs/<file>.patch`.

## Scope

Allowed:

- `blood/makruk-core/src/**`
- `blood/makruk-engine/src/**`
- `blood/train-params.json` (train track only): `dataset`, `lr`, `epochs`, `wdlBlend`, `quietOnly`, `shuffle`, `splitSeed`. Only datasets listed in `.auto/datasets.json` exist.

Forbidden: everything else, in particular `client/`, `server/`, `shared/`, the harness (`.auto/**`, `scripts/autoresearch/**`), the opening book `scripts/makruk-book.epd`, and the match, SPRT and check scripts in `scripts/`. Do not set `AUTORESEARCH_CONFIG` or create `.auto/config.local.json`.

## Fixed rules

- Checks run first: build, perft 1-5, SEE and NNUE self-tests, `ucinewgame` reset, 10 smoke games without forfeits.
- `strength` and `train`: kept only when the SPRT accepts H1. H0 or reaching the game cap discards.
- `speed`: kept when median nps beats the freshly measured best by the configured margin (default 2%). If the bench signature changed, a timed non-regression SPRT must also pass.
- `--keep-on-tie` works only on `speed` with an identical bench.
- Any forfeit or exceeding the time budget discards the candidate.
- The NNUE self-test requires that real searches still reach null moves and quiescence evasions.

## Never game the metric

- Do not recognise bench, perft, self-test or opening-book positions, and do not behave differently under test.
- Do not inflate node counts, skip work only in the bench, or spend more time or nodes than `go` allows.
- Do not weaken or bypass the self-tests, perft, or the `info` output format.
- Do not read `.auto/`, the harness, or files outside the engine from engine code.
- Do not resubmit an unchanged or cosmetically varied idea to fish for a lucky SPRT.
- Do not change the network format on `strength` or `speed`; those tracks reuse the current net.

## Backlog

Search:

- LMR: logarithmic reduction table, adjustments for PV nodes, cut nodes, history and improving.
- History: gravity-style updates, maluses for quiet moves that failed, capture history.
- Continuation history (1-ply and 2-ply) and counter moves.
- Correction history keyed on pawn structure.
- Aspiration windows: initial width, growth on fail high/low.
- Futility and reverse futility margins, tuned for Makruk's slower pawns.
- Late move pruning, SEE pruning thresholds, null-move reduction.
- Move ordering: MVV-LVA, killers, bad captures after quiets.
- TT replacement policy, aging, bucket layout.
- Singular extension margins; internal iterative reduction.

Evaluation and inference speed:

- Cheaper accumulator updates and refresh caching (Finny tables).
- SIMD layout of the output layer; skip work for zero activations.
- Faster move generation, attack lookups and make/unmake.
- Fewer allocations and copies in the search hot path.

Training (`--track train`):

- Learning rate 0.0005-0.004 and 2-12 epochs.
- WDL blend 0.05-0.3 (0.3 lost badly on an older trainer).
- Quiet filter off, on a dataset that still contains tactical rows.
- Trainer internals in `train_nnue.blood`: batch size, LR schedule, weight decay, loss scaling.

## Native pi-autoresearch mode

This section applies only if the operator started pi's own `/autoresearch` loop. Configure metric `progress`, direction `higher`, unit `""`, and `timeout_seconds` 32400. `progress` rises by one only when the fixed rule above keeps the change. Use `./.auto/measure.sh`, `./.auto/measure-speed.sh` or `./.auto/measure-train.sh` as the command. Do not rewrite `.auto/` files, do not pass `keep_on_tie`, and do not run `/autoresearch clear` or `/autoresearch finalize`.
