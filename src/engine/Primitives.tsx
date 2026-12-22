import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CHANNEL_PALETTE, FONTS, SPRINGS } from "./themes";

/**
 * Clean mask-revealed headline line (slides up from hidden overflow).
 */
export const MaskHeadline: React.FC<{
  children: React.ReactNode;
  cue?: number;
  fontSize?: number;
  color?: string;
  align?: "left" | "center";
  style?: React.CSSProperties;
}> = ({
  children,
  cue = 0,
  fontSize = 112,
  color = CHANNEL_PALETTE.ink,
  align = "left",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - cue, fps, config: SPRINGS.snap });

  return (
    <div style={{ overflow: "hidden", textAlign: align, ...style }}>
      <div
        style={{
          fontFamily: FONTS.display,
          fontSize,
          fontWeight: 800,
          letterSpacing: "-0.025em",
          lineHeight: 0.98,
          color,
          transform: `translateY(${interpolate(enter, [0, 1], [fontSize * 1.15, 0])}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * Tactile tilted editorial ink stamp (e.g. MYTH, TRAP, 7% MAX).
 */
export const InkStamp: React.FC<{
  label: string;
  cue: number;
  color?: string;
  fontSize?: number;
  rotateDeg?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  cue,
  color = CHANNEL_PALETTE.red,
  fontSize = 64,
  rotateDeg = -9,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < cue) return null;

  const slam = spring({ frame: frame - cue, fps, config: SPRINGS.snap });
  return (
    <div
      style={{
        display: "inline-block",
        padding: "10px 32px",
        border: `7px solid ${color}`,
        backgroundColor: "rgba(242, 238, 230, 0.90)",
        boxShadow: "6px 6px 0px rgba(17, 17, 17, 0.22)",
        fontFamily: FONTS.display,
        fontSize,
        fontWeight: 800,
        letterSpacing: "0.1em",
        lineHeight: 0.96,
        color,
        transform: `rotate(${rotateDeg}deg) scale(${interpolate(slam, [0, 1], [1.55, 1])})`,
        opacity: interpolate(slam, [0, 0.25], [0, 1], {
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {label}
    </div>
  );
};

/**
 * Self-drawing dashed SVG connector arrow between two screen points.
 */
export const DashedArrow: React.FC<{
  d: string;
  cue: number;
  duration?: number;
  length?: number;
  color?: string;
  strokeWidth?: number;
}> = ({
  d,
  cue,
  duration = 20,
  length = 420,
  color = CHANNEL_PALETTE.red,
  strokeWidth = 5,
}) => {
  const frame = useCurrentFrame();
  if (frame < cue) return null;

  const offset = interpolate(frame, [cue, cue + duration], [length, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <svg
      viewBox="0 0 1920 1080"
      style={{
        position: "absolute",
        inset: 0,
        width: 1920,
        height: 1080,
        pointerEvents: "none",
      }}
    >
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray="14 10"
        strokeDashoffset={offset}
      />
    </svg>
  );
};

/**
 * Crisp marker underline sweep under an emphasis word.
 */
export const HighlightUnderline: React.FC<{
  cue: number;
  duration?: number;
  color?: string;
  height?: number;
  bottom?: number;
}> = ({
  cue,
  duration = 14,
  color = CHANNEL_PALETTE.yellow,
  height = 14,
  bottom = -12,
}) => {
  const frame = useCurrentFrame();
  const clip = interpolate(frame, [cue, cue + duration], [100, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <span
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        height,
        backgroundColor: color,
        clipPath: `inset(0 ${clip}% 0 0)`,
      }}
    />
  );
};

/**
 * Small rulebook-compliant source citation badge (bottom-right, 22px mono).
 */
export const SourceBadge: React.FC<{
  text: string;
  fromFrame: number;
  toFrame: number;
  style?: React.CSSProperties;
}> = ({ text, fromFrame, toFrame, style }) => {
  const frame = useCurrentFrame();
  if (frame < fromFrame || frame > toFrame) return null;

  const opacity = interpolate(
    frame,
    [fromFrame, fromFrame + 10, toFrame - 10, toFrame],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div
      style={{
        position: "absolute",
        right: 96,
        bottom: 96,
        backgroundColor: CHANNEL_PALETTE.white,
        border: `2px solid ${CHANNEL_PALETTE.ink}`,
        boxShadow: `6px 6px 0px ${CHANNEL_PALETTE.ink}`,
        padding: "10px 22px",
        fontFamily: FONTS.mono,
        fontSize: 22,
        fontWeight: 600,
        color: CHANNEL_PALETTE.inkSoft,
        opacity,
        ...style,
      }}
    >
      {text}
    </div>
  );
};
