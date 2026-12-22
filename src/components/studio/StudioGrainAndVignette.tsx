import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export type StudioGrainAndVignetteProps = {
  /** Grain opacity (recommended 0.03 - 0.05). */
  grainOpacity?: number;
  /** Change turbulence seed every N frames for organic film feel. */
  grainStepFrames?: number;
  /** SVG feTurbulence baseFrequency. */
  baseFrequency?: number;
  /** Vignette edge darkness (0 - 1). */
  vignetteOpacity?: number;
  /** Inner transparent radius percentage of vignette (0 - 100). */
  vignetteInnerPct?: number;
  /** Optional tint for the vignette edges. */
  vignetteColor?: string;
  /** CSS blend mode for grain layer. */
  grainBlendMode?: React.CSSProperties["mixBlendMode"];
};

/**
 * Persistent low-opacity animated SVG <feTurbulence> film grain + subtle edge vignette.
 * Zero external assets, GPU-friendly, safe for 4 GB VRAM machines.
 */
export const StudioGrainAndVignette: React.FC<StudioGrainAndVignetteProps> = ({
  grainOpacity = 0.04,
  grainStepFrames = 2,
  baseFrequency = 0.78,
  vignetteOpacity = 0.34,
  vignetteInnerPct = 52,
  vignetteColor = "0, 0, 0",
  grainBlendMode = "overlay",
}) => {
  const frame = useCurrentFrame();
  const safeStep = Math.max(1, grainStepFrames);
  const seed = Math.floor(frame / safeStep) % 97;
  const filterId = `studio-grain-${seed}`;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {grainOpacity > 0 && (
        <svg
          width="100%"
          height="100%"
          style={{
            position: "absolute",
            inset: 0,
            opacity: grainOpacity,
            mixBlendMode: grainBlendMode,
            pointerEvents: "none",
          }}
        >
          <defs>
            <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency={baseFrequency}
                numOctaves={2}
                seed={seed}
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>
          <rect width="100%" height="100%" filter={`url(#${filterId})`} />
        </svg>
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
