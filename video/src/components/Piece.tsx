import { useId, type CSSProperties } from "react";
import { PIECE_ASSETS, type DemoPieceType } from "../data/pieces";

export type PieceColor = "white" | "black";

type Palette = {
  fillTop: string;
  fillBase: string;
  fillBottom: string;
  stroke: string;
  shadow: string;
};

// classic-ivory-ink, the default piece theme in client/src/themes/pieces.ts.
const PALETTES: Record<PieceColor, Palette> = {
  white: {
    fillTop: "#faf2e4",
    fillBase: "#f2eadb",
    fillBottom: "#ddccb1",
    stroke: "#3b3026",
    shadow: "rgba(36, 24, 14, 0.38)",
  },
  black: {
    fillTop: "#393d45",
    fillBase: "#22252a",
    fillBottom: "#191b20",
    stroke: "#111111",
    shadow: "rgba(0, 0, 0, 0.18)",
  },
};

function colorizeTraditionalMarkup(
  markup: string,
  palette: Palette,
  fillId: string,
  strokeWidth: number,
) {
  return markup
    .replace(/fill="(#000000|#14110F|black|#F5F1E8|#F7F2E8|#F2EADB)"/gi, `fill="url(#${fillId})"`)
    .replace(
      /stroke="none"/gi,
      `stroke="${palette.stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round" stroke-opacity="0.96" paint-order="stroke fill"`,
    )
    .replace(/stroke="(#000000|#14110F|black|#333333|#2B2B2B|#111111|#5F5245)"/gi, `stroke="${palette.stroke}"`);
}

function pawnMarkup(palette: Palette, fillId: string, ringWidth: number) {
  return `
    <circle cx="180" cy="180" r="112" fill="url(#${fillId})" />
    <circle cx="180" cy="180" r="100" fill="none" stroke="${palette.stroke}" stroke-width="${ringWidth}" stroke-opacity="0.94" />
    <circle cx="180" cy="180" r="60" fill="none" stroke="${palette.stroke}" stroke-width="${ringWidth}" stroke-opacity="0.94" />
    <circle cx="180" cy="180" r="20" fill="${palette.stroke}" />
  `;
}

export const Piece = ({
  type,
  color,
  style,
}: {
  type: DemoPieceType;
  color: PieceColor;
  style?: CSSProperties;
}) => {
  const rawId = useId().replace(/[:]/g, "");
  const fillId = `piece-fill-${rawId}`;
  const filterId = `piece-shadow-${rawId}`;
  const palette = PALETTES[color];
  const strokeWidth = color === "white" ? 8.5 : 6.5;
  const ringWidth = color === "white" ? 20 : 16;
  const asset = PIECE_ASSETS[type] ?? PIECE_ASSETS.P;
  const markup =
    type === "P"
      ? pawnMarkup(palette, fillId, ringWidth)
      : colorizeTraditionalMarkup(asset.markup, palette, fillId, strokeWidth);
  const shadowDy = color === "white" ? 4.2 : 3.5;
  const shadowBlur = color === "white" ? 3.4 : 2.8;

  return (
    <svg
      viewBox={asset.viewBox}
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block", width: "100%", height: "100%", ...style }}
    >
      <defs>
        <linearGradient id={fillId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.fillTop} />
          <stop offset="22%" stopColor={palette.fillTop} />
          <stop offset="56%" stopColor={palette.fillBase} />
          <stop offset="100%" stopColor={palette.fillBottom} />
        </linearGradient>
        <filter id={filterId} x="-8%" y="-8%" width="116%" height="122%">
          <feDropShadow dx="0" dy={shadowDy} stdDeviation={shadowBlur} floodColor={palette.shadow} />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`} dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  );
};
