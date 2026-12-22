import { Composition } from "remotion";
import { EngineReadyCard } from "./engine/EngineReadyCard";
import { LAYOUT } from "./engine";
import { ZeptoCouponVideo } from "./videos/001-zepto-coupon-trap/ZeptoCouponVideo";
import { SCRIPTS } from "./videos/001-zepto-coupon-trap/data";

/**
 * Clean Composition Registry.
 * Register each new episode under src/videos/<EpisodeName>/ right here.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EngineReady"
        component={EngineReadyCard}
        durationInFrames={90}
        fps={LAYOUT.fps}
        width={LAYOUT.width}
        height={LAYOUT.height}
      />
      <Composition
        id="ZeptoCouponTrap-TE"
        component={() => <ZeptoCouponVideo lang="te" />}
        durationInFrames={SCRIPTS.te.durationInFrames}
        fps={LAYOUT.fps}
        width={LAYOUT.width}
        height={LAYOUT.height}
      />
      <Composition
        id="ZeptoCouponTrap-KN"
        component={() => <ZeptoCouponVideo lang="kn" />}
        durationInFrames={SCRIPTS.kn.durationInFrames}
        fps={LAYOUT.fps}
        width={LAYOUT.width}
        height={LAYOUT.height}
      />
    </>
  );
};
