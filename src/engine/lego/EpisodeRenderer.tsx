import React, { useMemo } from "react";
import { loadFont as loadKannada } from "@remotion/google-fonts/NotoSansKannada";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { OverlayLayer } from "../../components/studio/OverlayLayer";
import { SfxTrigger } from "../../components/studio/SfxTrigger";
import { StudioGrainAndVignette } from "../../components/studio/StudioGrainAndVignette";
import { FONTS, SPRINGS } from "../themes";
import type {
  EntryMode,
  EpisodeTimeline,
  MotionMode,
  SurfaceMode,
  TimelineShot,
} from "./types";

// Loaded once at module scope; @remotion/google-fonts caches woff2 files locally after
// the first cold build/render. Keep weights/subsets minimal to reduce bundle & cold-start cost.
const knFont = loadKannada("normal", {
  weights: ["600", "700", "800"],
  subsets: ["kannada", "latin"],
});

const DISPLAY_KN = `${knFont.fontFamily}, ${FONTS.display}`;
const MONO_KN = `${FONTS.mono}, ${knFont.fontFamily}`;

const SURFACES: Record<SurfaceMode, { bg: string; fg: string; muted: string; scrim: string }> = {
  "noir-dark": {
    bg: "linear-gradient(155deg, #101218 0%, #241018 100%)",
    fg: "#FFFFFF",
    muted: "rgba(255,255,255,0.78)",
    scrim: "linear-gradient(180deg, rgba(10,12,18,0.32) 0%, rgba(10,12,18,0.78) 100%)",
  },
  "archival-paper": {
    bg: "#F2EEE6",
    fg: "#111111",
    muted: "#3A3A3A",
    scrim: "linear-gradient(180deg, rgba(242,238,230,0.22) 0%, rgba(242,238,230,0.88) 100%)",
  },
  "blueprint-navy": {
    bg: "linear-gradient(160deg, #0D1729 0%, #15233B 100%)",
    fg: "#F5F7FA",
    muted: "rgba(235,242,255,0.78)",
    scrim: "linear-gradient(180deg, rgba(13,23,41,0.30) 0%, rgba(13,23,41,0.82) 100%)",
  },
  "red-alert": {
    bg: "linear-gradient(145deg, #2D0912 0%, #14070B 100%)",
    fg: "#FFFFFF",
    muted: "rgba(255,230,234,0.82)",
    scrim: "linear-gradient(180deg, rgba(35,8,14,0.28) 0%, rgba(18,5,8,0.84) 100%)",
  },
  "raw-photo": {
    bg: "#0A0A0D",
    fg: "#FFFFFF",
    muted: "rgba(255,255,255,0.84)",
    scrim: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.68) 100%)",
  },
};

/**
 * Parses frame numbers or DaVinci Resolve 30fps timecodes ("MM:SS:FF" or "01:MM:SS:FF").
 * Automatically strips the default 01: hour offset from Resolve timelines.
 */
export function parseTimecodeToFrame(at: number | string, fps = 30): number {
  if (typeof at === "number") return Math.max(0, Math.round(at));
  const parts = at.trim().split(":").map((n) => Number(n) || 0);
  if (parts.length === 4) {
    const [hh, mm, ss, ff] = parts;
    const adjH = hh === 1 ? 0 : hh;
    return Math.max(0, Math.round((adjH * 3600 + mm * 60 + ss) * fps + ff));
  }
  if (parts.length === 3) {
    const [mm, ss, ff] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * fps + ff));
  }
  if (parts.length === 2) {
    const [mm, ss] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * fps));
  }
  return Math.max(0, Math.round((parts[0] ?? 0) * fps));
}

function getCameraTransform(
  frame: number,
  dur: number,
  motion: MotionMode,
  shakeAt?: number
): string {
  const t = interpolate(frame, [0, Math.max(1, dur)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let scale = 1.04;
  let tx = 0;
  let ty = 0;
  let rot = 0;

  switch (motion) {
    case "push-in":
      scale = interpolate(t, [0, 1], [1.0, 1.09]);
      break;
    case "pull-out":
      scale = interpolate(t, [0, 1], [1.11, 1.01]);
      break;
    case "pan-left":
      scale = 1.08;
      tx = interpolate(t, [0, 1], [34, -34]);
      break;
    case "pan-right":
      scale = 1.08;
      tx = interpolate(t, [0, 1], [-34, 34]);
      break;
    case "tilt-up":
      scale = 1.09;
      ty = interpolate(t, [0, 1], [26, -26]);
      break;
    case "dutch-drift":
      scale = interpolate(t, [0, 1], [1.06, 1.12]);
      rot = interpolate(t, [0, 1], [-1.4, 1.2]);
      break;
    case "static-shake":
      scale = 1.03;
      break;
  }

  if (shakeAt !== undefined && frame >= shakeAt && frame < shakeAt + 8) {
    const dt = frame - shakeAt;
    const decay = 1 - dt / 8;
    tx += (dt % 2 === 0 ? 1 : -1) * 8 * decay;
    ty += (dt % 3 === 0 ? -1 : 1) * 5 * decay;
  }

  return `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotate(${rot}deg)`;
}

function getEntryStyle(
  frame: number,
  fps: number,
  entry: EntryMode
): React.CSSProperties {
  const sp = spring({ frame, fps, config: SPRINGS.snap });
  switch (entry) {
    case "slam": {
      const s = interpolate(sp, [0, 1], [1.45, 1]);
      return { opacity: interpolate(frame, [0, 4], [0, 1], { extrapolateRight: "clamp" }), transform: `scale(${s})` };
    }
    case "slide-up": {
      const y = interpolate(sp, [0, 1], [56, 0]);
      return { opacity: interpolate(frame, [0, 7], [0, 1], { extrapolateRight: "clamp" }), transform: `translate3d(0, ${y}px, 0)` };
    }
    case "mask-reveal": {
      const p = interpolate(sp, [0, 1], [100, 0]);
      return { clipPath: `inset(0 ${p}% 0 0)` };
    }
    case "cross-flash":
      return { opacity: interpolate(frame, [0, 5], [0.25, 1], { extrapolateRight: "clamp" }) };
    case "fade":
    default:
      return { opacity: interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" }) };
  }
}

const MediaLayer: React.FC<{
  src: string;
  objectPosition?: string;
}> = ({ src, objectPosition = "center center" }) => {
  const isVideo = /\.(mp4|webm|mov)$/i.test(src);
  if (isVideo) {
    return (
      <OffthreadVideo
        src={staticFile(src)}
        muted
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition }}
      />
    );
  }
  return (
    <Img
      src={staticFile(src)}
      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition }}
    />
  );
};

const LegoShot: React.FC<{
  shot: TimelineShot;
  dur: number;
  defaultAccent: string;
  danger: string;
}> = ({ shot, dur, defaultAccent, danger }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const layout = shot.layout ?? "full-bleed";
  const motion = shot.motion ?? "push-in";
  const entry = shot.entry ?? "slide-up";
  const surface = SURFACES[shot.surface ?? "noir-dark"];
  const accent = shot.accent ?? defaultAccent;
  const entryStyle = getEntryStyle(frame, fps, entry);
  const camTransform = getCameraTransform(frame, dur, motion, shot.shakeAt);

  const isSplit = layout === "left-split" || layout === "right-split";
  const isRightMedia = layout === "right-split";
  const stampSp = spring({ frame: Math.max(0, frame - 8), fps, config: SPRINGS.pop });
  const stampOpacity = frame >= 8 ? interpolate(frame, [8, 12], [0, 1], { extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ background: surface.bg, overflow: "hidden" }}>
      {/* Background media layer */}
      {shot.asset && !isSplit && layout !== "dossier" && (
        <div
          style={{
            position: "absolute",
            inset: -32,
            transform: camTransform,
            willChange: "transform",
          }}
        >
          <MediaLayer src={shot.asset} objectPosition={shot.objectPosition} />
        </div>
      )}

      {/* Atmospheric contrast scrim */}
      <AbsoluteFill style={{ background: surface.scrim, pointerEvents: "none" }} />

      {/* Split media frame */}
      {shot.asset && isSplit && (
        <div
          style={{
            position: "absolute",
            top: 96,
            bottom: 112,
            [isRightMedia ? "right" : "left"]: 96,
            width: 780,
            border: `4px solid ${surface.fg}`,
            boxShadow: `12px 12px 0px ${accent}`,
            overflow: "hidden",
          }}
        >
          <div style={{ width: "100%", height: "100%", transform: camTransform }}>
            <MediaLayer src={shot.asset} objectPosition={shot.objectPosition} />
          </div>
        </div>
      )}

      {/* Dossier framed card */}
      {shot.asset && layout === "dossier" && (
        <div
          style={{
            position: "absolute",
            right: 110,
            top: 130,
            width: 760,
            height: 620,
            padding: 16,
            background: "#FFFFFF",
            border: "4px solid #111111",
            boxShadow: "14px 14px 0px rgba(0,0,0,0.65)",
            transform: `rotate(1.8deg) ${camTransform}`,
          }}
        >
          <MediaLayer src={shot.asset} objectPosition={shot.objectPosition} />
        </div>
      )}

      {/* Optional transparent cutout hero */}
      {shot.cutout && (
        <Img
          src={staticFile(shot.cutout)}
          style={{
            position: "absolute",
            bottom: 0,
            right: layout === "right-split" ? 80 : undefined,
            left: layout === "left-split" ? 80 : undefined,
            maxHeight: 920,
            objectFit: "contain",
            filter: "drop-shadow(0 18px 36px rgba(0,0,0,0.55))",
            ...entryStyle,
          }}
        />
      )}

      {/* Cross-flash pulse */}
      {entry === "cross-flash" && frame < 7 && (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: interpolate(frame, [0, 7], [0.28, 0], { extrapolateRight: "clamp" }),
            pointerEvents: "none",
          }}
        />
      )}

      {/* 50/50 Kannada + English Text Block */}
      <div
        style={{
          position: "absolute",
          ...(layout === "center-focus" || layout === "stat-slam"
            ? { left: 96, right: 96, top: "50%", transform: "translateY(-50%)", textAlign: "center" as const }
            : isSplit
              ? {
                  [isRightMedia ? "left" : "right"]: 96,
                  width: 860,
                  top: "50%",
                  transform: "translateY(-50%)",
                  textAlign: isRightMedia ? ("left" as const) : ("right" as const),
                }
              : { left: 96, right: 96, bottom: 136, maxWidth: 1200 }),
        }}
      >
        <div style={entryStyle}>
          {shot.kicker && (
            <div
              style={{
                fontFamily: DISPLAY_KN,
                fontSize: 38,
                fontWeight: 700,
                color: accent,
                letterSpacing: "0.04em",
                marginBottom: 14,
                textShadow: shot.surface === "archival-paper" ? "none" : "0 4px 16px rgba(0,0,0,0.7)",
              }}
            >
              {shot.kicker}
            </div>
          )}

          {shot.title && (
            <div
              style={{
                fontFamily: DISPLAY_KN,
                fontSize: layout === "stat-slam" ? 176 : layout === "center-focus" ? 116 : 92,
                fontWeight: 800,
                lineHeight: 1.04,
                color: surface.fg,
                fontVariantNumeric: "tabular-nums",
                textShadow: shot.surface === "archival-paper" ? "none" : "0 8px 28px rgba(0,0,0,0.8)",
              }}
            >
              {shot.title}
            </div>
          )}

          {shot.subtitle && (
            <div
              style={{
                fontFamily: DISPLAY_KN,
                fontSize: 42,
                fontWeight: 600,
                color: surface.muted,
                marginTop: 18,
                lineHeight: 1.25,
              }}
            >
              {shot.subtitle}
            </div>
          )}

          {shot.source && (
            <div
              style={{
                fontFamily: MONO_KN,
                fontSize: 22,
                fontWeight: 700,
                color: surface.muted,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginTop: 22,
              }}
            >
              SOURCE: {shot.source}
            </div>
          )}
        </div>
      </div>

      {/* Optional Ink Stamp Slam */}
      {shot.stamp && (
        <div
          style={{
            position: "absolute",
            top: 120,
            right: 110,
            padding: "14px 34px",
            border: `7px solid ${danger}`,
            color: danger,
            fontFamily: FONTS.display,
            fontSize: 58,
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            opacity: stampOpacity,
            transform: `rotate(-9deg) scale(${interpolate(stampSp, [0, 1], [1.9, 1])})`,
            boxShadow: `0 0 0 3px rgba(0,0,0,0.25)`,
          }}
        >
          {shot.stamp}
        </div>
      )}

      {/* Optional single per-shot overlay */}
      {shot.overlay && <OverlayLayer overlay={shot.overlay} opacity={0.18} />}
    </AbsoluteFill>
  );
};

/**
 * Composable JSON-driven Kannada+English Episode Renderer.
 * Turns a compact ~200-line timeline.json into a full 5-8 min video
 * with near-zero AI token cost and zero cookie-cutter repetition.
 */
export const EpisodeRenderer: React.FC<{ timeline: EpisodeTimeline }> = ({ timeline }) => {
  const fps = timeline.fps ?? 30;
  const style = timeline.style ?? {};
  const accent = style.accent ?? "#FFD93D";
  const danger = style.danger ?? "#E5254D";

  // Single-pass timecode parsing so each shot.at is parsed exactly once per memo update.
  const resolvedShots = useMemo(() => {
    const parsedFrom = timeline.shots.map((shot) => parseTimecodeToFrame(shot.at, fps));
    return timeline.shots.map((shot, idx) => {
      const from = parsedFrom[idx];
      const nextFrom = idx + 1 < parsedFrom.length ? parsedFrom[idx + 1] : undefined;
      const dur =
        shot.dur ?? (nextFrom !== undefined && nextFrom > from ? nextFrom - from : 150);
      return { shot, from, dur };
    });
  }, [timeline.shots, fps]);

  // Build non-overlapping intervals for style.overlay so it never stacks on top of a shot.overlay
  // (guarantees max 1 atmospheric <OffthreadVideo> decoder per frame).
  const globalOverlaySpans = useMemo(() => {
    if (!style.overlay || resolvedShots.length === 0) return [];
    const totalEnd =
      timeline.durationInFrames ??
      Math.max(...resolvedShots.map((s) => s.from + Math.max(1, s.dur)));
    const blocked = resolvedShots
      .filter((s) => Boolean(s.shot.overlay))
      .map((s) => [s.from, s.from + Math.max(1, s.dur)] as const)
      .sort((a, b) => a[0] - b[0]);

    if (blocked.length === 0) {
      return [{ from: 0, dur: Math.max(1, totalEnd) }];
    }

    const spans: Array<{ from: number; dur: number }> = [];
    let cursor = 0;
    for (const [bStart, bEnd] of blocked) {
      if (bStart > cursor) {
        spans.push({ from: cursor, dur: bStart - cursor });
      }
      if (bEnd > cursor) {
        cursor = bEnd;
      }
    }
    if (cursor < totalEnd) {
      spans.push({ from: cursor, dur: totalEnd - cursor });
    }
    return spans;
  }, [style.overlay, resolvedShots, timeline.durationInFrames]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0D" }}>
      {timeline.audio && <Audio src={staticFile(timeline.audio)} volume={1} />}
      {timeline.bgm && (
        <Audio src={staticFile(timeline.bgm)} volume={timeline.bgmVolume ?? 0.18} />
      )}
      {timeline.sfx && timeline.sfx.length > 0 && <SfxTrigger events={timeline.sfx} />}

      {resolvedShots.map(({ shot, from, dur }, idx) => (
        <Sequence key={`${idx}-${from}`} from={from} durationInFrames={Math.max(1, dur)}>
          <LegoShot shot={shot} dur={dur} defaultAccent={accent} danger={danger} />
        </Sequence>
      ))}

      {style.overlay &&
        globalOverlaySpans.map((span, idx) => (
          <Sequence
            key={`global-ov-${idx}-${span.from}`}
            from={span.from}
            durationInFrames={span.dur}
          >
            <OverlayLayer
              overlay={style.overlay!}
              opacity={style.overlayOpacity ?? 0.14}
            />
          </Sequence>
        ))}

      <StudioGrainAndVignette
        grainOpacity={style.grainOpacity ?? 0.08}
        vignetteOpacity={style.vignetteOpacity ?? 0.34}
      />

      {style.badgeLabel && (
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 48,
            fontFamily: MONO_KN,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: accent,
            opacity: 0.9,
            pointerEvents: "none",
          }}
        >
          {style.badgeLabel}
        </div>
      )}
    </AbsoluteFill>
  );
};
