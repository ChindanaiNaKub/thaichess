# ThaiChess design system

Living reference for the UI layer. It complements [ADR 0002](adr/0002-thaichess-brand-visual-system.md) (cloth, gold-as-state, Bia stroke) and turns the audit of December 2026 into repeatable rules.

Tokens live in [`client/src/index.css`](../client/src/index.css). If a value is not in that file, it is not part of the system.

## Design principles

The system is built on two books, applied to a dark, Thai-first board game UI.

### The Design of Everyday Things (Norman)

| Principle | How it shows up here |
|-----------|----------------------|
| **Affordances and signifiers** | Every control is visible before it is touched: 1px `--color-border`, a surface lift on hover, and one amber CTA per view. Interactive text never hides behind hover-only reveals. |
| **Mapping** | Proximity encodes relationship. 8px inside a control, 16px between related controls, 24-48px between sections. A card owns its padding (`.ui-card`, 20/28px). |
| **Feedback** | Every interactive element has hover, active, focus-visible and disabled states. State changes use the same 160ms ease curve. Focus is never removed without a replacement ring. |
| **Constraints** | Gold is state only (turn, check, puzzle solved). Amber is the action colour. Danger is outlined, not a filled red slab. Only one primary CTA per decision point. |
| **Consistency and standards** | Controls pick a role (`.ui-btn-*`, `.ui-input`, `.ui-chip`, `.ui-card`) instead of hand-rolling radius, border and height. |
| **Error prevention and recovery** | Inputs expose `aria-invalid`, which turns the border to danger. Destructive actions use `.ui-btn-danger`. |

### Don't Make Me Think (Krug)

- **Self-evident controls.** Inputs carry a visible label or a concrete placeholder. Inputs render at 16px on small screens so mobile Safari never zooms on focus.
- **Obvious visual hierarchy.** At most three type sizes per card: eyebrow (micro, muted), heading (title, bright), body (dim). Primary action is the only amber element.
- **Scannable density.** The 4px grid keeps repeated rows, chips and filters aligned across screens.
- **Feedback without noise.** Keep motion short (160-250ms) and respect `prefers-reduced-motion` (already global).
- **Don't hide the way forward.** Focus rings are never suppressed (`outline-none` is limited to two read-only fields).

## Token reference

### Colour

| Token | Value | Use |
|-------|-------|-----|
| `--color-surface` | `oklch(0.22 0.015 65)` | Page background (cloth dark) |
| `--color-surface-alt` | `oklch(0.19 0.015 65)` | Cards, header, footer |
| `--color-surface-hover` | `oklch(0.26 0.015 65)` | Hover fill, selected choice |
| `--color-border` | `oklch(0.30 0.014 65)` | **Default 1px hairline** (`border-border`) |
| `--color-border-strong` | `oklch(0.38 0.016 65)` | Hover / selected borders |
| `--color-border-accent` | `oklch(0.70 0.14 70 / 0.45)` | Accent chips and active choice borders |
| `--color-primary` / `--color-primary-light` / `--color-primary-bright` | amber ramp | Every chrome accent: focus ring, selected tab, active move, rating/solved states |
| `--color-on-action` | cloth ink (dark themes) / cream (light themes) | Text and icons that sit on a solid amber surface |
| `--color-accent` / `--color-accent-text` | amber ramp | Play/confirm CTAs (`--color-accent`), small amber text (`--color-accent-text`) |
| `--color-gold` / `--color-gold-soft` | antique gold | Turn indicator, check pulse, puzzle solved only |
| `--color-danger` / `-strong` / `-bright` | red ramp | `danger` reads as text on a surface; `-strong` is a solid fill for light text |
| `--color-success` | green ramp | Success copy and dots only; green is never chrome |
| `--color-text` / `bright` / `dim` | warm neutrals | Body, headings, supporting copy |

### Colour harmony rules

Chrome uses **one accent family** (amber). Green and red mean success and error,
nothing else. Board and piece themes can carry any hue, but they must clear the
readability floors: every board surface passes grid contrast 1.18–2.45:1,
coordinate contrast ≥ 4.5:1 and piece contrast ≥ 2.35:1 — checked against **every**
piece theme, raster sprite sets included via their sampled `swatch` (ink / body /
glow). That validation lives in `client/src/themes/boards.ts` and runs at module
load, so a clashing or invisible pairing fails the test suite instead of shipping.

| Source | Principle taken |
|--------|-----------------|
| [Radix Colors — understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) | 12-step scale semantics; steps 11–12 are the text steps |
| [Radix Colors — composing a palette](https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette) | Tint neutrals to the accent hue; saturated backgrounds clash with colourful UI |
| [shadcn/ui — theming](https://ui.shadcn.com/docs/theming) | Semantic token pairs (`background`/`foreground`, `primary`/`primary-foreground`) instead of raw palette classes |
| [Material 3 — colour roles](https://m3.material.io/styles/color/roles) | Roles, not raw colours; accessible pairings with a 3:1 floor |
| [GitHub Primer — colour](https://primer.style/foundations/color) | Emphasis levels (`muted` / `emphasis`) instead of hand-picked shades |

Light site themes (`client/src/themes/siteTheme.ts`) keep the same family: deep
amber `primary`, cream text on solid amber, and darker `danger`/`success` values
that read on a light surface.

### Spacing (4px grid)

| Token | Value | Use |
|-------|-------|-----|
| `--spacing-page` / `--spacing-page-sm` | `1rem` / `1.5rem` | Page gutters below/above 640px (`.ui-page`) |
| `--spacing-card-sm` | `1rem` | Compact card padding (`.ui-card-soft`) |
| `--spacing-card` | `1.25rem` | Default card padding (`.ui-card`) |
| `--spacing-card-lg` | `1.75rem` | Hero / primary section padding |
| `--spacing-control-sm` | `2rem` | Compact control height |
| `--spacing-control` | `2.5rem` | Default control height (buttons, inputs) |
| `--spacing-touch` | `2.75rem` | Primary touch CTA minimum (WCAG/Fitts) |

Utility steps stay on the 4px scale (`1, 2, 3, 4, 5, 6, 8, 12`). No arbitrary spacing values (`p-[13px]`) — pick a token or an existing step.

### Radius

| Token | Value | Use |
|-------|-------|-----|
| `--radius-control` | `0.6rem` | Buttons, inputs, choices, nested soft cards, chips are `rounded-full` |
| `--radius-card` | `0.9rem` | Cards, list panels, theme cards |
| `--radius-panel` | `1.25rem` | Page-level panels, modals, hero frames |
| `--radius-board` | `1.1rem` | Chess board frame and board snapshots |
| `rounded-full` | — | Pills, avatars, status dots |

Arbitrary radii (`rounded-[18px]`, `rounded-[1.75rem]`) are not allowed in new code.

### Borders

- **One weight:** `1px`. Use `border` + `border-border`.
- **Semantic borders:** state colours may replace the hairline (`border-danger/30`, `border-gold/25`, `border-primary/40`) but never for decoration.
- **No `border-white/10` or `border-surface-hover`**; both were removed in favour of `--color-border`.
- **Dividers** inside a card use `border-t border-border` with `pt-*`, matching the audit normalisation.

### Typography

| Token / utility | Size | Use |
|-----------------|------|-----|
| `text-eyebrow` | 0.7rem, 0.18em tracking, 1.25 leading | Uppercase section labels (Latin only; see consultation) |
| `text-micro` | 0.6875rem (11px) | Chips, dense metadata, tabular labels |
| `text-xs` | 0.75rem | Secondary labels, hints |
| `text-sm` | 0.875rem | Default UI copy and button labels |
| `text-base` | 1rem | Long-form reading copy, mobile inputs |
| `text-lg` … `text-4xl` | standard steps | Headings |
| `font-display` | Chakra Petch | Brand moments, numbers, English headings ≥20px |
| `font-body` | IBM Plex Sans Thai | Everything else |

- `tracking-eyebrow` (0.18em) replaces the 78 scattered `tracking-[0.18em]` values.
- Thai headings get `line-height: 1.35` and `word-break: keep-all` globally; never tighten Thai leading.
- 9-10px arbitrary sizes are now limited to board coordinates, eval-bar labels, and compact analysis strips.

### Elevation

| Token | Use |
|-------|-----|
| `shadow-raised` | Hovered/floating info cards |
| `shadow-panel` | Sticky sidebars and primary panels |
| `shadow-overlay` | Modals and dialogs |
| flat (default) | Standard cards and pages; the cloth surface does the work |

## Component recipes

All primitives live in `@layer components` in `index.css`. Utilities still win when a dense view genuinely needs to override, but the default should carry the design.

| Class | Contract |
|-------|----------|
| `.ui-card` | Surface, 1px border, `--radius-card`, default `--spacing-card` padding. Add `p-0` when the card is a flush list. |
| `.ui-card-soft` | Nested card: control radius, translucent surface, compact padding. |
| `.ui-page` | Centered `max-w-6xl` shell with 16/24px gutters. Use on every top-level page and the header's inner row. |
| `.ui-btn-secondary` | Default button: 40px min-height, `--radius-control`, hairline border, hover lift. Existing size utilities (`h-8`, `px-3`, `text-xs`) still tighten dense toolbars. |
| `.ui-btn-primary` | Green-tinted outline action (secondary emphasis). |
| `.ui-btn-accent` / `.button-accent-contrast` | Amber filled CTA — play/confirm only. |
| `.ui-btn-solid` / `.button-primary-contrast` | Green filled action for non-amber primary actions. |
| `.ui-btn-danger` | Outlined destructive action. |
| `.ui-icon-btn` | 40px square icon-only control; pair with an `aria-label`. |
| `.ui-input` | Full-width field: 16px mobile / 15px desktop, control radius, focus border, `aria-invalid` danger border, disabled state. Works for `<input>`, `<select>` and `<textarea>`. |
| `.ui-label` | Block field label above an input. |
| `.ui-checkbox` | Native checkbox at 16px with primary accent. |
| `.ui-chip` / `.ui-chip-accent` | Pill metadata; accent variant for selected/live status. |
| `.ui-choice` / `.ui-choice-selected` | Choice tile for settings and time presets. |
| `.ui-scrim` | Modal backdrop veil (warm translucent, never pure black). |
| `.ui-eyebrow` / `.ui-title` / `.ui-body` | Section label, heading and supporting copy roles. |

### Rules of thumb

1. **Spacing is grouped, not scattered.** Inner padding uses the card token; gaps between siblings use `gap-2`/`gap-3`; sections use `gap-6`-`gap-14`.
2. **Borders signal structure, not decoration.** If two adjacent surfaces already contrast, skip the border.
3. **One primary action.** Amber is reserved for the next action the player should take.
4. **Hit targets.** Anything clickable is at least 40px tall; primary CTAs reach 44px (`min-h-touch` / `min-h-11`).
5. **Focus ring.** Global `:focus-visible` draws a 2px primary-light outline with 4px soft halo. Never override it with `outline-none`; inputs get the same ring via `.ui-input:focus-visible`.

## Audit findings (December 2026) and what changed

Measured across `client/src/**/*.tsx` before this pass:

| Area | Finding | Resolution |
|------|---------|------------|
| Borders | 412 `border-surface-hover*` usages across 9 opacity stops (30-100%) | Replaced with one `--color-border` token (`border-border`). Semantic status borders remain. |
| Radii | 21 distinct corner values: `rounded-lg` 158, `rounded-xl` 145, `rounded-2xl` 59, `rounded-md` 21, plus arbitrary `[0.6rem]`, `[0.9rem]`, `[18px]`, `[22px]`, `[24px]`, `[1.75rem]`, `[2rem]` | Collapsed to `--radius-control`, `--radius-card`, `--radius-panel`, `--radius-board`. |
| Inputs | 5 recipes across 22 form controls: `rounded-lg px-3 py-2 text-sm`, `rounded-xl px-4 py-3`, and three different focus treatments (`focus:border-primary`, `focus:border-accent`, `focus:ring-primary/50`) | Migrated every text/select/textarea to `.ui-input`; checkboxes to `.ui-checkbox`; removed custom focus rings. |
| Focus | Global `:focus-visible` declared three times with 2px vs 3px outlines, mismatched offsets, and `border-radius: 4px` that reshaped focused pills | One focus contract; element radius is never touched. |
| Buttons | `.ui-btn-secondary` had no height/padding; 72 call sites set their own (from ~26px `px-2 py-1` to 48px `px-5 py-3`); CTAs used 6 different radii | Shared base with 40px minimum height, control radius, centered label and disabled/active states. Removed ad-hoc radii from CTA buttons. |
| Cards | `.ui-card` fixed radius (0.9rem) was overridden by `rounded-2xl`, `rounded-3xl` and `rounded-[1.75rem]`; no default padding | `.ui-card` now owns radius, border, background and padding; panels use `rounded-panel`. |
| Typography | 52 `text-[11px]`, 46 `text-[0.7rem]`, 33 `text-[10px]`, 78 `tracking-[0.18em]`, plus `[9px]`, `[12px]`, `[13px]`, `[15px]` | Added `text-micro`, `text-eyebrow`, `tracking-eyebrow`; normalised 15px reading copy to `text-base`. Dense 9-10px glyphs retained where the canvas demands them. |
| Shadows | 20+ arbitrary shadows, including a repeated `0 26px 70px` panel shadow | Added `shadow-raised`, `shadow-panel`, `shadow-overlay`; replaced the repeated arbitrary values. |
| Modals | Two backdrops (`bg-black/60` and a hand-rolled oklch) and two panel radii | Unified on `.ui-scrim` + `ui-card rounded-panel shadow-overlay`. |
| Chips | Repeated pill markup with mixed padding (0.5-1px), text sizes and borders | Introduced `.ui-chip` / `.ui-chip-accent`; migrated the repeated patterns. |
| Page shell | Header, footer and pages mixed `max-w-6xl px-4 sm:px-6` with inline duplicates | `.ui-page` used by the header and home page; other pages keep their narrower reading widths by design. |

Known deliberate exceptions: `ShareCardExportCanvas` uses a fixed export palette; `GameReviewReport` and `Clock` use analysis/board-theme-specific colours; board coordinates and eval labels stay below 11px.

## Consultation: typography and icon changes that would alter the design system

These are the decisions that would move the brand, so they are proposed rather than applied. ADR 0002 currently locks the type pairing and the Bia stroke.

### Typography

Current lock: **Chakra Petch** (display) + **IBM Plex Sans Thai** (body/UI).

Observed issues:
- Uppercase + 0.18em tracking is applied to translated Thai labels. Thai has no uppercase, and letter-spacing splits vowel/tone clusters visually.
- Heading tracking is `-0.02em` globally; acceptable for Latin, but Thai headings should stay at neutral tracking (the `:lang(th)` rule already raises line-height).
- Chakra Petch's Latin is used for digits and brand moments; body text is already fully IBM Plex Sans Thai.

Options:

| Option | Change | Trade-off | Recommendation |
|--------|--------|-----------|----------------|
| **A. Keep and codify** | Keep the current pair; add `.ui-eyebrow` guards (`:lang(th)` drops uppercase/tracking), formalise the ramp, use tabular numerals for clocks/evals | Zero brand change; Thai labels read better | **Accepted** — Thai eyebrow guard applied; use Tailwind's `tabular-nums` on clocks and evaluation scores |
| **B. One family** | Use IBM Plex Sans Thai for display too; drop Chakra Petch | Smaller font payload, simpler system; loses the angular Makruk personality and changes ADR 0002 | Only if performance budget requires it |
| **C. Looped body** | Swap body to IBM Plex Sans Thai Looped, keep Chakra Petch display | Many Thai readers prefer looped glyphs for body text; adds a weight set | Worth a small A/B test on lesson content |
| **D. New display face** | Introduce a Thai display typeface (serif/metal) | Strongest brand shift; requires an ADR revision and artwork review | Not now |

A `:lang(th)` override for `.ui-eyebrow` (no letter-spacing or uppercase) is now in `index.css`. Clocks and the evaluation bar already use `tabular-nums`; apply it to any new numeric display.

### Icons

Two families are shipped today:

1. **Bia chrome icons** (`MakrukChromeIcon`, viewBox 80, stroke 80/18 = 4.44 → 1/18 of viewBox). Brand chrome per ADR 0002.
2. **Lucide** (`ReviewOrnaments` move-classification glyphs, added in #490). Current call passes `strokeWidth=2.25` on 24px viewBox (≈1/10.7), visibly heavier than Bia chrome and heavier than Lucide's own 2px default.

Options:

| Option | Change | Trade-off | Recommendation |
|--------|--------|-----------|----------------|
| **A. Bia everywhere** | Redraw every utility glyph at the 1/18 ratio | Maximum family cohesion; at 16px the stroke is ≈0.9px, hurting legibility | Not recommended |
| **B. Hybrid rule** | Bia for brand/chrome (nav, empty states, guides, game state); Lucide for dense/utility glyphs (analysis, chevrons, close, copy, clock) | Cohesive and legible; needs a written boundary | **Accepted** — stroke standard applied |
| **C. Lucide everywhere** | Retire Bia chrome | Lowest maintenance; drops the ADR 0002 identity cue | No |

Applied for B:
- `ClassificationIcon` now defaults to `strokeWidth = 2` (16-20px icons) and uses `1.75` for the larger badge/board glyphs; board annotations no longer pass `2.4`.
- Icon sizes: **16 (inline) / 20 (controls) / 24 (nav & headers)**.

Still to follow when touching those controls:
- Keep icon-only controls on `.ui-icon-btn` (40px square) and always pair with an `aria-label`.
- Never mix a Bia icon and a Lucide icon inside the same control or row of controls.

Both consultations are additive; none of the changes applied above depend on them.

## Theme surfaces and elevation (January 2027)

Changing the site colour used to break the page: cards and the canvas sat one
shade apart with invisible hairlines, the board tray cast a black halo, borders
flashed dark on first paint, and mixed radii (`rounded-xl`, `rounded-2xl`,
`rounded-panel`) made the same row of boxes look hand-cut. This pass rebuilds
the light themes as a proper surface ladder and puts every box on one ladder of
tokens.

### What other sites do

| Source | Principle taken | Where it landed |
|--------|-----------------|-----------------|
| [Radix Colors — understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) | 12 steps: 1–2 canvas, 3–5 component fills, 6–8 borders, 9–10 solid, 11–12 text | `buildLightPalette` — canvas = preset, cards = near-white, sunken wells, hairline/strong border pair |
| [Material 3 — surface containers](https://m3.material.io/styles/color/roles) | Containers are a tone ladder, not one flat colour: background vs container vs container-high | `--color-surface`, `--color-surface-sunken`, `--color-surface-alt`, `--color-surface-hover` |
| [Sable — elevation](https://www.sableui.com/elevation), [Northbridge — borders & elevation](https://brand.northbridgelogic.com/elevation), [Björk UI — surfaces](https://ui.isaiahbjork.com/docs/design-skill) | Shadows are cast in the theme's ink, never black; vertical offset only with negative spread; one shadow per level; a card usually wants a hairline + top highlight, not a shadow; hover moves fill and border, never the shadow | `html[data-site-tone='light']` shadow ladder (`rgb(74 54 28 / …)`), `--highlight-top`, `.ui-tile` hover |
| Stripe's measured shadows (navy-tinted, per the sources above) | A neutral shadow on a coloured page reads as dirt | Warm ink tint on every light-theme shadow |
| [shadcn/ui — theming](https://ui.shadcn.com/docs/theming) | Semantic pairs (`on-action` on `accent`) instead of raw palette classes | `.ui-btn-accent` now paints `--color-on-action`; cream text on amber clears 4.5:1 |
| chess.com / lichess chrome conventions | One control height and one radius in the top bar; a single amber CTA per view; nav state expressed as a filled pill, not a floating underline | Header: every control is 40px tall on `--radius-control`; the board tray is the only elevated object in the hero |

### Light surface ladder

`buildLightPalette(surface)` keeps the preset swatch as the page canvas and
derives the rest from the same hue (floors enforced in
`client/src/test/siteTheme.test.ts`):

| Role | Mix | Use |
|------|-----|-----|
| `--color-surface` | preset swatch | Page canvas, hero background |
| `--color-surface-alt` | canvas → white 78% | Cards, header, board tray, tiles |
| `--color-surface-sunken` | canvas → line ink 5% | Wells (piece icons, thumbnails, recessed bars) |
| `--color-surface-hover` | canvas → line ink 11% | Hover fill on canvas-level controls |
| `--color-border` | canvas → line ink 24% | Hairline (≥ 1.3:1 on canvas, ≥ 1.6:1 on cards) |
| `--color-border-strong` | canvas → line ink 40% | Hover / selected edge |
| `--color-accent` / `--color-accent-hover` | `#9c5d0d` / `#874f0a` | Filled CTA and its hover (cream text ≥ 4.5:1 on both) |
| `--color-on-action` | `#fff8ec` | Text/icons on any solid action |

`client/public/theme-boot.js` mirrors this table verbatim so the pre-paint
palette equals the one React applies; `themeBoot.test.ts` compares the two
variable by variable for every preset and for a custom colour.

### Elevation ladder

| Token | Dark (cloth) | Light tones |
|-------|--------------|-------------|
| `--highlight-top` | `inset 0 1px 0 oklch(1 0 0 / .06)` | `inset 0 1px 0 rgb(255 255 255 / .85)` |
| `--shadow-raised` | existing dark ladder | `0 1px 2px` + `0 8px 20px -12px` warm ink |
| `--shadow-panel` | existing dark ladder | `0 2px 4px` + `0 20px 44px -22px` warm ink |
| `--shadow-overlay` | existing dark ladder | `0 6px 16px -6px` + `0 28px 64px -24px` warm ink |
| `--shadow-board` | `0 2px 4px` + `0 18px 44px -16px` dark ink | three warm-ink layers, `-10px`/`-30px` spread |

Rules:
- Cards use a hairline plus `--highlight-top`. Shadows belong to floating UI
  and to the board tray only.
- The board tray is `.home-demo-frame`: `1px` border, `--radius-frame`
  (concentric with `--radius-board` + its 12px padding), `--shadow-board`.
- Hover changes fill and border; it never changes elevation.
- No `rgba(0, 0, 0, …)` shadows in light themes. `siteTheme.test.ts` greps for
  both the tray recipe and the light shadow ladder.

### One radius ladder

`rounded-lg` (0.5rem), `rounded-xl` (0.75rem) and `rounded-2xl` (1rem) were
still in 272 places across `client/src/components` and `client/src/routes`,
so the same row of boxes could show three corner sizes. All of them now map to
the ladder:

| Was | Now | Use |
|-----|-----|-----|
| `rounded-lg` | `rounded-control` (0.6rem) | Controls, wells, nested soft cards |
| `rounded-xl`, `rounded-2xl` | `rounded-card` (0.9rem) | Cards, tiles, menus, previews |
| `rounded-panel` (1.25rem) | unchanged | Modals, popovers, page-level panels |
| — | `rounded-frame` (1.85rem) | Board tray only |

New recipes: `.ui-tile` (a card that is itself the control: ways row, lesson
rows, progress tiles, theme cards — hairline, highlight, hover fill + border)
and `.ui-well` (recessed piece/thumbnail tile, `--color-surface-sunken`).
Light themes render piece artwork in the wells with dark ink
(`getSiteThemeTone(...) === 'light'`), so a white piece never sits on white
paper.

### Backdrop rules

- `pieces` is a watermark motif, not confetti: five large pieces pinned to the
  page margins, 8% opacity (7% + `multiply` on light), slow 34–46s drift, and a
  radial mask that clears the centre column so nothing drifts behind copy,
  cards or the board.
- `grid` stays masked to the page edges; `glow` drops to 0.3 opacity on light
  tones.
- All three keep `prefers-reduced-motion` off.
