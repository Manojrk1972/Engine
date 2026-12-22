import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export type CameraRigProps = {
  children: React.ReactNode;
  durationInFrames: number;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  panY?: number;
  shakeAt?: number[];
  shakeMaxPx?: number;
};

/**
 * Shared Vox-Plus CameraRig:
 * - Continuous Ken Burns push-in capped strictly at 1.00 -> 1.06
 * - Optional dynamic focal panning
 * - Tight 6-7 frame impact micro-shake capped at 8px
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  durationInFrames,
  zoomFrom = 1.0,
  zoomTo = 1.055,
  panX = 0,
  panY = 0,
  shakeAt = [],
  shakeMaxPx = 8,
}) => {
  const frame = useCurrentFrame();
  const safeZoomTo = Math.min(zoomTo, 1.06);
  const safeAmp = Math.min(shakeMaxPx, 8);

  const scale = interpolate(frame, [0, durationInFrames], [zoomFrom, safeZoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let sx = 0;
  let sy = 0;
  for (const cue of shakeAt) {
    const dt = frame - cue;
    if (dt >= 0 && dt < 7) {
      const decay = 1 - dt / 7;
      sx += (dt % 2 === 0 ? 1 : -1) * safeAmp * decay;
      sy += (dt % 3 === 0 ? -1 : 1) * safeAmp * 0.55 * decay;
    }
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${panX + sx}px, ${panY + sy}px) scale(${scale})`,
          transformOrigin: "50% 50%",
          willChange: "transform",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
