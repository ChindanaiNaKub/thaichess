# Makruk engine in Blood

A native [Makruk](https://en.wikipedia.org/wiki/Makruk) (Thai chess) engine written in
[Blood](https://blood-lang.org), built for thaichess.dev. Everything — move generation,
evaluation, search, self-play data generation and weight tuning — is pure Blood with no
foreign code.

## Layout

```
blood/
  workspace.blood          Blood workspace (toolchain 0.0.26)
  makruk-core/             library: board, movegen, evaluation, search, training
    src/core.blood         piece/square encoding, Zobrist, attack tables (rank/file lookups)
    src/board.blood        FEN, make/unmake, attack detection
    src/movegen.blood      pseudo-legal + legal move generation, perft, divide
    src/eval.blood         linear evaluation with tunable weights, counting-rule scaling
    src/tt.blood           transposition table
    src/search.blood       iterative deepening PVS, quiescence, aspiration windows
    src/train.blood        self-play data generation, texel (logistic) tuner
  makruk-engine/           UCI binary `makruk`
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

## Build

```sh
blood build makruk.main -o ./makruk --opt=3 --lto=full
```

Requires Blood 0.0.26 (pinned in `workspace.blood`).

## CLI

| Command | What it does |
| --- | --- |
| `./makruk` | UCI loop (`uci`, `isready`, `position fen … moves …`, `go movetime\|depth\|wtime …`, `quit`) |
| `./makruk --perft startpos 5` | perft from a FEN or the start position |
| `./makruk --divide <fen> <depth>` | perft divide |
| `./makruk --bench 10` | fixed-depth benchmark, prints nodes/s |
| `./makruk --root <fen> <depth>` | score every legal root move |
| `./makruk --selftest <fen> <depth>` | verifies make/unmake restores the board exactly |
| `./makruk --selfplay <games> <movetime_ms> <out>` | self-play data: `fen\|wdl` per line |
| `./makruk --tune <data> <epochs> <lr>` | fit the evaluation weights to self-play data |

## Correctness

`perft` matches Fairy-Stockfish's `makruk` variant at every depth:

| depth | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| nodes | 23 | 529 | 12,012 | 273,026 | 6,223,994 |

## Speed on Apple M4

| Measurement | Result |
| --- | --- |
| perft(5) from start position | ~98M nodes/s |
| search (bench 10, 4 positions) | ~8.0M nodes/s |

## Strength, measured

Matches are run with `node scripts/makruk-match.mjs`, which referees legality, checkmate,
stalemate, threefold repetition and the 64-move counting draw in JavaScript.

| Opponent (Fairy-Stockfish, makruk NNUE) | Time control | Result |
| --- | --- | --- |
| Full strength | 100 ms/move | 0 wins, 0 draws, 4 losses |
| `Skill Level 3` | 100 ms/move | 2 wins, 4 draws, 0 losses (+120 Elo) |

Fairy-Stockfish's Makruk build is a 3,000+ Elo-class NNUE engine; the Blood engine is a
classical evaluation + PVS search and does not reach it yet. The training pipeline below is
the intended path to close the gap.

## Training on this machine

```sh
# 1. self-play data (about 15 minutes for 160 games on an M4)
./makruk --selfplay 160 40 data/selfplay.txt

# 2. fit the evaluation weights
./makruk --tune data/selfplay.txt 6 20
```

`--tune` prints the refitted weights for the 15 features in `makruk-core/src/eval.blood`
(`default_weights`). Pipe them back into `default_weights` and rebuild to use them.

Observed so far on an M4: 160 games at 40 ms/move produced 22,780 positions (91% draws) and
300 games at 15 ms/move with blunder noise produced 71,219 positions (86% draws). With that
draw rate the logistic fit drives the weights toward zero — the labels are too balanced to
identify the weights. More decisive games (shorter time control, more opening diversity, or a
richer opening book) are needed before the tuned weights are worth shipping.

## Using it with thaichess.dev

The engine speaks the same UCI subset the server's engine lane expects:

```sh
FAIRY_STOCKFISH_BINARY_PATH=./bin/makruk-engine
```

Notes before flipping production over:

- `MultiPV` and `Threads` options are accepted but ignored (single-PVAR, single-threaded).
- `Hash` is fixed at the size the searcher is created with.
- A WebAssembly build for the browser worker is not done yet; `blood build --target wasm32…`
  is the path for that.
