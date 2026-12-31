# Learnings

`run_experiment.sh` appends one line per experiment. Pass `--learning "..."` to add your own takeaway.

- #1 [speed] **keep**: drop used MoveList from move loop via score sentinel. +22.33% nps, identical bench. (nps=8304244 bench_nodes=4190976 base_nps=6788375 base_bench_nodes=4190976 nps_gain_pct=22.33 bench_same=1)
- #2 [speed] **discard**: piece_value without stack array literal. +0.27% nps is below +2%. (nps=8034109 bench_nodes=4190976 base_nps=8012600 base_bench_nodes=4190976 nps_gain_pct=0.27 bench_same=1)
- #3 [speed] **discard**: skip repetition scan when halfmove < 4. -0.68% nps is below +2%. (nps=8238388 bench_nodes=4190976 base_nps=8295100 base_bench_nodes=4190976 nps_gain_pct=-0.68 bench_same=1)
- #4 [speed] **keep**: inline NNUE accumulator vector helpers. +8.00% nps, identical bench. (nps=8868641 bench_nodes=4190976 base_nps=8211846 base_bench_nodes=4190976 nps_gain_pct=8 bench_same=1)
- #5 [speed] **discard**: reuse per-ply move lists instead of zeroing one per node. -1.30% nps is below +2%. (nps=8744185 bench_nodes=4190976 base_nps=8859319 base_bench_nodes=4190976 nps_gain_pct=-1.3 bench_same=1)
- #6 [speed] **discard**: load accumulator views directly in eval_nnue. -1.16% nps is below +2%. (nps=8825411 bench_nodes=4190976 base_nps=8928871 base_bench_nodes=4190976 nps_gain_pct=-1.16 bench_same=1)
- #7 [strength] **discard**: history gravity malus for fail-low quiet moves. SPRT accepted H0 (llr -2.88). (elo=-22.8 llr=-2.88 games=366 wins=42 draws=258 losses=66 sprt_h1=0 sprt_h0=1 forfeits=0 over_budget=0)
- (before #8) history gravity malus for fail-low quiets lost 23 elo at 30ms
- #8 [strength] **discard**: stronger LMR slope 0.90. SPRT inconclusive after 1000 games (llr -1.4). (elo=0.7 llr=-1.4 games=1000 wins=128 draws=746 losses=126 sprt_h1=0 sprt_h0=0 forfeits=0 over_budget=0)
- (before #9) LMR slope 0.90 was inconclusive at 1000 games (elo +0.7)
- #9 [strength] **discard**: razoring at depth <= 2. SPRT inconclusive after 1000 games (llr -1.69). (elo=-0.7 llr=-1.69 games=1000 wins=138 draws=722 losses=140 sprt_h1=0 sprt_h0=0 forfeits=0 over_budget=0)
- #10 [speed] **discard**: inline TT probe and store. -0.41% nps is below +2%. (nps=9254853 bench_nodes=4190976 base_nps=9293199 base_bench_nodes=4190976 nps_gain_pct=-0.41 bench_same=1)
- (before #11) razoring depth<=2 was neutral at 1000 games (elo -0.7)
- #11 [strength] **discard**: disallow consecutive null moves. SPRT inconclusive after 1000 games (llr -0.46). (elo=3.5 llr=-0.46 games=1000 wins=144 draws=722 losses=134 sprt_h1=0 sprt_h0=0 forfeits=0 over_budget=0)
- (before #12) no-double-null showed +3.5 elo but died at the 1000-game cap; profile now 3000 games
- #12 [strength] **discard**: extra LMR reduction in non-PV (cut) nodes. SPRT accepted H0 (llr -3.04). (elo=-3.8 llr=-3.04 games=1656 wins=223 draws=1192 losses=241 sprt_h1=0 sprt_h0=1 forfeits=0 over_budget=0)
- #13 [speed] **discard**: drop redundant length guards in inlined NNUE vector helpers. -0.66% nps is below +2%. (nps=9049845 bench_nodes=4190976 base_nps=9109918 base_bench_nodes=4190976 nps_gain_pct=-0.66 bench_same=1)
- (before #14) Bullet over-epochs; Blood 4 epochs beats shipped
- #14 [train] **discard**: retrain net on 6.1M FSF depth-10 corpus. SPRT inconclusive after 78 games (llr 2.7). (elo=162.3 llr=2.7 games=78 wins=35 draws=42 losses=1 sprt_h1=1 sprt_h0=0 forfeits=0 over_budget=0 train_samples=6139677 train_loss=0.00017 val_loss=0.00024)
- (before #15) first run SPRT accepted H1 at 78 games but the concurrent summary printed a lower llr; retried with concurrency 1
- #15 [train] **keep**: retrain net on 6.1M FSF depth-10 corpus. SPRT accepted H1 (llr 3.05). (elo=137 llr=3.05 games=96 wins=37 draws=58 losses=1 sprt_h1=1 sprt_h0=0 forfeits=0 over_budget=0 train_samples=6139677 train_loss=0.00017 val_loss=0.00024)
- (before #16) 6.1M retrain accepted H1 at 96 games (llr 3.05)
- #16 [train] **discard**: retrain net on fsf8m corpus (300 chunks). SPRT accepted H0 (llr -3.02). (elo=0.5 llr=-3.02 games=1996 wins=153 draws=1693 losses=150 sprt_h1=0 sprt_h0=1 forfeits=0 over_budget=0 train_samples=8422501 train_loss=0.00017 val_loss=0.00023)
- (before #17) 6.1M retrain accepted H1 at 96 games (llr 3.05)
- #17 [train] **keep**: retrain net on fsf11m corpus (400 chunks). SPRT accepted H1 (llr 3.06). (elo=20.6 llr=3.06 games=440 wins=48 draws=370 losses=22 sprt_h1=1 sprt_h0=0 forfeits=0 over_budget=0 train_samples=11206731 train_loss=0.00017 val_loss=0.00022)
