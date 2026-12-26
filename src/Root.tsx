import React from "react";
import { Composition } from "remotion";
import { EpisodeRenderer, LAYOUT, type EpisodeTimeline } from "./engine";

const DEMO_TIMELINE: EpisodeTimeline = {
  id: "engine-test-30s",
  fps: LAYOUT.fps,
  width: LAYOUT.width,
  height: LAYOUT.height,
  durationInFrames: 900,
  audio: "test_k_v2_30s.wav",
  bgm: null,
  style: {
    palette: "traps",
    accent: "#FFD93D",
    danger: "#E5254D",
    grainOpacity: 0.08,
    vignetteOpacity: 0.34,
    overlay: "ground_fog_drift",
    overlayOpacity: 0.14,
    badgeLabel: "ENGINE TEST // 30S PREVIEW (NO RENDER)",
  },
  sfx: [
    { frame: 0, type: "hit_boom_soft", volume: 0.45 },
    { frame: 10, type: "stamp_deep", volume: 0.65 },
    { frame: 150, type: "whoosh_soft", volume: 0.5 },
    { frame: 295, type: "riser_quick", volume: 0.45 },
    { frame: 300, type: "glitch_trans", volume: 0.45 },
    { frame: 450, type: "whoosh_airy", volume: 0.5 },
    { frame: 460, type: "stamp_hit", volume: 0.6 },
    { frame: 600, type: "hit_sub_drop", volume: 0.55 },
    { frame: 750, type: "cash_kaching", volume: 0.5 },
    { frame: 760, type: "stamp_deep", volume: 0.6 },
  ],
  shots: [
    {
      at: "00:00:00",
      dur: 150,
      layout: "center-focus",
      motion: "push-in",
      entry: "slam",
      surface: "noir-dark",
      asset: "parallax/eiffel/eiffel_hero_fog.mp4",
      kicker: "ಕನ್ನಡ ಎಂಜಿನ್ ಟೆಸ್ಟ್!",
      title: "30 SEC DEMO",
      subtitle: "50-50 ಕನ್ನಡ + English • k_v2.wav",
      stamp: "LIVE!",
      accent: "#FFD93D",
      shakeAt: 8,
    },
    {
      at: "00:05:00",
      dur: 150,
      layout: "left-split",
      motion: "pan-right",
      entry: "slide-up",
      surface: "blueprint-navy",
      asset: "parallax/eiffel/paris_aerial_night_1925.mp4",
      kicker: "ವೇಗವಾದ ರೆಂಡರಿಂಗ್",
      title: "2.5D DEPTH",
      subtitle: "Optimized Pyramid + Async NVENC",
      source: "PARALLAX ENGINE V2",
      accent: "#FFD93D",
    },
    {
      at: "00:10:00",
      dur: 150,
      layout: "stat-slam",
      motion: "pull-out",
      entry: "cross-flash",
      surface: "red-alert",
      asset: "parallax/eiffel/lustig_shadow_silhouette.mp4",
      kicker: "ಬಂಡಲ್ ಗಾತ್ರ ಕಡಿತ",
      title: "-72.5%",
      subtitle: "609 MB → 167 MB in public/",
      stamp: "FAST!",
      accent: "#FFD93D",
      shakeAt: 6,
    },
    {
      at: "00:15:00",
      dur: 150,
      layout: "dossier",
      motion: "dutch-drift",
      entry: "mask-reveal",
      surface: "archival-paper",
      asset: "parallax/eiffel/hotel_crillon_room_1925.mp4",
      kicker: "ಕ್ಲೀನ್ ಲೇಔಟ್ ಬ್ಲಾಕ್ಸ್",
      title: "LEGO MODE",
      subtitle: "6 Shots • Zero Repetition • 0 Errors",
      source: "EPISODE RENDERER",
      accent: "#E5254D",
    },
    {
      at: "00:20:00",
      dur: 150,
      layout: "right-split",
      motion: "tilt-up",
      entry: "slide-up",
      surface: "raw-photo",
      asset: "parallax/eiffel/scrapyard_iron_pile.mp4",
      kicker: "ಜೀರೋ ಡೂಪ್ಲಿಕೇಟ್ಸ್",
      title: "0 MB",
      subtitle: "Active media duplicates eliminated",
      accent: "#FFD93D",
    },
    {
      at: "00:25:00",
      dur: 150,
      layout: "full-bleed",
      motion: "static-shake",
      entry: "fade",
      surface: "noir-dark",
      asset: "parallax/eiffel/victor_train_escape.mp4",
      kicker: "ಈಗ ಶುರು ಮಾಡೋಣ!",
      title: "READY!",
      subtitle: "Verify Audio + Pacing + Stamp Slams",
      stamp: "GO EP 004",
      accent: "#FFD93D",
      shakeAt: 10,
    },
  ],
};

const DemoLegoEpisode: React.FC = () => <EpisodeRenderer timeline={DEMO_TIMELINE} />;

/**
 * Clean Composition Registry (old episodes archived in archive/src-videos/).
 * Temporary 30s test preview mounted here for Studio verification only (not rendered/saved).
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="EngineTest30s"
      component={DemoLegoEpisode}
      durationInFrames={900}
      fps={LAYOUT.fps}
      width={LAYOUT.width}
      height={LAYOUT.height}
    />
  );
};
