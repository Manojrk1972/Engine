import React from "react";
import { AbsoluteFill } from "remotion";
import { CHANNEL_PALETTE, DEVICE_SAFE, FONTS } from "./themes";

/**
 * Optional dev-only overlay showing YouTube TV overscan (action-safe),
 * title-safe (96px), and bottom scrubber/caption clear zones.
 * Never leave enabled in final renders.
 */
export const SafeZoneGuide: React.FC<{ visible?: boolean }> = ({
  visible = false,
}) => {
  if (!visible) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 999 }}>
      {/* TV Overscan / Action-Safe (5% inset: 96px x 54px) */}
      <div
        style={{
          position: "absolute",
          left: DEVICE_SAFE.tvOverscanX,
          right: DEVICE_SAFE.tvOverscanX,
          top: DEVICE_SAFE.tvOverscanY,
          bottom: DEVICE_SAFE.tvOverscanY,
          border: `2px dashed ${CHANNEL_PALETTE.yellow}`,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 4,
            right: 8,
            fontFamily: FONTS.mono,
            fontSize: 16,
            fontWeight: 700,
            color: CHANNEL_PALETTE.yellow,
            backgroundColor: CHANNEL_PALETTE.ink,
            padding: "2px 6px",
          }}
        >
          TV ACTION SAFE
        </span>
      </div>

      {/* Title & Phone-Readable Safe Zone (96px all sides) */}
      <div
        style={{
          position: "absolute",
          left: DEVICE_SAFE.titleSafeX,
          right: DEVICE_SAFE.titleSafeX,
          top: DEVICE_SAFE.titleSafeY,
          bottom: DEVICE_SAFE.titleSafeY,
          border: `2px solid ${CHANNEL_PALETTE.red}`,
        }}
      >
        <span
          style={{
            position: "absolute",
            bottom: 4,
            right: 8,
            fontFamily: FONTS.mono,
            fontSize: 16,
            fontWeight: 700,
            color: CHANNEL_PALETTE.white,
            backgroundColor: CHANNEL_PALETTE.red,
            padding: "2px 6px",
          }}
        >
          TITLE / PHONE SAFE
        </span>
      </div>
    </AbsoluteFill>
  );
};
