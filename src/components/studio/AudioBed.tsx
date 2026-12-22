import React from "react";
import { Audio, staticFile } from "remotion";

export type VoiceSegment = {
  startFrame: number;
  endFrame: number;
};

export type AudioBedProps = {
  /** Audio file path inside public/. */
  src: string;
  /** Normal background volume during pauses (0 - 1). */
  baseVolume?: number;
  /** Ducked volume while voiceover is speaking (0 - 1). */
  duckedVolume?: number;
  /** Frame ranges where voiceover is active (auto-ducks smoothly). */
  voiceSegments?: VoiceSegment[];
  /** Number of frames for smooth volume ramp in/out. */
  fadeFrames?: number;
  loop?: boolean;
};

/**
 * Smart background music / ambience bed that automatically ducks volume
 * whenever the voiceover is speaking and swells back during dramatic pauses.
 */
export const AudioBed: React.FC<AudioBedProps> = ({
  src,
  baseVolume = 0.28,
  duckedVolume = 0.08,
  voiceSegments = [],
  fadeFrames = 8,
  loop = true,
}) => {
  const computeVolume = (frame: number): number => {
    if (voiceSegments.length === 0) return baseVolume;

    let duckFactor = 0;
    for (const seg of voiceSegments) {
      if (frame >= seg.startFrame && frame <= seg.endFrame) {
        duckFactor = 1;
        break;
      }
      if (frame >= seg.startFrame - fadeFrames && frame < seg.startFrame) {
        const t = (frame - (seg.startFrame - fadeFrames)) / Math.max(1, fadeFrames);
        duckFactor = Math.max(duckFactor, t);
      } else if (frame > seg.endFrame && frame <= seg.endFrame + fadeFrames) {
        const t = 1 - (frame - seg.endFrame) / Math.max(1, fadeFrames);
        duckFactor = Math.max(duckFactor, t);
      }
    }
    return baseVolume + (duckedVolume - baseVolume) * duckFactor;
  };

  return (
    <Audio
      src={staticFile(src)}
      volume={computeVolume}
      {...(loop ? { loop: true } : {})}
    />
  );
};
