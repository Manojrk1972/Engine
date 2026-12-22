import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

/**
 * Curated SFX keys copied from D:\Youtube_Studio\1000+UR.FASTEDITOR SFX
 * into Remotion_Engine/public/sfx/. Keep in sync with src/assets/sfx_manifest.json.
 */
export const SFX_FILES = {
  whoosh_soft: "sfx/whoosh_soft.wav",
  whoosh_airy: "sfx/whoosh_airy.wav",
  whoosh_deep: "sfx/whoosh_deep.wav",
  whoosh_fast: "sfx/whoosh_fast.wav",
  whoosh_cinematic: "sfx/whoosh_cinematic.wav",
  stamp_deep: "sfx/stamp_deep.wav",
  stamp_hit: "sfx/stamp_hit.wav",
  hit_boom_soft: "sfx/hit_boom_soft.wav",
  hit_impact: "sfx/hit_impact.wav",
  hit_sub_drop: "sfx/hit_sub_drop.wav",
  hit_whoosh: "sfx/hit_whoosh.wav",
  tick_click_01: "sfx/tick_click_01.wav",
  tick_click_02: "sfx/tick_click_02.wav",
  tick_button: "sfx/tick_button.wav",
  tick_type: "sfx/tick_type.wav",
  tick_clock: "sfx/tick_clock.mp3",
  pop_bubble: "sfx/pop_bubble.mp3",
  pop_surprise: "sfx/pop_surprise.mp3",
  tear_swish: "sfx/tear_swish.wav",
  camera_shutter: "sfx/camera_shutter.wav",
  camera_film: "sfx/camera_film.mp3",
  riser_quick: "sfx/riser_quick.wav",
  riser_deep: "sfx/riser_deep.wav",
  riser_wind: "sfx/riser_wind.wav",
  glitch_trans: "sfx/glitch_trans.wav",
  cash_kaching: "sfx/cash_kaching.mp3",
  bell_clean: "sfx/bell_clean.wav",
  ambience_tension: "sfx/ambience_tension.mp3",
} as const;

export type SfxKey = keyof typeof SFX_FILES;

export type SfxEventAlias =
  | "stamp"
  | "whoosh"
  | "tick"
  | "tear"
  | "pop"
  | "riser"
  | "hit"
  | "glitch"
  | "camera"
  | "cash"
  | "bell"
  | "ambience";

const EVENT_ALIASES: Record<SfxEventAlias, SfxKey> = {
  stamp: "stamp_deep",
  whoosh: "whoosh_soft",
  tick: "tick_click_01",
  tear: "tear_swish",
  pop: "pop_bubble",
  riser: "riser_quick",
  hit: "hit_boom_soft",
  glitch: "glitch_trans",
  camera: "camera_shutter",
  cash: "cash_kaching",
  bell: "bell_clean",
  ambience: "ambience_tension",
};

export type SfxEvent = {
  /** Frame number when the SFX fires. */
  frame: number;
  /** Semantic event alias OR specific curated SFX key. */
  type: SfxEventAlias | SfxKey;
  /** Audio volume (0 - 1, default 0.7). */
  volume?: number;
  /** Playback speed multiplier (default 1). */
  playbackRate?: number;
  /** Optional max duration in frames for long risers/ambience. */
  durationInFrames?: number;
};

export type SfxTriggerProps = {
  events: SfxEvent[];
};

function resolveSfxPath(type: SfxEventAlias | SfxKey): string {
  if (type in EVENT_ALIASES) {
    return SFX_FILES[EVENT_ALIASES[type as SfxEventAlias]];
  }
  return SFX_FILES[type as SfxKey];
}

/**
 * Fires curated <Audio> SFX from public/sfx/ on exact JSON timeline event frames
 * (stamp, whoosh, tick, tear, pop, riser, etc.) with configurable volume & playbackRate.
 */
export const SfxTrigger: React.FC<SfxTriggerProps> = ({ events }) => {
  return (
    <>
      {events.map((ev, index) => {
        const src = resolveSfxPath(ev.type);
        return (
          <Sequence
            key={`${ev.type}-${ev.frame}-${index}`}
            from={Math.max(0, Math.round(ev.frame))}
            {...(ev.durationInFrames ? { durationInFrames: ev.durationInFrames } : {})}
          >
            <Audio
              src={staticFile(src)}
              volume={ev.volume ?? 0.7}
              playbackRate={ev.playbackRate ?? 1}
            />
          </Sequence>
        );
      })}
    </>
  );
};
