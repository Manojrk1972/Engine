import React, { useMemo } from "react";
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
  const sortedSegments = useMemo(
    () =>
      [...voiceSegments].sort(
        (a, b) => a.startFrame - b.startFrame || a.endFrame - b.endFrame
      ),
    [voiceSegments]
  );

  const computeVolume = (frame: number): number => {
    const n = sortedSegments.length;
    if (n === 0) return baseVolume;

    // Binary search for the first segment whose endFrame + fadeFrames >= frame (O(log N))
    let lo = 0;
    let hi = n - 1;
    let firstIdx = n;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sortedSegments[mid].endFrame + fadeFrames >= frame) {
        firstIdx = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }

    let duckFactor = 0;
    for (let i = firstIdx; i < n; i++) {
      const seg = sortedSegments[i];
      if (seg.startFrame - fadeFrames > frame) break;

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
