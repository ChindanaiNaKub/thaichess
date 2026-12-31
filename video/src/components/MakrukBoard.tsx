import type { CSSProperties } from "react";
import { boardSurfaceBackground, colors, fonts } from "../theme";
import type { Lang } from "../copy";
import { Piece, type PieceColor } from "./Piece";
import type { DemoPieceType } from "../data/pieces";

export type BoardPieceView = {
  id: string;
  type: DemoPieceType;
  color: PieceColor;
  row: number;
  col: number;
  opacity?: number;
  scale?: number;
  dy?: number;
};

export type BoardHighlight = {
  row: number;
  col: number;
  opacity: number;
};

type Props = {
  size: number;
  pieces: BoardPieceView[];
  highlights?: BoardHighlight[];
  squareOpacity?: (row: number, col: number) => number;
  lang: Lang;
  glow?: number;
  style?: CSSProperties;
};

const THAI_FILES = ["ก", "ข", "ค", "ง", "จ", "ฉ", "ช", "ญ"] as const;
const EN_FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

function place(row: number, col: number, dy = 0): string {
  const y = `calc(${(7 - row) * 100}% + ${dy}px)`;
  return `${col * 100}% ${y}`;
}

export const MakrukBoard = ({
  size,
  pieces,
  highlights = [],
  squareOpacity,
  lang,
  glow = 0,
  style,
}: Props) => {
  const files = lang === "th" ? THAI_FILES : EN_FILES;
  const coordSize = Math.max(12, Math.round(size * 0.024));
  const radius = Math.round(size * 0.034);
  const squares: React.ReactNode[] = [];

  for (let displayRow = 0; displayRow < 8; displayRow += 1) {
    for (let displayCol = 0; displayCol < 8; displayCol += 1) {
      const row = 7 - displayRow;
      const col = displayCol;
      const opacity = squareOpacity ? squareOpacity(row, col) : 1;
      squares.push(
        <div
          key={`${row}-${col}`}
          style={{
            position: "absolute",
            left: `${displayCol * 12.5}%`,
            top: `${displayRow * 12.5}%`,
            width: "12.5%",
            height: "12.5%",
            opacity,
            boxShadow: `inset 0 0 0 1px ${colors.boardGrid}`,
          }}
        >
          {displayCol === 0 && (
            <span
              style={{
                position: "absolute",
                top: "3%",
                left: "9%",
                fontFamily: fonts.body,
                fontWeight: 600,
                fontSize: coordSize,
                lineHeight: 1,
                color: colors.boardCoordinate,
                opacity: 0.72,
              }}
            >
              {row + 1}
            </span>
          )}
          {displayRow === 7 && (
            <span
              style={{
                position: "absolute",
                bottom: "3%",
                right: "9%",
                fontFamily: fonts.body,
                fontWeight: 600,
                fontSize: coordSize,
                lineHeight: 1,
                color: colors.boardCoordinate,
                opacity: 0.72,
              }}
            >
              {files[col]}
            </span>
          )}
        </div>,
      );
    }
  }

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: radius,
        overflow: "hidden",
        background: boardSurfaceBackground,
        boxShadow: `inset 0 0 0 1px ${colors.boardGrid}, 0 28px 70px oklch(0.08 0.02 65 / 0.45), 0 10px 24px oklch(0.08 0.02 65 / 0.35)`,
        ...style,
      }}
    >
      {squares}

      {highlights.map((h, index) => (
        <div
          key={`hl-${index}-${h.row}-${h.col}`}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "12.5%",
            height: "12.5%",
            translate: place(h.row, h.col),
            opacity: h.opacity,
            borderRadius: radius * 0.28,
            background: `linear-gradient(180deg, rgba(255,255,255,0.22), transparent 46%), ${colors.boardLastMove}`,
            boxShadow: `inset 0 0 0 2px ${colors.stateGoldSoft}`,
          }}
        />
      ))}

      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {pieces.map((piece) => (
          <div
            key={piece.id}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "12.5%",
              height: "12.5%",
              translate: place(piece.row, piece.col, piece.dy ?? 0),
              opacity: piece.opacity ?? 1,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: "10%",
                scale: piece.scale ?? 1,
                filter: "drop-shadow(0 5px 8px rgba(0, 0, 0, 0.18))",
              }}
            >
              <Piece type={piece.type} color={piece.color} />
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: radius,
          background:
            "radial-gradient(110% 80% at 50% 0%, oklch(0.86 0.10 85 / 0.18), transparent 62%)",
          opacity: glow,
        }}
      />
    </div>
  );
};
