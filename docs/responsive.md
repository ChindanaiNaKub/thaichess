# Responsive layout rules

How ThaiChess stays playable from a 320px phone to a wide desktop, in short landscape, and at 200% text zoom. Tokens live in [`client/src/index.css`](../client/src/index.css); the visual language lives in [design-system.md](design-system.md).

The regression guard is [`client/e2e/responsive.spec.ts`](../client/e2e/responsive.spec.ts) plus [`client/src/test/responsiveCss.test.ts`](../client/src/test/responsiveCss.test.ts). Run `npm test` and `npm run test:e2e` before any UI change: the guard fails when a board grows past the viewport, a control drops under 24px, a page scrolls sideways, or a breakpoint stops composing.

## Breakpoints

| Tier | Width | What changes |
|------|-------|--------------|
| Phone | `< 768px` (`< md`) | Single column; boards fill the width up to their height clamp; the header collapses to the hamburger menu below `48rem` (container query on the header). |
| Tablet | `768px–1023px` (`md`) | Board pages (`GameScreenLayout`, puzzle player, puzzle streak, daily puzzle, analysis quick view, coordinate training) put the board beside a side rail; the header shows the desktop nav; bot setup switches from the bottom sheet to the inline panel. |
| Desktop | `1024px–1279px` (`lg`) | Board plus full side panel; the appearance preview sidebar sits beside the gallery with a 2-column piece gallery; the home hero puts the ways cards on their own row below the hero. |
| Wide | `>= 1280px` (`xl`) | The appearance piece gallery expands to 3 columns and the preview sidebar widens to 400px. |

Breakpoints stay in `px`/`rem` (Tailwind `md`/`lg`/`xl` and `@min-[48rem]` container queries). Text scales with the root font size, not with fixed pixel boxes.

## Boards are height-clamped

Every board is a square (`aspect-square`) inside a frame whose width is clamped to the visible viewport height, so the board never pushes the page into a scroll before you can play:

- Board frames use `max-width: min(100%, calc(100dvh - <chrome>))`, where `<chrome>` is the space the header and controls need. See `.game-table-compact .game-board-column`, `.puzzle-player-board-frame`, `.streak-board-frame`, `.daily-puzzle-board-frame`, and `.analysis-quick-board-col` in `index.css`.
- On short landscape screens (`@media (orientation: landscape) and (max-height: 520px)`), board pages switch to the compact two-column `.game-table-compact` grid: board in the left column, status and controls in the right column, asides scrolling inside `calc(100dvh - 5.5rem)`. Headings and key controls must stay in the first viewport (568x320 and 667x375 are the guard cases).
- From `md` up the board shares the row with its side panel. It keeps a readable floor (never below ~200px; the lesson player keeps a 200px floor in short landscape) and does not shrink when the `lg` tier starts (1023px to 1024px).
- When adding a board page, wrap the board in a frame with a `max-width: min(100%, calc(100dvh - ...))` clamp and add the route to `BOARD_ROUTES` in `responsive.spec.ts`.

## Text zoom (200%) reflows

- `html` stays at `font-size: 100%`; never lock it to a pixel value.
- Type uses `rem`: Tailwind `text-xs`/`text-sm`, `text-micro`, and arbitrary values such as `text-[0.625rem]` are rem-based. The only px font sizes left are inside the canvas share-card export, which renders to a fixed-size image.
- Containers that hold text use `min-w-0`, `flex-wrap`, and `grid-cols-1` so enlarged type wraps instead of overflowing. Do not `truncate` headings, descriptions, or button labels that carry meaning.
- The header row wraps when enlarged type outgrows the width, and the mobile menu scrolls inside the viewport (`#mobile-site-menu` is fixed under the header with `max-height: calc(100dvh - header)` and `overflow-y: auto`).
- Guard: at a 32px root font size, `/`, `/quick-play`, `/puzzles`, and `/analysis` must not scroll sideways at 1440x900 or 390x844, and home hero/learn text must not be clipped.

## Touch targets and press feedback

- Every visible button, `[role="button"]`, tab, and styled link-button is at least 24x24 CSS px. Primary mobile controls (hero CTAs, ways cards, quick-play time controls and primary action, puzzle mode buttons, analysis side switch and move controls, login buttons, settings tabs, lesson header actions, puzzle board squares) are at least 44px tall at 390x844.
- `.ui-tap` gives text-style controls a 44px hit area (`min-height: 2.75rem`) without visually enlarging the label.
- Shared buttons, `.ui-icon-btn`, and `.ui-choice` shrink to `scale(0.97)` while pressed through one shared `:active:not(:disabled)` rule. Hover styles are gated behind `@media (hover: hover) and (pointer: fine)` so touch devices do not keep sticky hover.

## dvh and safe areas

- `client/index.html` sets `viewport-fit=cover`; `.min-h-screen` and the root shell pair `100vh` with a `100dvh` fallback so iOS Safari's collapsing toolbar does not hide the bottom of the page.
- Fixed bottom UI (toasts, cookie consent, mobile bottom sheet) pads with `env(safe-area-inset-*)` so controls clear the home indicator and rounded corners.

## Fixed, scrollable mobile menu

The mobile menu is a fixed panel under the sticky header (`#mobile-site-menu`), capped to `calc(100dvh - headerHeight)` and scrollable (`overflow-y: auto; overscroll-behavior: contain`), so every item stays reachable on short landscape phones without pushing the page. It closes when the header container reaches `48rem` (or enlarged text widens it past that) and on `Escape`.

## Checklist for UI changes

- New page: add it to `MATRIX_ROUTES` in `client/e2e/responsive.spec.ts`; it is checked for horizontal overflow at 320x568, 390x844, 568x320, 667x375, 768x1024, 1024x768, and 1440x900.
- New board: add it to `BOARD_ROUTES` in the same file.
- New button or text link that acts as a button: use `.ui-btn-*`, `.ui-icon-btn`, `.ui-choice`, or `.ui-tap` so size and press feedback come from the shared rules.
- Never add a px font size or a fixed-height text container; use `rem` and `min-h-*`.
- Run `npm test` (static CSS contract) and `npm run test:e2e` (layout guard) before opening a PR.
