import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type CaptionWord = {
  word: string;
  startFrame: number;
  endFrame: number;
};

export type KineticCaptionsProps = {
  words: CaptionWord[];
  /** Number of words shown in each visual group (default 4 for Kannada readability). */
  groupSize?: number;
  /** Bottom offset in pixels (clears YouTube scrubber & CC bar). */
  bottom?: number;
  /** Active highlighted word color. */
  activeColor?: string;
  /** Inactive word color. */
  textColor?: string;
  fontSize?: number;
  fontFamily?: string;
};

/**
 * High-retention word-by-word bilingual captions (50/50 Kannada + English)
 * driven directly by Whisper/alignment timestamp frames.
 */
export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  words,
  groupSize = 4,
  bottom = 128,
  activeColor = "#FFD93D",
  textColor = "#FFFFFF",
  fontSize = 48,
  fontFamily,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sortedWords = useMemo(
    () =>
      [...words].sort(
        (a, b) => a.startFrame - b.startFrame || a.endFrame - b.endFrame
      ),
    [words]
  );

  if (sortedWords.length === 0) return null;

  // Binary search for the active word covering `frame` (O(log N))
  let lo = 0;
  let hi = sortedWords.length - 1;
  let activeIdx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const w = sortedWords[mid];
    if (frame < w.startFrame) {
      hi = mid - 1;
    } else if (frame > w.endFrame) {
      lo = mid + 1;
    } else {
      activeIdx = mid;
      break;
    }
  }
  if (activeIdx === -1) return null;

  const groupIndex = Math.floor(activeIdx / Math.max(1, groupSize));
  const start = groupIndex * groupSize;
  const visible = sortedWords.slice(start, start + groupSize);

  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        right: 96,
        bottom,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px 18px",
        pointerEvents: "none",
      }}
    >
      {visible.map((w, i) => {
        const globalIdx = start + i;
        const isActive = globalIdx === activeIdx;
        const pop = spring({
          frame: Math.max(0, frame - w.startFrame),
          fps,
          config: { damping: 14, stiffness: 260, mass: 0.6 },
        });
        const scale = isActive ? interpolate(pop, [0, 1], [0.92, 1.1]) : 1.0;

        return (
          <span
            key={`${globalIdx}-${w.word}`}
            style={{
              fontFamily,
              fontSize,
              fontWeight: 800,
              lineHeight: 1.25,
              color: isActive ? "#111111" : textColor,
              backgroundColor: isActive ? activeColor : "rgba(17, 17, 17, 0.72)",
              padding: isActive ? "4px 14px" : "4px 10px",
              borderRadius: 10,
              transform: `scale(${scale})`,
              boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
              transition: "none",
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};
