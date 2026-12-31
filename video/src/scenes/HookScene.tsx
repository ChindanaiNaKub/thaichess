import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COPY, type Lang } from "../copy";
import { MakrukBoard } from "../components/MakrukBoard";
import { DEMO_FRAMES } from "../data/demoLine";
import { useFormat } from "../layout";
import { CLAMP, EASE_OUT } from "../motion";
import { colors, fonts } from "../theme";

type Props = { lang: Lang; duration: number };

export const HookScene = ({ lang, duration }: Props) => {
  const frame = useCurrentFrame();
  const { vertical } = useFormat();
  const copy = COPY[lang];
  const thaiLeading = lang === "th" ? 1.34 : 1.02;
  const boardSize = vertical ? 780 : 640;
  const initialPieces = DEMO_FRAMES[0];

  const sceneOpacity =
    interpolate(frame, [0, 8], [0, 1], CLAMP) *
    interpolate(frame, [duration - 7, duration - 1], [1, 0], CLAMP);

  const pieces = initialPieces.map((piece) => {
    const order = (7 - piece.row) * 8 + piece.col;
    const delay = 9 + order * 0.16;
    const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
      ...CLAMP,
      easing: EASE_OUT,
    });
    return {
      id: piece.id,
      type: piece.type,
      color: piece.color,
      row: piece.row,
      col: piece.col,
      opacity: appear,
      scale: interpolate(appear, [0, 1], [0.8, 1]),
      dy: interpolate(appear, [0, 1], [-34, 0]),
    };
  });

  const squareOpacity = (row: number, col: number) => {
    const delay = 2 + (7 - row + col) * 0.55;
    return interpolate(frame, [delay, delay + 10], [0, 1], {
      ...CLAMP,
      easing: EASE_OUT,
    });
  };

  const board = (
    <div
      style={{
        opacity: interpolate(frame, [0, 12], [0, 1], CLAMP),
        scale: interpolate(frame, [0, 22], [0.94, 1], {
          ...CLAMP,
          easing: EASE_OUT,
        }),
        translate: interpolate(frame, [0, 22], ["0px 26px", "0px 0px"], {
          ...CLAMP,
          easing: EASE_OUT,
        }),
      }}
    >
      <MakrukBoard
        size={boardSize}
        pieces={pieces}
        squareOpacity={squareOpacity}
        lang={lang}
        glow={interpolate(frame, [10, 34, duration], [0, 1, 0.8], CLAMP)}
      />
    </div>
  );

  return (
    <AbsoluteFill style={{ opacity: sceneOpacity }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: vertical ? "column" : "row",
          alignItems: "center",
          justifyContent: vertical ? "flex-start" : "center",
          padding: vertical ? "215px 72px 0" : "0 120px",
          gap: vertical ? 56 : 80,
        }}
      >
        {vertical && board}

        <div
          style={{
            flex: vertical ? "none" : 1,
            minWidth: 0,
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
              translate: interpolate(frame, [4, 18], ["0px 14px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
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
            {copy.heroEyebrow}
          </div>

          <h1
            style={{
              margin: 0,
              marginTop: vertical ? 26 : 24,
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: vertical ? 104 : 126,
              lineHeight: thaiLeading,
              letterSpacing: "-0.02em",
              color: colors.textBright,
              opacity: interpolate(frame, [8, 22], [0, 1], CLAMP),
              translate: interpolate(frame, [8, 26], ["0px 30px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.heroLine1}
          </h1>

          <div
            style={{
              marginTop: vertical ? 6 : 2,
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: vertical ? 72 : 82,
              lineHeight: lang === "th" ? 1.36 : 1.12,
              letterSpacing: "-0.02em",
              color: colors.textBright,
              opacity: interpolate(frame, [13, 27], [0, 1], CLAMP),
              translate: interpolate(frame, [13, 31], ["0px 26px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.heroLine2a}
            <span style={{ color: colors.playAmberText }}>{copy.heroLine2b}</span>
          </div>

          <p
            style={{
              margin: 0,
              marginTop: vertical ? 28 : 26,
              fontFamily: fonts.body,
              fontWeight: 500,
              fontSize: vertical ? 42 : 42,
              lineHeight: 1.5,
              textWrap: "balance",
              color: colors.textBody,
              opacity: interpolate(frame, [20, 34], [0, 1], CLAMP),
              translate: interpolate(frame, [20, 36], ["0px 18px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.heroSub}
          </p>

          <div
            style={{
              marginTop: vertical ? 26 : 24,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 24px",
              borderRadius: 999,
              border: `1px solid ${colors.border}`,
              backgroundColor: "oklch(0.19 0.015 65 / 0.72)",
              fontFamily: fonts.body,
              fontWeight: 600,
              fontSize: vertical ? 32 : 34,
              lineHeight: 1.4,
              color: colors.textBody,
              opacity: interpolate(frame, [27, 40], [0, 1], CLAMP),
              translate: interpolate(frame, [27, 43], ["0px 14px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: colors.playAmber,
              }}
            />
            {copy.heroCaption}
          </div>
        </div>

        {!vertical && board}
      </div>
    </AbsoluteFill>
  );
};
