// Brand tokens mirrored from client/DESIGN.md and client/src/index.css.
export const colors = {
  clothDusk: "oklch(0.22 0.015 65)",
  clothDeeper: "oklch(0.19 0.015 65)",
  clothLift: "oklch(0.26 0.015 65)",
  playAmber: "oklch(0.70 0.14 70)",
  playAmberHover: "oklch(0.72 0.15 75)",
  playAmberText: "oklch(0.78 0.13 75)",
  stateGold: "oklch(0.74 0.09 85)",
  stateGoldSoft: "oklch(0.74 0.09 85 / 0.55)",
  lacquerGreen: "oklch(0.58 0.16 135)",
  lacquerGreenLight: "oklch(0.66 0.18 135)",
  textBody: "oklch(0.76 0.015 65)",
  textBright: "oklch(0.90 0.01 65)",
  textDim: "oklch(0.68 0.015 65)",
  border: "oklch(0.30 0.014 65)",
  borderStrong: "oklch(0.38 0.016 65)",
  // Classic Wood board theme (default board in client/src/themes/boards.ts)
  boardBase: "#d0b285",
  boardGrid: "#8c6b42",
  boardCoordinate: "#0c0905",
  boardLastMove: "#d9b15a",
  brandMark: "#d58d25",
} as const;

export const fonts = {
  display: '"Chakra Petch", "IBM Plex Sans Thai", sans-serif',
  body: '"IBM Plex Sans Thai", "Noto Sans Thai", system-ui, sans-serif',
} as const;

export const feltNoise =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export const boardSurfaceBackground = [
  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.05) 12%, transparent 24%, rgba(123,92,54,0.07) 38%, transparent 52%, rgba(255,255,255,0.04) 68%, transparent 100%)",
  "linear-gradient(180deg, rgba(255,255,255,0.12), transparent 16%, transparent 82%, rgba(77,52,24,0.08))",
  colors.boardBase,
].join(", ");
