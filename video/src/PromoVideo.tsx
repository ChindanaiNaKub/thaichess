import { Audio } from "@remotion/media";
import { AbsoluteFill, Series, staticFile, useVideoConfig } from "remotion";
import { Backdrop } from "./components/Backdrop";
import type { Lang } from "./copy";
import { CtaScene } from "./scenes/CtaScene";
import { GameScene } from "./scenes/GameScene";
import { HookScene } from "./scenes/HookScene";
import { WaysScene } from "./scenes/WaysScene";
import { colors } from "./theme";

export type PromoVideoProps = {
  readonly lang: Lang;
};

export const PromoVideo = ({ lang }: PromoVideoProps) => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: colors.clothDusk }}>
      <Backdrop />
      <Audio src={staticFile("audio/promo-bed.wav")} premountFor={fps} />
      <Series>
        <Series.Sequence durationInFrames={75} premountFor={fps}>
          <HookScene lang={lang} duration={75} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={135} premountFor={fps}>
          <GameScene lang={lang} duration={135} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={120} premountFor={fps}>
          <WaysScene lang={lang} duration={120} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={120} premountFor={fps}>
          <CtaScene lang={lang} duration={120} />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
