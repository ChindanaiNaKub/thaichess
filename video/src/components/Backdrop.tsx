import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, feltNoise } from "../theme";

// Felt table from client/src/index.css: cloth-dusk, isotropic noise, soft-light.
export const Backdrop = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const gx = interpolate(frame, [0, durationInFrames], [68, 38], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const gy = interpolate(frame, [0, durationInFrames], [16, 42], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.clothDusk }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(90% 80% at ${gx}% ${gy}%, oklch(0.33 0.035 70 / 0.5), transparent 62%), radial-gradient(70% 70% at 88% 96%, oklch(0.16 0.015 65 / 0.85), transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: feltNoise,
          backgroundSize: "220px 220px",
          opacity: 0.2,
          mixBlendMode: "soft-light",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 100% at 50% 45%, transparent 52%, oklch(0.12 0.012 65 / 0.55) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
