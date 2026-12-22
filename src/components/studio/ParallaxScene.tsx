import React from "react";
import { AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const PARALLAX_PRESETS = [
  "Slow Creep Forward",
  "Eerie Side Drift",
  "Subtle Handheld Look",
] as const;

export type ParallaxPreset = (typeof PARALLAX_PRESETS)[number];

export type ParallaxSceneProps = {
  /**
   * Filename inside D:\Youtube_Studio\parallex\output\
   * (live-junctioned at Remotion_Engine/public/parallax/).
   */
  clipFile: string;
  /** Optional subtle Remotion-side push-in zoom layered on top of the 2.5D clip. */
  extraZoomTo?: number;
  playbackRate?: number;
  /** Optional atmospheric tint overlay over the parallax plate. */
  tintColor?: string;
  tintOpacity?: number;
  muted?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
};

/**
 * Connects directly to the Depth-Anything-V2 2.5D parallax pipeline in D:\Youtube_Studio\parallex\.
 *
 * To generate new clips (uses RTX 3050 CUDA via parallex/.venv):
 *   D:\Youtube_Studio\parallex\.venv\Scripts\python.exe D:\Youtube_Studio\parallex\batch_render.py \
 *     --input-dir <folder> --preset "Slow Creep Forward" --duration 6 --breathing --living auto
 *
 * Rendered MP4s appear automatically under staticFile("parallax/<name>.mp4").
 */
export const ParallaxScene: React.FC<ParallaxSceneProps> = ({
  clipFile,
  extraZoomTo = 1.0,
  playbackRate = 1,
  tintColor = "#000000",
  tintOpacity = 0,
  muted = true,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [1, extraZoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const normalized = clipFile.startsWith("parallax/") ? clipFile : `parallax/${clipFile}`;

  return (
    <AbsoluteFill style={{ overflow: "hidden", ...style }}>
      <OffthreadVideo
        src={staticFile(normalized)}
        muted={muted}
        playbackRate={playbackRate}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
          transformOrigin: "center center",
        }}
      />
      {tintOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: tintColor,
            opacity: tintOpacity,
            pointerEvents: "none",
          }}
        />
      )}
      {children}
    </AbsoluteFill>
  );
};
