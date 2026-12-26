import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, staticFile } from "remotion";

export type OverlayId =
  | "drizzle_mist"
  | "night_rain_angled"
  | "monsoon_downpour"
  | "ground_fog_drift"
  | "windy_leaves_debris"
  | "floating_dust_motes"
  | "ash_embers_rising"
  | "incense_smoke_wisps"
  | "cobweb_vignette_sway"
  | "candle_lamp_flicker"
  | "lightning_flash_rare"
  | "tunnel_vignette_pulse"
  | "analog_film_grain"
  | "vhs_tracking_scanlines"
  | "entity_static_glitch";

export const OVERLAY_CATALOG: Record<
  OverlayId,
  { file: string; defaultBlend: React.CSSProperties["mixBlendMode"]; defaultOpacity: number }
> = {
  drizzle_mist: { file: "overlays/01_drizzle_mist.mp4", defaultBlend: "screen", defaultOpacity: 0.45 },
  night_rain_angled: { file: "overlays/02_night_rain_angled.mp4", defaultBlend: "screen", defaultOpacity: 0.45 },
  monsoon_downpour: { file: "overlays/03_monsoon_downpour.mp4", defaultBlend: "screen", defaultOpacity: 0.4 },
  ground_fog_drift: { file: "overlays/04_ground_fog_drift.mp4", defaultBlend: "screen", defaultOpacity: 0.35 },
  windy_leaves_debris: { file: "overlays/05_windy_leaves_debris.mp4", defaultBlend: "screen", defaultOpacity: 0.4 },
  floating_dust_motes: { file: "overlays/06_floating_dust_motes.mp4", defaultBlend: "screen", defaultOpacity: 0.4 },
  ash_embers_rising: { file: "overlays/07_ash_embers_rising.mp4", defaultBlend: "screen", defaultOpacity: 0.5 },
  incense_smoke_wisps: { file: "overlays/08_incense_smoke_wisps.mp4", defaultBlend: "screen", defaultOpacity: 0.35 },
  cobweb_vignette_sway: { file: "overlays/09_cobweb_vignette_sway.mp4", defaultBlend: "multiply", defaultOpacity: 0.5 },
  candle_lamp_flicker: { file: "overlays/10_candle_lamp_flicker.mp4", defaultBlend: "screen", defaultOpacity: 0.35 },
  lightning_flash_rare: { file: "overlays/11_lightning_flash_rare.mp4", defaultBlend: "screen", defaultOpacity: 0.55 },
  tunnel_vignette_pulse: { file: "overlays/12_tunnel_vignette_pulse.mp4", defaultBlend: "multiply", defaultOpacity: 0.45 },
  analog_film_grain: { file: "overlays/13_analog_film_grain.mp4", defaultBlend: "overlay", defaultOpacity: 0.25 },
  vhs_tracking_scanlines: { file: "overlays/14_vhs_tracking_scanlines.mp4", defaultBlend: "screen", defaultOpacity: 0.3 },
  entity_static_glitch: { file: "overlays/15_entity_static_glitch.mp4", defaultBlend: "screen", defaultOpacity: 0.35 },
};

export type OverlayLayerProps = {
  /** Named overlay from D:\Youtube_Studio\overlays (junctioned at public/overlays/). */
  overlay?: OverlayId;
  /** Optional custom filename inside public/ (overrides `overlay`). */
  src?: string;
  opacity?: number;
  blendMode?: React.CSSProperties["mixBlendMode"];
  playbackRate?: number;
  loop?: boolean;
  style?: React.CSSProperties;
};

/**
 * Drops any atmospheric video/image overlay from D:\Youtube_Studio\overlays
 * with configurable opacity and CSS mixBlendMode.
 */
export const OverlayLayer: React.FC<OverlayLayerProps> = ({
  overlay = "analog_film_grain",
  src,
  opacity,
  blendMode,
  playbackRate = 1,
  loop = true,
  style,
}) => {
  const meta = OVERLAY_CATALOG[overlay];
  const resolvedPath = src ?? meta.file;
  const resolvedOpacity = opacity ?? meta.defaultOpacity;
  const resolvedBlend = blendMode ?? meta.defaultBlend;

  if (!resolvedPath || resolvedOpacity <= 0) {
    return null;
  }

  const isImage = /\.(png|jpe?g|webp|gif)$/i.test(resolvedPath);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: resolvedOpacity,
        mixBlendMode: resolvedBlend,
        overflow: "hidden",
        ...style,
      }}
    >
      {isImage ? (
        <Img
          src={staticFile(resolvedPath)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : loop ? (
        <Loop durationInFrames={600}>
          <OffthreadVideo
            src={staticFile(resolvedPath)}
            muted
            playbackRate={playbackRate}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </Loop>
      ) : (
        <OffthreadVideo
          src={staticFile(resolvedPath)}
          muted
          playbackRate={playbackRate}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </AbsoluteFill>
  );
};
