# ThaiChess promo video (Remotion)

A 15-second product promo for [thaichess.dev](https://thaichess.dev), built with Remotion. `video/` is its own project with its own `node_modules` — it is intentionally **not** part of the root npm workspaces.

## Compositions

All four compositions share the same components and timing (15 s, 30 fps, 450 frames); copy is parameterised by `lang` and layout adapts to 16:9 vs 9:16.

| ID | Size | Language |
| --- | --- | --- |
| `Promo16x9EN` | 1920×1080 | English |
| `Promo16x9TH` | 1920×1080 | Thai |
| `Promo9x16EN` | 1080×1920 | English |
| `Promo9x16TH` | 1080×1920 | Thai |

## Storyboard

| Beat | Frames | What happens |
| --- | --- | --- |
| 1. Hook | 0–75 (0–2.5 s) | Makruk board assembles on the felt (squares fade in on a diagonal wave, pieces drop in), headline "Play Makruk — Thai chess, right now" with the Thai subtitle and a "Free to play · No signup" pill. |
| 2. The game | 75–210 (2.5–7 s) | The board plays the first 10 plies of the deterministic legal line from `client/src/lib/homeDemoLine.ts`: pieces glide, last-move squares highlight in gold, and the 10th ply captures a pawn that fades out. |
| 3. Ways to play | 210–330 (7–11 s) | Four cards stagger in: Play vs Bot, Puzzle Streak (with a state-gold "Solved" badge), Lessons, Play a Friend. |
| 4. Call to action | 330–450 (11–15 s) | Site mark + ThaiChess, `thaichess.dev`, the tagline, Play now (with a tap state and ring) and Play vs Bot buttons, "Free · No signup". |

## Brand sources

- Tokens (felt surfaces, play amber, state gold, typography, board colours): `client/DESIGN.md`, `client/src/index.css`, `client/src/themes/boards.ts`, `client/src/themes/pieces.ts`.
- Fonts: the same subsetted `@fontsource` woff2 files the site serves from `client/public/fonts/`, copied into `src/fonts/` with `src/fonts.css` keeping the Latin/Thai `unicode-range` split.
- Pieces: the traditional Makruk SVGs from `client/src/assets/pieces/traditional`, rendered with the `PieceSVG` gradient/stroke treatment for the default `classic-ivory-ink` palette.
- Mark: the `BrandLogo` path from `client/src/components/BrandLogo.tsx`.
- Copy: `client/src/lib/i18n.en.ts` / `i18n.th.ts` (`home.hero_*`, `home.play_*`, `home.lessons*`, `puzzle.title`, `home.quick_play`, `home.play_bot`, `home.free_to_play`, `home.no_signup`).

## Commands

Use Node 22.22.0. From `video/`:

```bash
npm ci
npm run studio            # preview in Remotion Studio
npm run generate:data     # regenerate demo line + piece SVG data from the app sources
npm run render:16x9:en    # out/thaichess-promo-16x9-en.mp4
npm run render:16x9:th
npm run render:9x16:en
npm run render:9x16:th
npm run render:poster     # out/thaichess-promo-poster.png (frame 430)
bash scripts/generate-audio.sh   # regenerate public/audio/promo-bed.wav with ffmpeg
```

`src/data/demoLine.ts` and `src/data/pieces.ts` are committed generated files so the render does not depend on the root workspace's dependencies.

## Audio

`public/audio/promo-bed.wav` is synthesized from sine tones by `scripts/generate-audio.sh` (ambient D add9 pad, soft move clicks, a chime on the CTA tap) — no third-party recordings, so it is license-clean. Re-run the script to tweak timings; the click timings match the demo-move schedule in `src/scenes/GameScene.tsx`.
