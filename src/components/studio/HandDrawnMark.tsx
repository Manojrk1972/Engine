import React, { useMemo } from "react";
import rough from "roughjs";
import { getLength } from "@remotion/paths";
import { interpolate, useCurrentFrame } from "remotion";

export type HandDrawnVariant = "circle" | "underline" | "arrow";

export type HandDrawnMarkProps = {
  variant?: HandDrawnVariant;
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
  roughness?: number;
  seed?: number;
  /** Frame when drawing animation begins. */
  startFrame?: number;
  /** Duration of the draw-on animation in frames. */
  durationInFrames?: number;
  style?: React.CSSProperties;
};

/**
 * Deterministic sketchy vector marks (highlighter circles, wobbling arrows, animated underlines)
 * built with roughjs generator + memoized @remotion/paths getLength() for O(1) dashoffset animation.
 */
export const HandDrawnMark: React.FC<HandDrawnMarkProps> = ({
  variant = "circle",
  width = 260,
  height = 110,
  color = "#FFD93D",
  strokeWidth = 6,
  roughness = 2.1,
  seed = 7,
  startFrame = 0,
  durationInFrames = 18,
  style,
}) => {
  const frame = useCurrentFrame();

  const paths = useMemo(() => {
    const gen = rough.generator();
    const opts = {
      stroke: color,
      strokeWidth,
      roughness,
      bowing: 1.6,
      seed,
    };

    const drawables = [];
    if (variant === "circle") {
      drawables.push(
        gen.ellipse(width / 2, height / 2, width * 0.86, height * 0.78, opts)
      );
    } else if (variant === "underline") {
      drawables.push(
        gen.line(8, height * 0.6, width - 8, height * 0.56, opts),
        gen.line(14, height * 0.72, width - 16, height * 0.68, {
          ...opts,
          seed: seed + 1,
          strokeWidth: Math.max(2, strokeWidth * 0.65),
        })
      );
    } else {
      const startX = 12;
      const startY = height * 0.72;
      const endX = width - 18;
      const endY = height * 0.28;
      const midX = width * 0.48;
      const midY = height * 0.14;
      drawables.push(
        gen.curve(
          [
            [startX, startY],
            [midX, midY],
            [endX, endY],
          ],
          opts
        ),
        gen.line(endX - 24, endY - 8, endX, endY, { ...opts, seed: seed + 2 }),
        gen.line(endX - 18, endY + 22, endX, endY, { ...opts, seed: seed + 3 })
      );
    }

    const dStrings: string[] = [];
    for (const d of drawables) {
      const info = gen.toPaths(d);
      for (const p of info) {
        if (p.d) dStrings.push(p.d);
      }
    }
    return dStrings;
  }, [variant, width, height, color, strokeWidth, roughness, seed]);

  const pathLengths = useMemo(
    () => paths.map((d) => (d ? getLength(d) : 0)),
    [paths]
  );

  const progress = interpolate(
    frame,
    [startFrame, startFrame + Math.max(1, durationInFrames)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: "visible", pointerEvents: "none", ...style }}
    >
      {paths.map((d, idx) => {
        const segStart = idx / Math.max(1, paths.length);
        const segEnd = (idx + 1) / Math.max(1, paths.length);
        const localProgress = interpolate(progress, [segStart, segEnd], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const totalLen = pathLengths[idx] ?? 0;
        const dashOffset = totalLen > 0 ? totalLen * (1 - localProgress) : 0;
        return (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={totalLen}
            strokeDashoffset={dashOffset}
            opacity={localProgress > 0 && totalLen > 0 ? 1 : 0}
          />
        );
      })}
    </svg>
  );
};
