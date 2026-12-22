import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CHANNEL_PALETTE, FONTS, LAYOUT, PillarTheme } from "./themes";

export type SceneShellProps = {
  theme: PillarTheme;
  chapterTag: string;
  ghostText?: string;
  rightRedTear?: boolean;
  leftNavyWedge?: boolean;
  gridSize?: number;
  children: React.ReactNode;
};

/**
 * Shared 3-layer channel shell keeping visual identity consistent across
 * every video and all 4 pillar modes.
 */
export const SceneShell: React.FC<SceneShellProps> = ({
  theme,
  chapterTag,
  ghostText = "",
  rightRedTear = false,
  leftNavyWedge = false,
  gridSize = 80,
  children,
}) => {
  const frame = useCurrentFrame();
  const gridX = (frame * 0.38) % gridSize;
  const gridY = (frame * 0.22) % gridSize;
  const ghostX = -(frame * 0.55) % 680;
  const gx = (frame * 17) % 90;
  const gy = (frame * 13) % 90;

  return (
    <AbsoluteFill
      style={{
        background: theme.bgGradient ?? theme.bg,
        overflow: "hidden",
      }}
    >
      {/* Layer 1: Scrolling Editorial Grid */}
      <div
        style={{
          position: "absolute",
          inset: -gridSize,
          backgroundImage: `linear-gradient(to right, ${theme.grid} 1px, transparent 1px), linear-gradient(to bottom, ${theme.grid} 1px, transparent 1px)`,
          backgroundSize: `${gridSize}px ${gridSize}px`,
          transform: `translate(${-gridX}px, ${-gridY}px)`,
        }}
      />

      {/* Giant Drifting Ghost Text */}
      {ghostText && (
        <div
          style={{
            position: "absolute",
            top: 130,
            left: -180,
            whiteSpace: "nowrap",
            fontFamily: FONTS.display,
            fontSize: 340,
            fontWeight: 800,
            letterSpacing: "0.04em",
            color: theme.ghost,
            transform: `translateX(${ghostX}px) rotate(-3deg)`,
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          {ghostText} &nbsp; {ghostText}
        </div>
      )}

      {/* Optional Right Crimson Halftone Torn Edge */}
      {rightRedTear && (
        <svg
          viewBox="0 0 540 1080"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: 480,
            height: 1080,
            pointerEvents: "none",
          }}
        >
          <defs>
            <pattern
              id="engine-halftone"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="4" cy="4" r="2.2" fill="rgba(17,17,17,0.16)" />
            </pattern>
          </defs>
          <polygon
            points="250,0 540,0 540,1080 110,1080 132,1010 116,950 152,885 138,815 176,745 160,675 200,600 184,525 224,450 206,380 242,305 222,235 258,155 240,85 268,25"
            fill={CHANNEL_PALETTE.white}
            opacity={0.85}
          />
          <polygon
            points="266,0 540,0 540,1080 128,1080 150,1010 134,950 170,885 156,815 194,745 178,675 218,600 202,525 242,450 224,380 260,305 240,235 276,155 258,85 286,25"
            fill={CHANNEL_PALETTE.red}
          />
          <polygon
            points="266,0 540,0 540,1080 128,1080 150,1010 134,950 170,885 156,815 194,745 178,675 218,600 202,525 242,450 224,380 260,305 240,235 276,155 258,85 286,25"
            fill="url(#engine-halftone)"
          />
        </svg>
      )}

      {/* Optional Bottom-Left Navy Structural Wedge */}
      {leftNavyWedge && (
        <svg
          viewBox="0 0 380 320"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: 350,
            height: 280,
            pointerEvents: "none",
          }}
        >
          <polygon
            points="0,30 34,64 72,118 112,148 158,198 206,232 256,278 318,320 0,320"
            fill={CHANNEL_PALETTE.navy}
          />
        </svg>
      )}

      {/* Layer 2 & 3: Scene Content */}
      {children}

      {/* Thin Channel Signature Frame Line */}
      {theme.showFrame && (
        <div
          style={{
            position: "absolute",
            inset: LAYOUT.frameInset,
            border: `3px solid ${theme.frameLine}`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Fixed Top-Left Chapter Tag */}
      <div
        style={{
          position: "absolute",
          top: LAYOUT.chapterTop,
          left: LAYOUT.chapterLeft,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontFamily: FONTS.mono,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: "0.14em",
          color: theme.chapterText,
          textTransform: "uppercase",
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            display: "inline-block",
            width: 28,
            height: 4,
            backgroundColor: theme.chapterDash,
          }}
        />
        {chapterTag}
      </div>

      {/* Subtle Procedural Film Grain */}
      <svg
        width="100%"
        height="100%"
        style={{
          position: "absolute",
          inset: -50,
          width: "calc(100% + 100px)",
          height: "calc(100% + 100px)",
          opacity: theme.grainOpacity,
          pointerEvents: "none",
          transform: `translate(${-gx * 0.2}px, ${-gy * 0.2}px)`,
        }}
      >
        <filter id="engine-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={3}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#engine-grain)" />
      </svg>
    </AbsoluteFill>
  );
};
