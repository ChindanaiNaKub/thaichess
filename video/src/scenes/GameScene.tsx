import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COPY, type Lang } from "../copy";
import {
  MakrukBoard,
  type BoardHighlight,
  type BoardPieceView,
} from "../components/MakrukBoard";
import { DEMO_FRAMES, DEMO_PLIES, type DemoPieceType } from "../data/demoLine";
import { useFormat } from "../layout";
import { CLAMP, EASE_GLIDE, EASE_OUT } from "../motion";
import { colors, fonts } from "../theme";

type Props = { lang: Lang; duration: number };

const PLY_START = 10;
const PLY_INTERVAL = 11;
const MOVE_DURATION = 9;
const PLIES = DEMO_PLIES.slice(0, 10);

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

export const GameScene = ({ lang, duration }: Props) => {
  const frame = useCurrentFrame();
  const { vertical } = useFormat();
  const copy = COPY[lang];

  const boardSize = vertical ? 860 : 660;
  const sceneOpacity =
    interpolate(frame, [0, 8], [0, 1], CLAMP) *
    interpolate(frame, [duration - 7, duration - 1], [1, 0], CLAMP);

  const t = frame - PLY_START;
  const plyIndex =
    t < 0 ? -1 : Math.min(PLIES.length - 1, Math.floor(t / PLY_INTERVAL));
  const localT = t < 0 ? 0 : t - plyIndex * PLY_INTERVAL;
  const progress =
    plyIndex < 0 ? 0 : Math.min(1, Math.max(0, localT / MOVE_DURATION));
  const eased = EASE_GLIDE(progress);

  const basePieces = DEMO_FRAMES[Math.max(0, plyIndex)];
  const ply = plyIndex >= 0 ? PLIES[plyIndex] : null;
  const prevPly = plyIndex > 0 ? PLIES[plyIndex - 1] : null;

  const views: BoardPieceView[] = [];
  for (const piece of basePieces) {
    if (piece.captured) continue;
    let row = piece.row;
    let col = piece.col;
    let opacity = 1;
    let scale = 1;
    let type: DemoPieceType = piece.type;

    if (ply && piece.row === ply.from.row && piece.col === ply.from.col) {
      row = lerp(ply.from.row, ply.to.row, eased);
      col = lerp(ply.from.col, ply.to.col, eased);
      scale = 1 + 0.05 * Math.sin(Math.PI * progress);
      if (ply.promotedType && progress > 0.55) type = ply.promotedType;
    } else if (
      ply &&
      ply.capturedType &&
      piece.row === ply.to.row &&
      piece.col === ply.to.col
    ) {
      const fade = Math.min(1, Math.max(0, (progress - 0.35) / 0.65));
      opacity = 1 - fade;
      scale = 1 - 0.08 * fade;
    }

    views.push({
      id: piece.id,
      type,
      color: piece.color,
      row,
      col,
      opacity,
      scale,
    });
  }

  const highlights: BoardHighlight[] = [];
  if (ply) {
    const fadeIn = interpolate(localT, [0, 3], [0, 1], CLAMP);
    const hold = 0.9;
    highlights.push(
      { row: ply.from.row, col: ply.from.col, opacity: fadeIn * hold },
      { row: ply.to.row, col: ply.to.col, opacity: fadeIn * hold },
    );
    if (prevPly && fadeIn < 1) {
      highlights.push(
        { row: prevPly.from.row, col: prevPly.from.col, opacity: (1 - fadeIn) * hold },
        { row: prevPly.to.row, col: prevPly.to.col, opacity: (1 - fadeIn) * hold },
      );
    }
  }

  const board = (
    <div
      style={{
        opacity: interpolate(frame, [0, 12], [0, 1], CLAMP),
        scale: interpolate(frame, [0, 20], [0.96, 1], {
          ...CLAMP,
          easing: EASE_OUT,
        }),
        translate: interpolate(frame, [0, 20], ["0px 24px", "0px 0px"], {
          ...CLAMP,
          easing: EASE_OUT,
        }),
      }}
    >
      <MakrukBoard
        size={boardSize}
        pieces={views}
        highlights={highlights}
        lang={lang}
        glow={interpolate(
          frame,
          [0, 20, duration],
          [0, 0.9, 0.7],
          CLAMP,
        )}
      />
    </div>
  );

  const titleSize = vertical ? (lang === "th" ? 64 : 70) : lang === "th" ? 70 : 80;

  return (
    <AbsoluteFill style={{ opacity: sceneOpacity }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          alignItems: "center",
          justifyContent: "center",
          padding: vertical ? "150px 72px 0" : "0 110px",
          gap: vertical ? 64 : 96,
        }}
      >
        {board}

        <div
          style={{
            flex: vertical ? "none" : 1,
            minWidth: 0,
            maxWidth: vertical ? 936 : 900,
            display: "flex",
            flexDirection: "column",
            alignItems: vertical ? "center" : "flex-start",
            textAlign: vertical ? "center" : "left",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              opacity: interpolate(frame, [4, 16], [0, 1], CLAMP),
              fontFamily: fonts.body,
              fontWeight: 600,
              fontSize: 32,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: colors.playAmberText,
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: colors.playAmber,
              }}
            />
            {copy.gameEyebrow}
          </div>

          <h2
            style={{
              margin: 0,
              marginTop: 24,
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: titleSize,
              lineHeight: lang === "th" ? 1.32 : 1.1,
              letterSpacing: "-0.02em",
              color: colors.textBright,
              opacity: interpolate(frame, [8, 22], [0, 1], CLAMP),
              translate: interpolate(frame, [8, 26], ["0px 26px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.gameTitleLine1}
            <br />
            {copy.gameTitleLine2}
          </h2>

          <p
            style={{
              margin: 0,
              marginTop: vertical ? 26 : 28,
              fontFamily: fonts.body,
              fontWeight: 400,
              fontSize: vertical ? 40 : 42,
              lineHeight: 1.55,
              textWrap: "balance",
              color: colors.textBody,
              opacity: interpolate(frame, [16, 30], [0, 1], CLAMP),
              translate: interpolate(frame, [16, 32], ["0px 18px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.gameBody}
          </p>
        </div>
      </div>
    </AbsoluteFill>
  );
};
