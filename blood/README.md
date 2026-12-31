# Makruk engine in Blood

A native [Makruk](https://en.wikipedia.org/wiki/Makruk) (Thai chess) engine written in
[Blood](https://blood-lang.org), built for thaichess.dev. Everything — move generation,
evaluation, search, self-play data generation, the neural trainer and the tuner — is pure
Blood with no foreign code.

## Layout

```
blood/
  workspace.blood          Blood workspace (toolchain 0.0.26)
  makruk-core/             library: board, movegen, evaluation, search, training
    src/core.blood         piece/square encoding, Zobrist, attack tables (rank/file lookups)
    src/board.blood        FEN, make/unmake, attack detection, incremental piece-square score
    src/movegen.blood      pseudo-legal + legal move generation, perft, divide
    src/eval.blood         piece-square evaluation, static exchange evaluation (SEE)
    src/nnue.blood         king-bucket neural evaluation, incremental accumulators, SIMD inference
    src/train.blood        multi-threaded self-play data generation, piece-square tuner
    src/train_nnue.blood   network trainer (Adam, quantisation, serialisation)
    src/tt.blood           transposition table
    src/search.blood       iterative deepening PVS, quiescence, aspiration windows, SEE pruning, singular extensions
    src/weights.blood      tuned piece-square table (used when no network is loaded)
  makruk-engine/           UCI binary `makruk`
    net/makruk.nnue        trained network (not tracked in git — see the training pipeline)
```

## Rules implemented

Matching `shared/engine.ts` in this repository:

- Khun (king) one step any direction, Met one step diagonally, Khon one step diagonally or
  straight forward, Ma knight jumps, Rua sliding rook, Bia one step forward and captures
  diagonally forward.
- Pawns start on the 3rd rank and promote to Met on the 6th rank (no double push, no en passant,
  no castling).
- Stalemate is a draw. Bare-king endings draw, and the search scales down endings without
  pawns when no rook is left (Makruk counting rule).

## Evaluation

The engine evaluates with a small NNUE-style network, `makruk-engine/net/makruk.nnue`:

- **Features** — HalfKA-style: 8 king buckets × 12 relative piece slots × 64 squares
  (6,144 features per perspective), horizontally mirrored around the king.
- **Hidden layer** — 64 clipped-ReLU neurons per perspective, `i16` accumulators kept
  incrementally on a lazily materialised ply stack (only the piece delta of the last move is
  applied) and updated with `std.simd.i16x8` vectors.
- **Output** — 8 piece-count buckets of `2 × 64` weights, dot product in `i32` with
  `std.simd.i16x8.madd`, scaled to centipawns (`SCALE = 400`, `QA = 255`, `QB = 64`).
- **Inference** — 8.9M nodes/s on Apple M4, against 13.3M nodes/s for the piece-square
  fallback (same search).

When no network is available the engine falls back to the tuned piece-square table in
`makruk-core/src/weights.blood` (768 weights fitted by the same self-play data).

## Build

```sh
blood build makruk.main -o ./makruk --opt=3 --lto=full
```

Requires Blood 0.0.26 (pinned in `workspace.blood`).

## CLI

| Command | What it does |
| --- | --- |
| `./makruk` | UCI loop; loads `$MAKRUK_NET`, `blood/makruk-engine/net/makruk.nnue` or `makruk.nnue` if present |
| `./makruk --net <file>` | UCI loop with an explicit network |
| `./makruk --perft startpos 5` | perft from a FEN or the start position |
| `./makruk --divide <fen> <depth>` | perft divide |
| `./makruk --bench 10 [net]` | fixed-depth benchmark, prints nodes/s |
| `./makruk --root <fen> <depth>` | score every legal root move |
| `./makruk --selftest <fen> <depth>` | verifies make/unmake restores the board exactly |
| `./makruk --selftest-see <seed> <positions>` | checks `see` against fixed cases (king recaptures, promotions, x-rays) and a recursive minimax reference on random positions |
| `./makruk --selftest-nnue <net> <seed> <plies>` | checks the incremental NNUE accumulators against a full refresh on every ply of a random walk and at every node of real searches |
| `./makruk --selfplay <games> <movetime_ms> <out> [threads] [depth] [blunder%] [seed] [net]` | self-play data: `fen\|score\|wdl\|game_id\|best_move` per line (quiet positions only, `blunder%` defaults to 0) |
| `./makruk --train-nnue <data> <epochs> <lr> <out.nnue> [wdl_blend] [quiet_only] [shuffle] [split_seed]` | fit the network to a self-play corpus (WDL-blended target, per-epoch shuffle) |
| `./makruk --tune <data> <epochs> <lr> <out.txt>` | fit the piece-square table |
| `./makruk --dump-pst <path>` | write the shipped piece-square table |
| `./makruk --eval-nnue <fen> [net]` | print the piece-square and network evaluations of a FEN |

`node scripts/makruk-engine.mjs` wraps the same commands, and
`node scripts/makruk-embed-weights.mjs data/pst.txt` turns a fitted piece-square table into
`makruk-core/src/weights.blood`.

## Correctness

`perft` matches Fairy-Stockfish's `makruk` variant at every depth (re-checked after the
evaluation and search rewrites):

| depth | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| nodes | 23 | 529 | 12,012 | 273,026 | 6,223,994 |

Two runtime self-tests guard the evaluation code (both exit non-zero on any mismatch):

```sh
# SEE vs. fixed cases and a recursive minimax reference over random positions
./makruk --selftest-see 12345 1000

# ucinewgame clears search state (run from the repository root)
node scripts/makruk-uci-check.mjs ./makruk

# incremental NNUE accumulators vs. a full refresh, incl. real searches with
# quiescence check evasions and null-move pruning
./makruk --selftest-nnue net/makruk.nnue 777 400
```

Round 3 fixed three SEE defects (the moved piece could recapture itself, the exchange chain
used the attacker's value instead of the captured piece's, and king recaptures were dropped),
two NNUE accumulator defects (ply slots past the stack size were updated from the wrong
parent, and a null-move precomputation could leak into the next sibling), and the root PVS
loop now raises its lower bound as it goes. At fixed depth 10 (`--bench 10`) the four bench
positions went from 5.42M to 0.90M nodes for the same answer, and time-to-depth improved
accordingly.

## Speed on Apple M4

| Measurement | Result |
| --- | --- |
| perft(5) from start position | ~60M nodes/s |
| search (bench 8), piece-square eval | ~13.3M nodes/s |
| search (bench 8), network eval | ~8.9M nodes/s |
| harness speed bench (12 book positions, depth 10), network eval | 6.79M nodes/s before the autoresearch speed keeps, 8.87M after (+30.7%) |

## Strength, measured

Matches are run with `node scripts/makruk-match.mjs`, which referees legality, checkmate,
stalemate, threefold repetition, bare kings and the Makruk counting draws from
`shared/makrukRules.ts`. Board honour (64 moves) starts automatically for the weaker side,
and a 400-ply cap ends any game the counting rules do not cover. Each opening is played
twice with colours reversed. `--book` selects the opening book and defaults to `fixed`
(`scripts/makruk-book.epd`, 200 positions); `--concurrency N` plays pairs in parallel.

`--sprt --elo0 0 --elo1 5` stops a match once a trinomial GSPRT over the W/D/L counts
crosses ±2.94 (`--alpha 0.05 --beta 0.05`). Illegal moves, missing moves, crashes and
timeouts count as losses.

The results below predate the fixed book and the current referee, which then used only a
400-ply cap and an invalid SPRT model. Compare rows only within one table. A 26-game match
has roughly ±100 Elo of noise.

### Old book

| Stage | Opponent | Time control | Result |
| --- | --- | --- | --- |
| shipped engine + depth-10 network | Fairy-Stockfish full strength | 100 ms/move | 6 wins, 5 draws, 15 losses (26 games, −125 Elo) |
| engine + fsf6m network (autoresearch round) | Fairy-Stockfish full strength | 100 ms/move | 3 wins, 8 draws, 15 losses (26 games, −173 Elo) |

### Mid-game book (16 positions)

| Stage | Opponent | Time control | Result |
| --- | --- | --- | --- |
| shipped engine + depth-10 network | Fairy-Stockfish full strength | 100 ms/move | 1 win, 4 draws, 21 losses (26 games, −354 Elo) |
| **fixed engine** (SEE/NNUE/root-alpha fixes) + depth-10 network | Fairy-Stockfish full strength | 100 ms/move | **2 wins, 5 draws, 19 losses (26 games, −272 Elo)** |
| engine + fsf6m network (autoresearch round) | Fairy-Stockfish full strength | 100 ms/move | 0 wins, 8 draws, 18 losses (26 games, −296 Elo) |

### Book not recorded

| Stage | Opponent | Time control | Result |
| --- | --- | --- | --- |
| Hand-written 15-feature eval + old search | Fairy-Stockfish `Skill Level 3` | 100 ms/move | 2 wins, 4 draws, 0 losses (6 games) |
| Hand-written eval + old search | Fairy-Stockfish full strength | 100 ms/move | 0 wins, 0 draws, 4 losses (4 games) |
| Tuned piece-square eval + rewritten search | previous stage | 80 ms/move | 7 wins, 17 draws, 2 losses (26 games, +68 Elo) |
| gen1 network (177k positions) | tuned piece-square eval | 80 ms/move | 9 wins, 16 draws, 1 loss (26 games, +110 Elo) |
| 1.06M positions | gen1 network | 80 ms/move | 8 wins, 17 draws, 1 loss (26 games, +96 Elo) |
| 1.59M positions | 1.06M network | 80 ms/move | 7 wins, 18 draws, 1 loss (26 games, +82 Elo) |
| 2.08M positions | 1.59M network | 80 ms/move | 6 wins, 15 draws, 5 losses (26 games, +13 Elo) |
| gen6 network (2.19M positions) | 2.08M network | 60 ms/move | 16 wins, 21 draws, 15 losses (52 games, +7 Elo) |
| **gen6-era engine** | Fairy-Stockfish `Skill Level 3` | 60 ms/move | **30 wins, 12 draws, 10 losses (52 games, +141 Elo)** |
| **gen6-era engine** | Fairy-Stockfish full strength | 100 ms/move | **5 wins, 4 draws, 17 losses (26 games, −173 Elo)** |
| gen6-era engine + sharper search | gen6-era engine | 60 ms/move | 6 wins, 18 draws, 2 losses (26 games, +54 Elo) |
| gen6-era engine + sharper search | Fairy-Stockfish full strength | 100 ms/move | 4 wins, 5 draws, 17 losses (26 games, −191 Elo) |
| gen6-era engine + singular extensions | gen6-era engine + sharper search | 60 ms/move | 4 wins, 19 draws, 3 losses (26 games, +13 Elo) |
| engine + depth-10 network | previous network | 60 ms/move | 18 wins, 24 draws, 10 losses (52 games, +54 Elo) |
| fixed engine + depth-10 network | pre-fix engine, same network | 60 ms/move | +134 Elo after 38 games (SPRT running, llr 0.20) |

Fairy-Stockfish's Makruk build with its own makruk NNUE is a 3,000+ Elo-class engine; the
Blood engine is a 6,144 → 64 → 8 network trained from scratch on this machine and does not
reach it yet.

## Training pipeline

Everything below runs on the machine, no Python and no GPU.

```sh
# 1. self-play corpus. 8 threads, 800 games ≈ 8 minutes at depth 7 (~180k positions)
./makruk --net net/makruk.nnue --selfplay 800 0 data/gen.txt 8 7 0 12345 net/makruk.nnue

# 2. fit the network (24 epochs over the corpus, ~40 s per million positions)
./makruk --train-nnue data/gen.txt 24 0.001 net/makruk.nnue

# 3. the piece-square fallback instead
./makruk --tune data/gen.txt 16 0.1 data/pst.txt
node scripts/makruk-embed-weights.mjs data/pst.txt
```

Self-play rows are `fen|score|wdl|game_id|best_move`: `score` is the search score for the
side to move in centipawns (the network's regression target is `sigmoid(score / 400)`), and
`wdl` is the game result from White's point of view. `game_id` and `best_move` are optional,
so older `fen|score|wdl` files still load. Games start with 3–7 random plies and (by default)
play no random moves afterwards; threefold repetition, 100 plies without a capture or pawn
move, or 320 plies in total end the game as a draw.

Self-play, the trainer and the Fairy-Stockfish labeller share one quiet filter. It drops
positions where the side to move is in check, the best move is a capture or a promotion, or
the score is a mate score. Scores of 0 are kept. For legacy rows without `best_move` the
trainer can only apply the check and mate tests.

`--train-nnue` takes optional parameters `[wdl_blend] [quiet_only] [shuffle] [split_seed]`
(defaults `0`, `1`, `1`, `1`). Validation holds out about 10% of games, chosen at random
from `split_seed`. For legacy files the trainer infers game boundaries where the move number
goes backwards or the result changes.

`wdl_blend` is the share of the target taken from the game result. **0.1–0.3 is the
recommended range** to try. The default stays `0` because a 0.3 blend measured −203 Elo over
40 games on the 2.5M corpus with the older trainer, so confirm any blend with an SPRT match.

Generated corpora (all on the Apple M4, 8 threads):

| Corpus | Teacher | Depth | Games | Positions | White / Draw / Black | Net trained on it |
| --- | --- | --- | --- | --- | --- | --- |
| gen1 | tuned piece-square | 7 | 800 | 177,225 | 14,016 / 145,322 / 17,887 | `makruk-v1` |
| gen2 | gen1 network | 8 | 600 | 147,104 | 8,025 / 128,260 / 10,819 | `makruk-v2` |
| gen3 | gen2 network | 7 | 3,200 | 740,021 | 61,097 / 611,293 / 67,631 | `makruk-v3` |
| gen4 | 1.06M network | 7 | 2,400 | 521,307 | 74,678 / 367,873 / 78,756 | `makruk-v4` |
| gen5 | 1.59M network | 7 | 2,400 | 490,485 | 96,459 / 290,201 / 103,825 | `makruk-v5` |
| gen6 | 2.08M network | 8 | 600 | 116,371 | 26,772 / 59,660 / 29,939 | gen6 net (2.19M, superseded) |
| gen8 | gen6 network | 8 | 2,700 | 512,900 | 137,031 / 239,267 / 136,602 | (did not beat the gen6 net) |
| gen10 | gen6 network | 10 | 750 | 145,685 | 37,589 / 70,595 / 37,501 | **`makruk.nnue` (shipped: gen1–gen5 + gen10, 2,456,218 positions)** |
| gen10+ (round 3) | depth-10 network, fixed search | 10 | 1,600 | 283,679 quiet rows | — | not shipped (tie/noise, see below) |
| fsf6m (autoresearch) | depth-10 network, speed keeps | 10 + FSF d10 labels | 43,600 | 6,139,677 labeled rows | — | **kept, +137 Elo vs shipped network (SPRT H1 at 96 games)** |
| fsf8m (autoresearch) | same | 10 + FSF d10 labels | 60,000 | 8,422,501 labeled rows | — | discarded (SPRT inconclusive, +0.5 Elo) |
| fsf11m (autoresearch) | same | 10 + FSF d10 labels | 80,000 | 11,206,731 labeled rows | — | **`makruk.nnue` (kept, +20.6 Elo vs fsf6m net, SPRT H1 at 440 games)** |

The earlier gen6 network was trained on all 2,192,513 positions of gen1–gen6
(24 epochs, lr 0.001, batch 64, Adam). The trainer prints the mean squared error of
`sigmoid(eval / 400)` against the search-score target on a held-out 10% of the corpus (then
the last 10% of the file): it
falls from 0.00061 (piece-square baseline) to 0.00051 (gen1 net), 0.00034 (gen2) and 0.00020
on the multi-million-position corpora, where the label noise of the depth-7/8 search starts
to dominate.

Retraining on a bigger *shallow* corpus did not produce a stronger network. A 64-wide net
fitted to the 2.77M positions (the 2.19M above plus 456k depth-8 positions from gen8) scored
4 wins, 15 draws, 7 losses against the gen6 net at 60 ms/move, and widening the
hidden layer was neutral or worse (−54 Elo for 128 neurons, −125 Elo for 256, 26 games each)
while costing 20% of the nodes/s.

Raising the label *depth* did work. gen10 is 145,685 positions of depth-10 self-play (750
games, 8 threads, ~4.3k positions/min on the Apple M4, teacher = the gen6 network). The
shipped network is now fitted to the 2,310,533 positions of gen1–gen5 plus the 145,685 gen10
positions (2,456,218 in total, 4 epochs, lr 0.002). Against the previous network it scored 18
wins, 24 draws, 10 losses over 52 games at 60 ms/move (+54 Elo), and a controlled run
(`gen1–gen5` alone vs `gen1–gen5 + gen10`) also came out +54 Elo over 52 games (12 wins, 36
draws, 4 losses) — so the gain is the depth-10 labels, not the retraining. A network fitted
to the 146k depth-10 positions *alone* overfits and loses badly (0 wins, 2 draws, 24
losses); deep labels only pay off when mixed into the large corpus, so more of them should
keep paying (+54 Elo came from 6% of the positions being depth 10).

Round 3 generated 283,679 clean depth-10 positions (quiet rows only, no random moves) and
tried the data-hygiene ideas one at a time against the shipped depth-10 network at 60 ms/move
(mid-game book, SPRT referee):

| Experiment | Result |
| --- | --- |
| same corpus, target blends 30% WDL with the search score | −203 Elo (40 games) — the game-result labels are too noisy at this scale; blend defaults to 0 |
| same corpus, quiet-only filter + per-epoch shuffle | −35 Elo (40 games) — neutral within noise |
| gen1–gen5 + 484k depth-10 rows (17% deep), blend 0 | ≈−70 Elo (40 games) — not shipped; the shipped depth-10 net stays |

So the corpus growth did not convert into Elo yet at 4 epochs / lr 0.002; the shipped network
is still the 2,456k-position depth-10 net.

Autoresearch round (PR stack on the makruk engine): a harness (`run_experiment.sh`) applied a fixed
keep/discard rule while an agent edited the engine and training parameters. Two speed changes were
kept (dropping a per-node move list, inlining the NNUE accumulator helpers; 6.79M → 8.87M nodes/s
on the harness bench), five search strength candidates were discarded, and the training track
produced the two networks above. Training each net is 4 epochs at lr 0.002 on the labeled corpus
(fsf6m: train_loss 0.00017, val_loss 0.00024); the fsf11m net is the current best. Against
Fairy-Stockfish full strength the fsf6m net scores 0W 8D 18L at 100 ms on the mid-game book
(−296 Elo) and 3W 8D 15L on the old book (−173 Elo). The labeled corpus and the network are not
in git; the corpus is reproducible from the self-play and labeler commands below.

A cheaper teacher was also tried: `node scripts/makruk-fsf-label.mjs --static` relabels a corpus with
Fairy-Stockfish's static `eval` command (2.66M positions in 41 s with eight shards on the M4).
A network fitted to that relabelled corpus scored −30 Elo over 80 games against the shipped
depth-10 network (11 wins, 51 draws, 18 losses at 60 ms/move), so FSF's static evaluation did
not beat our own depth-10 self-play labels for this architecture.

## How to re-run

Run from the repository root. Put the current network at `net/makruk.nnue` and point
`FSF_BINARY` at a Fairy-Stockfish build with the `makruk` variant.

```sh
(cd blood && blood build makruk.main -o ../makruk --opt=3 --lto=full)
mkdir -p data net
export FSF_BINARY=/path/to/fairy-stockfish

# Self-play with the quiet filter (always on): 8 threads, depth 10, 0% blunders.
./makruk --selfplay 1600 0 data/selfplay.txt 8 10 0 12345 net/makruk.nnue

# Relabel with Fairy-Stockfish search (use --nodes 20000 for a node limit).
node scripts/makruk-fsf-label.mjs data/selfplay.txt data/fsf.txt --depth 10 --workers 8

# Train: WDL blend 0.2, quiet filter on, shuffle on, split seed 1.
./makruk --train-nnue data/fsf.txt 4 0.002 net/candidate.nnue 0.2 1 1 1

# SPRT: candidate vs the previous network.
node scripts/makruk-match.mjs --a "./makruk --net net/candidate.nnue" --b "./makruk --net net/makruk.nnue" \
  --book fixed --games 2000 --movetime 60 --concurrency 4 --sprt --elo0 0 --elo1 10

# SPRT: candidate vs Fairy-Stockfish. Set the bounds around the expected gap.
node scripts/makruk-match.mjs --a "./makruk --net net/candidate.nnue" --b "$FSF_BINARY" --variant makruk \
  --book fixed --games 400 --movetime 100 --concurrency 4 --sprt --elo0 -300 --elo1 -250
```

## Using it with thaichess.dev

The engine speaks the same UCI subset the server's engine lane expects:

```sh
FAIRY_STOCKFISH_BINARY_PATH=./bin/makruk-engine
```

Notes before flipping production over:

- `go nodes N`, `go depth N` and `go movetime N` are supported.
- Supported `setoption`s: `Hash` (1–768 MB), `Clear Hash` and `MultiPV` (1–64). Other
  options, including `Threads`, are not advertised and get an `info string` reply.
- The search is blocking: `stop` is not handled mid-search and `info` lines are printed
  only when the search ends.
- The network is loaded from `MAKRUK_NET` or from `net/makruk.nnue`; without it the engine
  runs on the piece-square table.
- A WebAssembly build for the browser worker is not done yet; `blood build --target wasm32…`
  is the path for that.
