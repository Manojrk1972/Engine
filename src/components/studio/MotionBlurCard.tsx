import React from "react";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type MotionBlurMode = "slide-left" | "slide-right" | "slide-up" | "stamp";

export type MotionBlurCardProps = {
  children: React.ReactNode;
  /** Animation preset. */
  mode?: MotionBlurMode;
  /** Frame when the motion starts. */
  startFrame?: number;
  /** Shutter angle in degrees (higher = stronger blur). */
  shutterAngle?: number;
  /** Number of motion blur samples (keep 4-8 for fast 4GB VRAM renders). */
  samples?: number;
  /** Travel distance in pixels for slide modes. */
  distance?: number;
  /** Optional inline style for the card wrapper. */
  style?: React.CSSProperties;
};

/**
 * Wrapper using <CameraMotionBlur> from @remotion/motion-blur for fast wipes,
 * card slides, and heavy stamp hits.
 */
export const MotionBlurCard: React.FC<MotionBlurCardProps> = ({
  children,
  mode = "slide-left",
  startFrame = 0,
  shutterAngle = 180,
  samples = 6,
  distance = 220,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config:
      mode === "stamp"
        ? { damping: 14, stiffness: 260, mass: 0.7 }
        : { damping: 16, stiffness: 180, mass: 0.85 },
  });

  const opacity = interpolate(frame, [startFrame, startFrame + 5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let transform = "none";
  if (mode === "slide-left") {
    const x = interpolate(progress, [0, 1], [distance, 0]);
    transform = `translateX(${x}px)`;
  } else if (mode === "slide-right") {
    const x = interpolate(progress, [0, 1], [-distance, 0]);
    transform = `translateX(${x}px)`;
  } else if (mode === "slide-up") {
    const y = interpolate(progress, [0, 1], [distance, 0]);
    transform = `translateY(${y}px)`;
  } else {
    const scale = interpolate(progress, [0, 1], [2.4, 1.0]);
    const rot = interpolate(progress, [0, 1], [-12, -2]);
    transform = `scale(${scale}) rotate(${rot}deg)`;
  }

  return (
    <CameraMotionBlur shutterAngle={shutterAngle} samples={samples}>
      <div
        style={{
          opacity,
          transform,
          transformOrigin: "center center",
          willChange: "transform, opacity",
          ...style,
        }}
      >
        {children}
      </div>
    </CameraMotionBlur>
  );
};
