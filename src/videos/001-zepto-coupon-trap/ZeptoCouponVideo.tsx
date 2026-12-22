import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { LangId, SCRIPTS } from "./data";
import {
  Scene1CartHook,
  Scene2CouponCatch,
  Scene3ImpulseAdd,
  Scene4CheckoutTip,
  Scene5EmpathyTap,
  Scene6RealMath,
  Scene7Punchline,
} from "./scenes";

export const ZeptoCouponVideo: React.FC<{ lang: LangId }> = ({ lang }) => {
  const script = SCRIPTS[lang];
  const cue = (id: string) => {
    const found = script.cues.find((c) => c.id === id);
    if (!found) {
      throw new Error(`Missing cue "${id}" in script.${lang}.json`);
    }
    return found;
  };

  const c1 = cue("s1");
  const c2 = cue("s2");
  const c3 = cue("s3");
  const c4 = cue("s4");
  const c5 = cue("s5");
  const c6 = cue("s6");
  const c7 = cue("s7");

  return (
    <AbsoluteFill>
      <Audio src={staticFile(script.voiceoverFile)} />

      <Sequence from={c1.startFrame} durationInFrames={c1.endFrame - c1.startFrame}>
        <Scene1CartHook
          lang={lang}
          durationInFrames={c1.endFrame - c1.startFrame}
          subBeatLocal={c1.subBeatFrame - c1.startFrame}
        />
      </Sequence>

      <Sequence from={c2.startFrame} durationInFrames={c2.endFrame - c2.startFrame}>
        <Scene2CouponCatch
          lang={lang}
          durationInFrames={c2.endFrame - c2.startFrame}
          subBeatLocal={c2.subBeatFrame - c2.startFrame}
        />
      </Sequence>

      <Sequence from={c3.startFrame} durationInFrames={c3.endFrame - c3.startFrame}>
        <Scene3ImpulseAdd
          lang={lang}
          durationInFrames={c3.endFrame - c3.startFrame}
          subBeatLocal={c3.subBeatFrame - c3.startFrame}
        />
      </Sequence>

      <Sequence from={c4.startFrame} durationInFrames={c4.endFrame - c4.startFrame}>
        <Scene4CheckoutTip
          lang={lang}
          durationInFrames={c4.endFrame - c4.startFrame}
          subBeatLocal={c4.subBeatFrame - c4.startFrame}
        />
      </Sequence>

      <Sequence from={c5.startFrame} durationInFrames={c5.endFrame - c5.startFrame}>
        <Scene5EmpathyTap
          lang={lang}
          durationInFrames={c5.endFrame - c5.startFrame}
          subBeatLocal={c5.subBeatFrame - c5.startFrame}
        />
      </Sequence>

      <Sequence from={c6.startFrame} durationInFrames={c6.endFrame - c6.startFrame}>
        <Scene6RealMath
          lang={lang}
          durationInFrames={c6.endFrame - c6.startFrame}
          subBeatLocal={c6.subBeatFrame - c6.startFrame}
        />
      </Sequence>

      <Sequence from={c7.startFrame} durationInFrames={c7.endFrame - c7.startFrame}>
        <Scene7Punchline
          lang={lang}
          durationInFrames={c7.endFrame - c7.startFrame}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
