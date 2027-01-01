# ThaiChess board sounds

Eight cues live here in two groups, keeping the filenames that
`client/src/lib/sounds.ts` plays.

- `move`, `capture`, `check`, `start`, `end`, `lowtime` are cut from CC0 field
  recordings of real wooden chess pieces on wooden boards, built by
  [`scripts/build-recorded-sounds.py`](../../../scripts/build-recorded-sounds.py)
  (Python 3, numpy, scipy). Sources are listed in [CREDITS.md](CREDITS.md).
- `promote` and `illegal` are original procedural synthesis works created for
  ThaiChess by [`scripts/generate-sounds.py`](../../../scripts/generate-sounds.py)
  (Python 3, numpy, scipy, ffmpeg). No samples or third-party audio are used.

## Cues

| Cue | Game context | Sound design | Dur | Dominant | Centroid | >4 kHz |
|---|---|---|---:|---:|---:|---:|
| `move` | A piece is placed on the board | One light wooden piece set down on the board, recorded close | 0.16 s | 385 Hz | 882 Hz | 0.0% |
| `capture` | A piece is captured | Two knocks 56 ms apart — a piece strikes another and the captured piece lifts off the board, no ring or rattle | 0.22 s | 1227 Hz | 1460 Hz | 0.1% |
| `check` | Check is delivered | Two firm knocks: a close hit followed by a distant one pitched up 6% | 0.42 s | 393 Hz | 1296 Hz | 0.0% |
| `promote` | Pawn promotes | Gentle rising C-major arpeggio (C4-E4-G4-C5) on a warm mallet voice | 0.66 s | 523 Hz | 646 Hz | 0.00% |
| `start` | Game begins | Pieces being set out across the board at the start of a game | 0.48 s | 1132 Hz | 4011 Hz | 24.9% |
| `end` | Game over | Three placements falling in pitch (one pitched down 6%, the next 8%), the last a piece knocked over | 0.80 s | 702 Hz | 3361 Hz | 11.4% |
| `lowtime` | Low-time warning | One soft distant knock, shortened and pitched up 8%, deliberately the quietest cue (-10.5 dBFS peak) | 0.16 s | 388 Hz | 1170 Hz | 0.0% |
| `illegal` | Illegal move rejected | Dull low double knock (186 → 157 Hz with rounded harmonics), a quiet "no" rather than an error beep | 0.20 s | 155 Hz | 352 Hz | 0.00% |

The six recorded cues are 44.1 kHz mono 16-bit WAV, high-passed at 110 Hz,
low-passed at 13 kHz, trimmed so the first knock starts within a millisecond of the
file opening, faded in/out at the cut points, and loudness-matched
(`move` at 0.06 RMS, the rest at 0.075, `lowtime` at 0.03) so no cue jumps out
of the mix. The two synthesised cues are 44.1 kHz mono 64 kbps MP3, peak below
-1.5 dBFS, loudness-matched to -21.4 ± 0.1 dB A-weighted RMS over the first
0.3 s.

## Acoustic rules used

- **Keep the energy low-mid.** Human hearing is most sensitive around
  2–5 kHz ([equal-loudness contours](https://en.wikipedia.org/wiki/Equal-loudness_contour)),
  so glassy pings and high beeps at 2–7 kHz read as painful rather than
  informative. The synthesised cues target a spectral centroid below ~1.2 kHz;
  the recorded cues are real wood and stay close to that naturally, except
  `start` and `end` which carry the bright clatter of several pieces moving.
- **Short, soft attack.** A clear onset keeps moves responsive without a
  sharp, tiring high-frequency transient.
- **One texture family.** Move/capture are wooden taps; check/promote/end share
  a warm mallet-ish voice; start is a low gong of pieces; lowtime/illegal stay
  low and muted. This mirrors how polished chess UIs distinguish cues by timbre
  and pitch rather than by volume
  ([UI click design](https://bgm.cotorano.com/blog/good-ui-click-sound-design/)).
- **Consistent loudness.** Level-matching stops alert cues from being 10 dB
  louder than routine ones, which is a common source of fatigue
  ([UI sound design for shmups](https://flukz.org/devlog/ui-menu-sound-design-shmup/)).
- **Low-pass and soft saturation** for the synthesised cues: a 0.9–2.8 kHz
  low-pass removes encoder fizz and high harmonics, and a gentle tanh stage
  rounds peaks without clipping.

## Research notes

- [lichess lila COPYING.md](https://github.com/lichess-org/lila/blob/master/COPYING.md):
  the `standard` sound set is not listed among the free exceptions, and the
  named sets (`futuristic`, `nes`, `piano`, `sfx`, `lisp`) are AGPLv3+ or
  CC BY-NC-SA 4.0 — not compatible with this MIT repo, so no assets were copied.
- [lichess issue #594 "new sounds"](https://github.com/lichess-org/lila/issues/594):
  documents the cue taxonomy (move, capture, check, game victory/defeat/draw,
  low on time, etc.) that most chess sites share.
- [chess.com sound file list](https://www.chess.com/forum/view/general/chessboard-sound-files):
  shows how cues are split per context (`move-self`, `move-opponent`, `capture`,
  `castle`, `promote`, `move-check`, `game-start`, `game-end`, `illegal`,
  `tenseconds`); ThaiChess maps the same events onto its eight files. Their
  capture cue is a single transient that dies inside 40 ms — the recorded
  `capture.wav` follows the same shape rather than adding a tail.
- [Equal-loudness contour (Wikipedia)](https://en.wikipedia.org/wiki/Equal-loudness_contour):
  2–5 kHz is where the ear is most sensitive, explaining why the old 2–7 kHz
  glass/tick/error clips hurt.
- [Ranat ek](https://en.wikipedia.org/wiki/Ranat_ek) and [Khim](https://en.wikipedia.org/wiki/Khim):
  Thai wooden-bar and hammered-dulcimer instruments — soft mallets, woody
  attack, mellow decay — inspired the warm mallet voice used by `promote`.

## Regenerate and verify

```bash
# recorded cues (needs the decoded CC0 sources, see the script docstring)
python3 scripts/build-recorded-sounds.py

# synthesised cues
python3 scripts/generate-sounds.py
```
