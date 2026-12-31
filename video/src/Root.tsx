import { Composition, continueRender, delayRender } from "remotion";
import "./fonts.css";
import { PromoVideo } from "./PromoVideo";

if (typeof document !== "undefined") {
  const handle = delayRender("Loading Chakra Petch and IBM Plex Sans Thai");
  const specs = [
    '500 40px "Chakra Petch"',
    '600 40px "Chakra Petch"',
    '700 40px "Chakra Petch"',
    '400 40px "IBM Plex Sans Thai"',
    '500 40px "IBM Plex Sans Thai"',
    '600 40px "IBM Plex Sans Thai"',
    '700 40px "IBM Plex Sans Thai"',
  ];
  const sample = "Play Makruk หมากรุกไทย 8×8 · —";
  Promise.all(specs.map((spec) => document.fonts.load(spec, sample)))
    .then(() => document.fonts.ready)
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
}

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="Promo16x9EN"
        component={PromoVideo}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "en" }}
      />
      <Composition
        id="Promo16x9TH"
        component={PromoVideo}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "th" }}
      />
      <Composition
        id="Promo9x16EN"
        component={PromoVideo}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ lang: "en" }}
      />
      <Composition
        id="Promo9x16TH"
        component={PromoVideo}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ lang: "th" }}
      />
    </>
  );
};
