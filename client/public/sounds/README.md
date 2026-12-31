# ThaiChess board sounds

Eight original cues synthesised from scratch by
[`scripts/generate-sounds.py`](../../../scripts/generate-sounds.py) (Python 3,
numpy, scipy, ffmpeg). No samples or third-party audio are used.

The set keeps the same filenames that `client/src/lib/sounds.ts` plays. Every
cue is a warm, wooden, low-mid sound built from the same small family of
building blocks (damped wooden modes, low thumps, band-limited mallet noise,
and a soft tanh stage) so the board feels coherent and stays comfortable under
rapid repetition.

## Cues

| Cue | Game context | Sound design | Dur | Dominant | Centroid | >4 kHz | Loudness (A-wtd) |
|---|---|---|---:|---:|---:|---:|---:|
| `move` | A piece is placed on the board | Soft wooden tap: 178→110 Hz body thump, modes at 332/566/905/1280 Hz, short mallet noise | 0.14 s | 329 Hz | 376 Hz | 0.00% | -21.4 dB |
| `capture` | A piece is captured | Heavier, deeper double knock: 148→84 Hz thump, 198/336/520/795 Hz wood body, settling knock 28 ms later | 0.32 s | 197 Hz | 250 Hz | 0.00% | -21.5 dB |
| `check` | Check is delivered | Alert but warm rising fifth (D4 → A4) on a soft ranat/khim-style mallet tone | 0.46 s | 439 Hz | 590 Hz | 0.00% | -21.4 dB |
| `promote` | Pawn promotes | Gentle rising C-major arpeggio (C4-E4-G4-C5) on the same warm mallet voice | 0.66 s | 523 Hz | 646 Hz | 0.00% | -21.4 dB |
| `start` | Game begins | Soft low knock followed by a warm khong-wong-like gong bloom around C3 (131 Hz) with strong 2nd/3rd partials | 0.76 s | 130 Hz | 242 Hz | 0.00% | -21.5 dB |
| `end` | Game over | Warm resolving cadence G4-E4-C4 over a soft low C3 bloom | 0.78 s | 262 Hz | 360 Hz | 0.00% | -21.4 dB |
| `lowtime` | Low-time warning | Muted low woodblock tick (642/985/1420 Hz with fast decay), audible without a piercing click | 0.10 s | 642 Hz | 710 Hz | 0.00% | -21.4 dB |
| `illegal` | Illegal move rejected | Dull low double knock (186 → 157 Hz with rounded harmonics), a quiet "no" rather than an error beep | 0.20 s | 155 Hz | 352 Hz | 0.00% | -21.5 dB |

All cues are 44.1 kHz mono 64 kbps MP3, peak below -1.5 dBFS (measured decoded
peak -7.6 to -2.0 dBFS), and loudness-matched to -21.4 ± 0.1 dB A-weighted RMS
over the first 0.3 s.

## Acoustic rules used

- **Keep the energy low-mid.** Human hearing is most sensitive around
  2–5 kHz ([equal-loudness contours](https://en.wikipedia.org/wiki/Equal-loudness_contour)),
  so glassy pings and high beeps at 2–7 kHz read as painful rather than
  informative. Every cue targets a spectral centroid below ~1.2 kHz, under 5%
  of energy above 4 kHz, and no dominant peak above ~2 kHz.
- **Short, soft attack.** A clear 0.5–4 ms onset keeps moves responsive, but
  avoids the sharp high-frequency transient that makes repeated taps tiring.
- **One texture family.** Move/capture are wooden taps; check/promote/end share
  a warm ranat/khim-style mallet voice; start is a low gong; lowtime/illegal
  stay low and muted. This mirrors how polished chess UIs distinguish cues by
  timbre and pitch rather than by volume
  ([UI click design](https://bgm.cotorano.com/blog/good-ui-click-sound-design/)).
- **Consistent loudness.** Normalising A-weighted loudness stops alert cues
  from being 10 dB louder than routine ones, which is a common source of
  fatigue ([UI sound design for shmups](https://flukz.org/devlog/ui-menu-sound-design-shmup/)).
- **Low-pass and soft saturation.** A 0.9–2.8 kHz low-pass removes encoder
  fizz and high harmonics; a gentle tanh stage rounds peaks and adds subtle
  even-harmonic warmth without clipping.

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
  `tenseconds`); ThaiChess maps the same events onto its eight files.
- [Equal-loudness contour (Wikipedia)](https://en.wikipedia.org/wiki/Equal-loudness_contour):
  2–5 kHz is where the ear is most sensitive, explaining why the old 2–7 kHz
  glass/tick/error clips hurt.
- [Ranat ek](https://en.wikipedia.org/wiki/Ranat_ek) and [Khim](https://en.wikipedia.org/wiki/Khim):
  Thai wooden-bar and hammered-dulcimer instruments — soft mallets, woody
  attack, mellow decay — inspired the warm mallet voice.

## Regenerate and verify

```bash
python3 scripts/generate-sounds.py
python3 scripts/generate-sounds.py --measure client/public/sounds/*.mp3
```
