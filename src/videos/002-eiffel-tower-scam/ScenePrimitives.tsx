import React from "react";
import {
  AbsoluteFill,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS, SPRINGS } from "../../engine";

const SHARED = "videos/002-eiffel-tower-scam/shared";

/**
 * Full-bleed cinema plate supporting EITHER a static image (with smooth Ken Burns zoom/pan)
 * OR a Depth-Anything-V2 2.5D parallax MP4 clip.
 */
export const CinemaPlate: React.FC<{
  image?: string;
  parallaxClip?: string;
  parallaxFrames?: number;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: [number, number];
  panY?: [number, number];
  brightness?: number;
  contrast?: number;
  saturate?: number;
  vignetteStrength?: number;
  tintColor?: string;
  tintOpacity?: number;
}> = ({
  image,
  parallaxClip,
  parallaxFrames = 240,
  zoomFrom = 1.02,
  zoomTo = 1.11,
  panX = [0, 0],
  panY = [0, 0],
  brightness = 0.88,
  contrast = 1.06,
  saturate = 0.92,
  vignetteStrength = 0.62,
  tintColor = "#0B0D12",
  tintOpacity = 0.14,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(t, [0, 1], [zoomFrom, zoomTo]);
  const tx = interpolate(t, [0, 1], panX);
  const ty = interpolate(t, [0, 1], panY);

  const mediaStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    transform: `scale(${scale}) translate(${tx}px, ${ty}px)`,
    transformOrigin: "center center",
    filter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturate})`,
  };

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#0D0E12" }}>
      {parallaxClip ? (
        <Loop durationInFrames={parallaxFrames}>
          <OffthreadVideo
            src={staticFile(parallaxClip)}
            muted
            style={mediaStyle}
          />
        </Loop>
      ) : image ? (
        <Img src={staticFile(`${SHARED}/${image}`)} style={mediaStyle} />
      ) : null}

      {tintOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: tintColor,
            opacity: tintOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Cinema edge & bottom readability vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 38%, rgba(0,0,0,${vignetteStrength}) 100%)`,
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.58) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * True-alpha transparent cutout portrait with dramatic Vox-style depth shadow + spring slam.
 */
export const CutoutHero: React.FC<{
  file: "victor_lustig_cutout.png" | "andre_poisson_cutout.png" | "trans_cash_briefcase.png";
  side: "left" | "right" | "center";
  heightPct?: number;
  enterFrame?: number;
  dim?: number;
  flipX?: boolean;
  bottomPx?: number;
  glowColor?: string;
}> = ({
  file,
  side,
  heightPct = 90,
  enterFrame = 0,
  dim = 1,
  flipX = false,
  bottomPx = 0,
  glowColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - enterFrame);
  const progress = spring({
    frame: localF,
    fps,
    config: SPRINGS.snap,
  });

  // Subtle living breathing motion
  const breathY = Math.sin(frame * 0.05) * 3.5;
  const slideOffset = side === "left" ? -140 : side === "right" ? 140 : 0;
  const tx = interpolate(progress, [0, 1], [slideOffset, 0]);
  const ty = interpolate(progress, [0, 1], [50, 0]) + breathY;
  const opacity = interpolate(frame, [enterFrame, enterFrame + 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const posStyle: React.CSSProperties =
    side === "left"
      ? { left: 48 }
      : side === "right"
        ? { right: 48 }
        : { left: "50%", marginLeft: "-320px" };

  return (
    <div
      style={{
        position: "absolute",
        bottom: bottomPx,
        height: `${heightPct}%`,
        ...posStyle,
        opacity,
        transform: `translate(${tx}px, ${ty}px) scaleX(${flipX ? -1 : 1})`,
        transformOrigin: "bottom center",
        filter: `brightness(${dim}) drop-shadow(0 28px 46px rgba(0,0,0,0.78))${
          glowColor ? ` drop-shadow(0 0 28px ${glowColor})` : ""
        }`,
        pointerEvents: "none",
      }}
    >
      <Img
        src={staticFile(`${SHARED}/${file}`)}
        style={{ height: "100%", width: "auto", display: "block" }}
      />
    </div>
  );
};

/**
 * Heavy angled ink stamp slam with subtle shake feel.
 */
export const StampSlam: React.FC<{
  text: string;
  color: string;
  bgColor?: string;
  rotate?: number;
  startFrame?: number;
  fontSize?: number;
  style?: React.CSSProperties;
}> = ({
  text,
  color,
  bgColor = "rgba(18, 12, 14, 0.72)",
  rotate = -7,
  startFrame = 0,
  fontSize = 92,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame) return null;

  const s = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 12, stiffness: 280, mass: 0.7 },
  });
  const scale = interpolate(s, [0, 1], [2.4, 1]);
  const opacity = interpolate(frame, [startFrame, startFrame + 3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "inline-block",
        padding: "12px 34px",
        border: `8px solid ${color}`,
        borderRadius: 6,
        backgroundColor: bgColor,
        color,
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontSize,
        letterSpacing: "0.09em",
        lineHeight: 1.05,
        textTransform: "uppercase",
        transform: `rotate(${rotate}deg) scale(${scale})`,
        opacity,
        boxShadow: `10px 10px 0 rgba(0,0,0,0.55)`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/**
 * Bold Vox-style masked kinetic headline.
 */
export const ImpactLabel: React.FC<{
  kicker?: string;
  title: string;
  subtitle?: string;
  accent?: string;
  align?: "left" | "right" | "center";
  titleSize?: number;
  startFrame?: number;
  fontFamily?: string;
  style?: React.CSSProperties;
}> = ({
  kicker,
  title,
  subtitle,
  accent = "#FFD93D",
  align = "left",
  titleSize = 92,
  startFrame = 0,
  fontFamily,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: SPRINGS.snap,
  });
  const ty = interpolate(s, [0, 1], [48, 0]);
  const opacity = interpolate(frame, [startFrame, startFrame + 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        textAlign: align,
        opacity,
        transform: `translateY(${ty}px)`,
        maxWidth: 1020,
        ...style,
      }}
    >
      {kicker && (
        <div
          style={{
            display: "inline-block",
            backgroundColor: accent,
            color: "#111111",
            fontFamily: fontFamily ?? FONTS.mono,
            fontWeight: 800,
            fontSize: 28,
            letterSpacing: "0.08em",
            padding: "6px 18px",
            marginBottom: 18,
            textTransform: "uppercase",
            boxShadow: "6px 6px 0 rgba(0,0,0,0.65)",
          }}
        >
          {kicker}
        </div>
      )}
      <div
        style={{
          fontFamily: fontFamily ?? FONTS.display,
          fontWeight: 900,
          fontSize: titleSize,
          lineHeight: 1.08,
          color: "#FFFFFF",
          letterSpacing: "-0.01em",
          textTransform: "uppercase",
          textShadow: "0 10px 32px rgba(0,0,0,0.85)",
        }}
      >
        {title}
      </div>
      {subtitle && (
        <div
          style={{
            fontFamily: fontFamily ?? FONTS.mono,
            fontWeight: 700,
            fontSize: 38,
            color: accent,
            marginTop: 18,
            letterSpacing: "0.03em",
            textShadow: "0 4px 18px rgba(0,0,0,0.9)",
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};

/**
 * Vintage parchment dossier card built on our custom generated `vintage_doc_paper.jpg`.
 */
export const DossierPaper: React.FC<{
  width?: number;
  height?: number;
  rotate?: number;
  enterFrame?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  width = 1040,
  height = 680,
  rotate = -1.5,
  enterFrame = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: SPRINGS.pop,
  });
  const ty = interpolate(s, [0, 1], [120, 0]);
  const scale = interpolate(s, [0, 1], [0.92, 1]);
  const opacity = interpolate(frame, [enterFrame, enterFrame + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        transform: `translateY(${ty}px) rotate(${rotate}deg) scale(${scale})`,
        opacity,
        border: "4px solid #1A1612",
        boxShadow: "18px 18px 0 rgba(0,0,0,0.68)",
        overflow: "hidden",
        backgroundColor: "#ECE4D2",
        ...style,
      }}
    >
      <Img
        src={staticFile(`${SHARED}/vintage_doc_paper.jpg`)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
      {/* Yellow masking tape top strip */}
      <div
        style={{
          position: "absolute",
          top: -10,
          left: "50%",
          width: 220,
          height: 36,
          marginLeft: -110,
          backgroundColor: "rgba(255, 217, 61, 0.72)",
          transform: "rotate(-2deg)",
          boxShadow: "0 2px 6px rgba(0,0,0,0.22)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "54px 72px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/**
 * Top cinema micro-badge & thin progress bar (bottom 112px kept 100% clear for YouTube CC).
 */
export const CinemaChrome: React.FC<{
  badge: string;
  chapter: string;
  accent: string;
}> = ({ badge, chapter, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = (frame / Math.max(1, durationInFrames - 1)) * 100;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Ultra-thin top progress line */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: `${pct}%`,
          height: 5,
          backgroundColor: accent,
          boxShadow: `0 0 12px ${accent}`,
        }}
      />
      {/* Subtle archival case badge top-left */}
      <div
        style={{
          position: "absolute",
          top: 34,
          left: 56,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontFamily: FONTS.mono,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: "0.14em",
          color: "rgba(255,255,255,0.88)",
          textShadow: "0 2px 10px rgba(0,0,0,0.9)",
        }}
      >
        <span
          style={{
            display: "inline-block",
            width: 24,
            height: 4,
            backgroundColor: accent,
          }}
        />
        <span>{badge}</span>
        <span style={{ opacity: 0.45 }}>/</span>
        <span style={{ color: accent }}>{chapter}</span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Deterministic impact shake wrapper (only fires for 7 frames on big stamp hits).
 */
export const ImpactShake: React.FC<{
  hitFrames: number[];
  intensity?: number;
  children: React.ReactNode;
}> = ({ hitFrames, intensity = 9, children }) => {
  const frame = useCurrentFrame();
  let dx = 0;
  let dy = 0;
  for (const h of hitFrames) {
    const d = frame - h;
    if (d >= 0 && d < 8) {
      const decay = 1 - d / 8;
      dx += Math.sin(d * 2.9 + h) * intensity * decay;
      dy += Math.cos(d * 3.7 + h) * intensity * 0.75 * decay;
    }
  }
  return (
    <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px)` }}>
      {children}
    </AbsoluteFill>
  );
};
