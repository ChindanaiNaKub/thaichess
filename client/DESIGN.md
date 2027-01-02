# Design System: ThaiChess

## Overview

**Creative North Star: "The Felt Table"**

**Key Characteristics:**
- Cloth-dark felt surfaces (never pure black; never chess.com wood as app chrome)
- Flat-by-default elevation; board and menus lift sparingly
- Tactile board-first: chrome recedes; pieces and board carry weight

## Colors

Warm, low-chroma dusk neutrals with a single amber play voice and a deliberately scarce gold state signal.

### Named Rules

**The Thai-First Stack Rule.** Always keep Thai-capable fallbacks in the body stack; do not ship Latin-only body fonts as the sole face.

**The Flat-By-Default Rule.** Surfaces rest flat. Shadows appear for board presence, open menus, drag, or focus — not for every card.

**The Soft-Corner Rule.** Prefer 0.6–0.9rem radii for chrome; reserve sharp 4px only for dense in-game chips (e.g. active move highlight).

## Motion

Motion on the homepage is limited to one showpiece: the self-playing hero board.

## Components

Tactile board-first: chrome is quiet; the board and pieces do the heavy lifting.

### Buttons

- **Focus:** Lacquer Green Light outline (2–3px) + soft halo; respect reduced motion.

### Chips

- Eyebrow-style uppercase tracking for rare status pills only.

### Cards / Containers

- **Background:** Translucent Cloth Deeper / Cloth Dusk mixes — not opaque white cards.
- **Shadow Strategy:** Flat-by-default; see Elevation.

### Inputs / Fields

- **Focus:** Same Lacquer Green Light focus-visible system as buttons.

### Navigation

- Desktop: text links; active = Lacquer Green + 2px underline bar.
- Mobile: stacked secondary buttons; active gets primary border/wash.

### Signature: Makruk Board & Pieces

- Selected / last-move / check / premove use restrained overlays; check pulses State Gold (honors reduced motion).
- Pieces: grab cursor, subtle lift on hover/select, stronger shadow while dragging; land animation is short and physical.

### Do:

- **Do** put Play Amber on start-game / matchmaking CTAs.
- **Do** let the board bleed or dominate play surfaces; chrome stays subordinate.

### Don't:

- **Don't** restyle the app shell as wood/stone to “look like chess sites.”
- **Don't** invent purple SaaS gradients or glow-heavy dashboard cards as the default look.
- **Don't** drop Thai font fallbacks from the body stack.
