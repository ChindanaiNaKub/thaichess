import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COPY, type Lang } from "../copy";
import { Piece } from "../components/Piece";
import { useFormat } from "../layout";
import { CLAMP, EASE_OUT } from "../motion";
import { colors, fonts } from "../theme";

type Props = { lang: Lang; duration: number };

const SolvedBadge = ({ label, progress }: { label: string; progress: number }) => (
  <div
    style={{
      position: "absolute",
      top: 24,
      right: 28,
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "8px 18px 8px 12px",
      borderRadius: 999,
      border: `1px solid ${colors.stateGoldSoft}`,
      backgroundColor: "oklch(0.74 0.09 85 / 0.12)",
      color: colors.stateGold,
      fontFamily: fonts.body,
      fontWeight: 700,
      fontSize: 30,
      lineHeight: 1.3,
      opacity: progress,
      scale: progress,
    }}
  >
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="14" stroke={colors.stateGold} strokeWidth="2.5" />
      <path
        d="M9.5 16.5 L14 21 L22.5 11.5"
        stroke={colors.stateGold}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    {label}
  </div>
);

export const WaysScene = ({ lang, duration }: Props) => {
  const frame = useCurrentFrame();
  const { vertical } = useFormat();
  const copy = COPY[lang];

  const sceneOpacity =
    interpolate(frame, [0, 8], [0, 1], CLAMP) *
    interpolate(frame, [duration - 7, duration - 1], [1, 0], CLAMP);

  const cardHeight = vertical ? 248 : 286;

  return (
    <AbsoluteFill style={{ opacity: sceneOpacity }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          padding: vertical ? "200px 72px 0" : "96px 120px 0",
        }}
      >
        <div
          style={{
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
              opacity: interpolate(frame, [2, 14], [0, 1], CLAMP),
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
            {copy.waysEyebrow}
          </div>
          <h2
            style={{
              margin: 0,
              marginTop: 18,
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: vertical ? 76 : 82,
              lineHeight: lang === "th" ? 1.32 : 1.08,
              letterSpacing: "-0.02em",
              color: colors.textBright,
              opacity: interpolate(frame, [5, 19], [0, 1], CLAMP),
              translate: interpolate(frame, [5, 23], ["0px 24px", "0px 0px"], {
                ...CLAMP,
                easing: EASE_OUT,
              }),
            }}
          >
            {copy.waysTitle}
          </h2>
        </div>

        <div
          style={{
            marginTop: vertical ? 44 : 44,
            display: "grid",
            gridTemplateColumns: vertical ? "1fr" : "1fr 1fr",
            gap: vertical ? 24 : 32,
          }}
        >
          {copy.ways.map((way, index) => {
            const start = 7 + index * 7;
            const enter = interpolate(frame, [start, start + 20], [0, 1], {
              ...CLAMP,
              easing: EASE_OUT,
            });
            const badgeProgress = way.solved
              ? interpolate(frame, [56, 72], [0, 1], {
                  ...CLAMP,
                  easing: EASE_OUT,
                })
              : 0;

            return (
              <div
                key={way.title}
                style={{
                  position: "relative",
                  height: cardHeight,
                  display: "flex",
                  alignItems: "center",
                  gap: vertical ? 28 : 32,
                  padding: vertical ? "0 32px" : "0 36px",
                  borderRadius: 26,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: "oklch(0.19 0.015 65 / 0.92)",
                  boxShadow:
                    "0 14px 34px oklch(0.08 0.02 65 / 0.24), inset 0 1px 0 oklch(0.34 0.015 65 / 0.45)",
                  opacity: enter,
                  translate: interpolate(
                    frame,
                    [start, start + 22],
                    ["0px 46px", "0px 0px"],
                    { ...CLAMP, easing: EASE_OUT },
                  ),
                  scale: interpolate(enter, [0, 1], [0.96, 1]),
                }}
              >
                <div
                  style={{
                    width: vertical ? 112 : 132,
                    height: vertical ? 112 : 132,
                    flexShrink: 0,
                    borderRadius: 24,
                    backgroundColor: colors.clothDusk,
                    border: `1px solid ${colors.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ width: "78%", height: "78%" }}>
                    <Piece type={way.piece} color="white" />
                  </div>
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: fonts.body,
                      fontWeight: 700,
                      fontSize: vertical ? 46 : 52,
                      lineHeight: lang === "th" ? 1.35 : 1.2,
                      letterSpacing: "-0.02em",
                      color: colors.textBright,
                    }}
                  >
                    {way.title}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: fonts.body,
                      fontWeight: 400,
                      fontSize: vertical ? 36 : 40,
                      lineHeight: 1.45,
                      textWrap: "balance",
                      color: colors.textBody,
                    }}
                  >
                    {way.desc}
                  </div>
                </div>

                {way.solved && (
                  <SolvedBadge label={copy.solvedLabel} progress={badgeProgress} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
