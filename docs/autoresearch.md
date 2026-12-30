# Makruk autoresearch

A harness that lets a coding agent improve the Blood Makruk engine unattended. The agent edits code and calls one command. That command builds, checks, measures, applies a fixed keep/discard rule, commits or reverts, and logs the result.

It follows the pi-autoresearch 2.x conventions (`.auto/prompt.md`, `.auto/measure.sh`, `.auto/checks.sh`, `.auto/log.jsonl`, `METRIC` and `TIMING` lines, and the verdicts `keep`, `discard`, `checks_failed`, `crash`).

## Setup on an Apple M4

```sh
xcode-select --install
curl -fsSL https://blood-lang.org/install.sh | sh
export PATH="$HOME/.blood/bin:$PATH"
nvm install 22 && nvm use 22        # any Node 22 works; no npm install needed
```

Blood needs macOS 15 or later. `blood/workspace.blood` pins the compiler version. Set `BLOOD=/path/to/blood` to use a specific compiler.

The trained network is not in git. Copy `makruk.nnue` onto the machine, then:

```sh
git switch -c autoresearch/night-1
scripts/autoresearch/baseline.sh --net ~/makruk/makruk.nnue
```

`baseline.sh` builds the engine, runs every check, measures nps, freezes the binary and net in `.auto/best/`, keeps a copy in `.auto/original/`, and commits a baseline record to `.auto/log.jsonl`.

Fairy-Stockfish is only needed to generate training data. Build it from <https://github.com/fairy-stockfish/Fairy-Stockfish> (`cd src && make -j build ARCH=apple-silicon`) and set `export FSF_BINARY=/path/to/fairy-stockfish`.

Keep the Mac awake and on power during a run: `caffeinate -dims <agent command>`.

## Driving the loop with any agent

This is the recommended mode for Claude Code, Codex, Capy and pi. Start the agent in the repository root with permission to edit files and run shell commands, and give it this prompt:

```text
You are running an autonomous research loop on the Blood Makruk engine.
Read .auto/prompt.md, .auto/learnings.md and .auto/log.jsonl, and follow .auto/prompt.md exactly.

Repeat until I stop you or 30 experiments have run:
1. Choose one idea from the backlog or from what earlier results suggest.
2. Edit only files inside the allowed scope.
3. Run: scripts/autoresearch/run_experiment.sh --track strength --note "<short idea>" --hypothesis "<why>" --detach
   (Use --track speed for pure speedups. Add --learning "<takeaway>" about the previous run.)
4. Run scripts/autoresearch/run_experiment.sh --wait 540 repeatedly while it prints STILL RUNNING.
5. Read the RESULT line. The harness has already committed or reverted your edit.

Do not ask for confirmation between experiments. Do not run git commit, git reset, git checkout or git push.
Stop and report if the harness prints REFUSED for something outside your scope, or HARNESS ERROR.
```

Examples: `claude`, `codex`, or a Capy task on a machine that has the toolchain and the net. Without `--detach` the command blocks until the experiment ends, which can exceed an agent's shell timeout.

| Exit code | Meaning |
| --- | --- |
| 0 | `keep` or `discard` |
| 1 | `checks_failed` or `crash` (reverted and logged) |
| 2 | Refused before or instead of deciding; the tree is untouched |
| 3 | Unexpected harness error |
| 75 | `--wait` timed out and the run continues |
| 130 | Interrupted; edits are kept and nothing is logged |

## Using pi-autoresearch

```sh
pi install npm:pi-autoresearch
```

**Recommended:** start `pi` and paste the prompt above. `run_experiment.sh` then owns commits, promotion and logging.

**Native loop:** run `/autoresearch improve the Makruk engine by following .auto/prompt.md; use metric progress, direction higher, timeout_seconds 32400`. Because `.auto/prompt.md` exists, pi resumes this setup. When `.auto/measure.sh` is called directly by pi:

- It runs the checks before measuring and applies the same fixed rule.
- It prints `METRIC progress=<n>`, the number of kept changes. The value rises only on a keep, so pi's "strictly better" rule agrees with the SPRT rule. Do not use `elo` as pi's metric, because each Elo value is relative to a moving opponent.
- After pi commits a kept change, the next measurement promotes that candidate to `.auto/best/`.

Limits of native mode: pi 2.2+ may write to `.auto/config.json` and `.auto/log.jsonl` and leave them uncommitted, `--keep-on-tie` is unavailable, pi stops after a streak of discards, and its default 600 s timeout is far too short. `/autoresearch clear` deletes the log. Commit or restore those two files before returning to `run_experiment.sh`. pi renamed its tools during 2.x (`run_experiment`, then `experiment_run`, then `experiment`).

## Decision rules

| Track | Kept when |
| --- | --- |
| `strength` | SPRT accepts H1 (LLR at or above the upper bound, 2.94 by default) |
| `train` | Same SPRT rule, with a net trained from `blood/train-params.json` |
| `speed` | Median nps is at least 2% above the best engine, and the bench is identical or non-regression is shown |
| `speed --keep-on-tie` | Also kept when the bench is identical and nps is no more than 1% lower |

- An inconclusive SPRT at the game cap is a discard on `strength` and `train`.
- Any candidate forfeit, or average thinking time more than 25% + 3 ms over budget, is a discard. A baseline forfeit is a `crash`.
- The bench searches 12 fixed book positions at depth 10 over UCI. The harness times it externally and interleaves best and candidate runs. "Identical" covers depth, score, nodes and PV of every position.
- Non-regression uses a timed SPRT with bounds [-3, 0]. It passes on H1, or at the cap with LLR >= 0. Set `minLlrAtCap` to `null` to require H1.

On a keep the code is committed as `autoresearch(<track>): <note>` and the binary and net replace `.auto/best/`. Otherwise only the experiment's files are restored and the attempt is saved under `.auto/runs/`. Every verdict appends to `.auto/log.jsonl` and `.auto/learnings.md` in a follow-up commit.

## Configuration

Defaults live under `makruk` in `.auto/config.json`. The top-level keys are read by pi. For machine-local overrides create the ignored `.auto/config.local.json`, or point `AUTORESEARCH_CONFIG` at a file. Both are merged over the defaults.

- `match.concurrency`: `"auto"` is performance cores minus one on macOS (3 on a base M4).
- `match.movetimeMs` or `match.nodes`: set `nodes` for fixed-node games. Fixed nodes ignore speed differences.
- `sprt`: `elo0`, `elo1`, `alpha`, `beta`, `maxGames`. `train.sprt` overrides these for training.
- `speed`, `checks`, `timeoutsSeconds`, `compaction`.

## Time per experiment

Games average roughly 230 plies, so one game at 60 ms takes about 14 s.

| Work | Base M4 (3 concurrent games) |
| --- | --- |
| Checks | about 10 s |
| Speed, identical bench | about 30 s |
| 400-game SPRT | about 30 min |
| 1000-game SPRT | about 80 min |
| 4000-game cap | about 5 h |

The [0, 5] bounds with a 4000-game cap suit long runs or an M4 Pro/Max. Most small changes will hit the cap. For more experiments per night, use a cheaper profile in `.auto/config.local.json`:

```json
{ "makruk": { "match": { "movetimeMs": 30 }, "sprt": { "elo0": 0, "elo1": 10, "maxGames": 1000 },
  "speed": { "nonRegression": { "elo0": -10, "elo1": 0, "maxGames": 1000, "movetimeMs": 30 } } } }
```

That caps an experiment near 40 minutes. Confirm the final result afterwards with a longer match against `.auto/original/`.

## Training track and datasets

Data generation is a separate, occasional step:

```sh
mkdir -p data
B=.auto/best
# 1. Self-play positions from the current best.
$B/makruk --selfplay 1600 0 data/selfplay.txt 8 10 0 12345 $B/makruk.nnue
# 2. Relabel with Fairy-Stockfish search.
FSF_BINARY=/path/to/fairy-stockfish node scripts/makruk-fsf-label.mjs data/selfplay.txt data/fsf.txt --depth 10 --workers 8
# 3. Register an immutable version (commits its sha256 to .auto/datasets.json).
scripts/autoresearch/baseline.sh --add-dataset v1 --from data/fsf.txt --about "1600 games d10, FSF d10"
```

Each `--track train` experiment verifies the checksum, trains a net from scratch with `blood/train-params.json`, runs the checks on that net, and plays the SPRT. To compare datasets, register `v2` and change `dataset`. Kept nets are archived in `.auto/nets/<sha256>.nnue`; git records only the parameters. Self-play and the labeller already drop tactical positions, so `quietOnly: false` matters only for datasets built another way.

A newly trained net must beat the shipped net, which was trained on 2.4M positions. Use a dataset of comparable size.

## Pause and resume

- Pause after the current experiment: `touch .auto/PAUSE`. Remove the file to resume.
- Abort now: Ctrl-C, or `scripts/autoresearch/run_experiment.sh --stop` for a detached run. Edits stay in the tree. Run the same command again to restart that experiment.
- Resume on a later day from the same checkout and branch with the same prompt. State is in `.auto/`.
- In native pi mode use `/autoresearch pause` and `/autoresearch resume`.
- After changing engine code by hand, run `baseline.sh --force`. Add `--reset-original` to restart cumulative tracking.

## Reading status

`node scripts/autoresearch/status.mjs [--last N]` prints:

- Counts per verdict and total time.
- **Cumulative Elo**: the sum of the Elo estimates of kept changes since the original baseline. Early-stopped SPRTs overestimate, so treat it as optimistic.
- Per-track totals and the most recent experiments.
- nps of the kept engine over time. Compare rows with equal bench nodes; a search change alters the workload.
- The stages that consumed the most time.

For a direct measurement against the original:

```sh
node scripts/makruk-match.mjs --a ".auto/best/makruk --net .auto/best/makruk.nnue" \
  --b ".auto/original/makruk --net .auto/original/makruk.nnue" --games 1000 --movetime 60 --concurrency 3
```

## Safety

- Use a dedicated branch or worktree. The harness refuses `main`, the default branch, the branches in `protectedBranches`, and a detached HEAD. It never pushes.
- It refuses to start if any file outside the allowed scope is dirty, and it restores only the files the experiment changed. It never runs `git reset --hard`.
- If HEAD or the tree changes during a run, it stops and leaves everything in place.
- One run at a time per checkout (`.auto/run.lock`).
- Scope checks guard against accidents. They are not a sandbox: the agent and the compiled engine run with your permissions. Review kept diffs before merging, especially changes to `main.blood`, `uci.blood` and self-test code.
- Set a spending limit with your model provider.

## Limitations

- Gains at 60 ms may not transfer to longer time controls.
- The fixed book has 200 openings, so matches beyond 400 games replay them. With fixed nodes those replays are identical games.
- Many SPRTs at 5% false-positive rate will occasionally keep a neutral change.
- `.auto/best/` and kept nets exist only on the local disk.

Harness unit tests: `node --test scripts/autoresearch/harness.test.mjs`.
