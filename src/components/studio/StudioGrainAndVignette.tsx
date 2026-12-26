import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";

export type StudioGrainAndVignetteProps = {
  /** Grain opacity (recommended 0.04 - 0.14 for overlay blend). */
  grainOpacity?: number;
  /** Shift cached grain tile every N frames for organic 24/15fps film feel. */
  grainStepFrames?: number;
  /** Vignette edge darkness (0 - 1). */
  vignetteOpacity?: number;
  /** Inner transparent radius percentage of vignette (0 - 100). */
  vignetteInnerPct?: number;
  /** Optional tint for the vignette edges. */
  vignetteColor?: string;
  /** CSS blend mode for grain layer. */
  grainBlendMode?: React.CSSProperties["mixBlendMode"];
};

const GRAIN_OFFSETS = [
  [0, 0], [-73, -41], [-149, -113], [-31, -197], [-211, -67],
  [-97, -157], [-181, -23], [-53, -89], [-127, -223], [-17, -131],
] as const;

/**
 * Fast GPU-composited film grain + edge vignette.
 * Uses a pre-rendered 256x256 PNG tile instead of live SVG <feTurbulence>,
 * cutting Chromium frame render time dramatically on 5-8 min timelines.
 */
export const StudioGrainAndVignette: React.FC<StudioGrainAndVignetteProps> = ({
  grainOpacity = 0.08,
  grainStepFrames = 2,
  vignetteOpacity = 0.34,
  vignetteInnerPct = 52,
  vignetteColor = "0, 0, 0",
  grainBlendMode = "overlay",
}) => {
  const frame = useCurrentFrame();
  const safeStep = Math.max(1, grainStepFrames);
  const idx = Math.floor(frame / safeStep) % GRAIN_OFFSETS.length;
  const [ox, oy] = GRAIN_OFFSETS[idx];

  if (grainOpacity <= 0 && vignetteOpacity <= 0) {
    return null;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {grainOpacity > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${staticFile("assets/grain_tile.png")})`,
            backgroundRepeat: "repeat",
            backgroundSize: "256px 256px",
            backgroundPosition: `${ox}px ${oy}px`,
            opacity: grainOpacity,
            mixBlendMode: grainBlendMode,
            pointerEvents: "none",
          }}
        />
      )}

      {vignetteOpacity > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse at center, rgba(${vignetteColor}, 0) ${vignetteInnerPct}%, rgba(${vignetteColor}, ${vignetteOpacity}) 100%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
