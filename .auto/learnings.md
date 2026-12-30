# Learnings

`run_experiment.sh` appends one line per experiment. Pass `--learning "..."` to add your own takeaway.

- #1 [speed] **keep**: drop used MoveList from move loop via score sentinel. +22.33% nps, identical bench. (nps=8304244 bench_nodes=4190976 base_nps=6788375 base_bench_nodes=4190976 nps_gain_pct=22.33 bench_same=1)
- #2 [speed] **discard**: piece_value without stack array literal. +0.27% nps is below +2%. (nps=8034109 bench_nodes=4190976 base_nps=8012600 base_bench_nodes=4190976 nps_gain_pct=0.27 bench_same=1)
- #3 [speed] **discard**: skip repetition scan when halfmove < 4. -0.68% nps is below +2%. (nps=8238388 bench_nodes=4190976 base_nps=8295100 base_bench_nodes=4190976 nps_gain_pct=-0.68 bench_same=1)
- #4 [speed] **keep**: inline NNUE accumulator vector helpers. +8.00% nps, identical bench. (nps=8868641 bench_nodes=4190976 base_nps=8211846 base_bench_nodes=4190976 nps_gain_pct=8 bench_same=1)
- #5 [speed] **discard**: reuse per-ply move lists instead of zeroing one per node. -1.30% nps is below +2%. (nps=8744185 bench_nodes=4190976 base_nps=8859319 base_bench_nodes=4190976 nps_gain_pct=-1.3 bench_same=1)
- #6 [speed] **discard**: load accumulator views directly in eval_nnue. -1.16% nps is below +2%. (nps=8825411 bench_nodes=4190976 base_nps=8928871 base_bench_nodes=4190976 nps_gain_pct=-1.16 bench_same=1)
