import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COPY, type Lang } from "../copy";
import { BrandMark } from "../components/BrandMark";
import { useFormat } from "../layout";
import { CLAMP, EASE_OUT } from "../motion";
import { colors, fonts } from "../theme";

type Props = { lang: Lang; duration: number };

export const CtaScene = ({ lang, duration }: Props) => {
  const frame = useCurrentFrame();
  const { vertical } = useFormat();
  const copy = COPY[lang];

  const sceneOpacity = interpolate(frame, [0, 8], [0, 1], CLAMP);

  const pressScale = interpolate(
    frame,
    [64, 70, 76, 84],
    [1, 0.94, 1.03, 1],
    CLAMP,
  );
  const ringProgress = interpolate(frame, [66, 90], [0, 1], CLAMP);
  const showRing = frame >= 66 && frame <= 90;

  const buttonFont = vertical ? 46 : 48;

  return (
    <AbsoluteFill style={{ opacity: sceneOpacity }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: vertical ? "0 72px 120px" : "0 120px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: vertical ? 20 : 18,
            opacity: interpolate(frame, [2, 16], [0, 1], CLAMP),
            scale: interpolate(frame, [2, 20], [0.9, 1], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
            translate: interpolate(frame, [2, 20], ["0px 18px", "0px 0px"], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
          }}
        >
          <BrandMark size={vertical ? 92 : 78} />
          <span
            style={{
              fontFamily: fonts.display,
              fontWeight: 700,
              fontSize: vertical ? 62 : 56,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
              color: colors.textBright,
            }}
          >
            {copy.ctaBrand}
          </span>
        </div>

        <div
          style={{
            marginTop: vertical ? 44 : 36,
            fontFamily: fonts.display,
            fontWeight: 700,
            fontSize: vertical ? 116 : 140,
            lineHeight: 1.05,
            letterSpacing: "-0.035em",
            color: colors.textBright,
            opacity: interpolate(frame, [8, 24], [0, 1], CLAMP),
            translate: interpolate(frame, [8, 30], ["0px 40px", "0px 0px"], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
          }}
        >
          {copy.ctaUrl}
        </div>

        <div
          style={{
            marginTop: 12,
            width: interpolate(frame, [16, 34], [0, vertical ? 200 : 240], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
            height: 6,
            borderRadius: 999,
            backgroundColor: colors.playAmber,
          }}
        />

        <p
          style={{
            margin: 0,
            marginTop: vertical ? 38 : 34,
            maxWidth: vertical ? 900 : 1200,
            textAlign: "center",
            fontFamily: fonts.body,
            fontWeight: 500,
            fontSize: vertical ? 44 : 46,
            lineHeight: 1.5,
            textWrap: "balance",
            color: colors.textBody,
            opacity: interpolate(frame, [17, 31], [0, 1], CLAMP),
            translate: interpolate(frame, [17, 34], ["0px 18px", "0px 0px"], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
          }}
        >
          {copy.ctaSub}
        </p>

        <div
          style={{
            marginTop: vertical ? 50 : 46,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: vertical ? 20 : 24,
            opacity: interpolate(frame, [24, 38], [0, 1], CLAMP),
            translate: interpolate(frame, [24, 42], ["0px 24px", "0px 0px"], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
            scale: interpolate(frame, [24, 44], [0.92, 1], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
          }}
        >
          <div style={{ position: "relative" }}>
            <div
              style={{
                padding: vertical ? "22px 52px" : "24px 64px",
                borderRadius: 18,
                backgroundColor: colors.playAmber,
                color: colors.clothDusk,
                fontFamily: fonts.body,
                fontWeight: 700,
                fontSize: buttonFont,
                lineHeight: 1.35,
                letterSpacing: "-0.01em",
                scale: pressScale,
                boxShadow:
                  "0 14px 34px oklch(0.70 0.14 70 / 0.28), inset 0 1px 0 oklch(0.86 0.12 80 / 0.5)",
              }}
            >
              {copy.ctaPlay}
            </div>
            {showRing && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 18,
                  border: `3px solid ${colors.playAmber}`,
                  opacity: (1 - ringProgress) * 0.7,
                  scale: 1 + ringProgress * 0.16,
                }}
              />
            )}
          </div>

          <div
            style={{
              padding: vertical ? "22px 40px" : "24px 48px",
              borderRadius: 18,
              backgroundColor: "oklch(0.22 0.015 65 / 0.85)",
              border: `1px solid ${colors.borderStrong}`,
              color: colors.textBright,
              fontFamily: fonts.body,
              fontWeight: 700,
              fontSize: buttonFont,
              lineHeight: 1.35,
              letterSpacing: "-0.01em",
            }}
          >
            {copy.ctaBot}
          </div>
        </div>

        <div
          style={{
            marginTop: vertical ? 42 : 36,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: fonts.body,
            fontWeight: 600,
            fontSize: vertical ? 38 : 38,
            lineHeight: 1.4,
            color: colors.playAmberText,
            opacity: interpolate(frame, [34, 48], [0, 1], CLAMP),
            translate: interpolate(frame, [34, 52], ["0px 14px", "0px 0px"], {
              ...CLAMP,
              easing: EASE_OUT,
            }),
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: colors.playAmber,
            }}
          />
          {copy.ctaFree}
        </div>
      </div>
    </AbsoluteFill>
  );
};
