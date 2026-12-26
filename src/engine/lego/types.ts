import type { OverlayId } from "../../components/studio/OverlayLayer";
import type { SfxEvent } from "../../components/studio/SfxTrigger";

export type LayoutMode =
  | "full-bleed"
  | "left-split"
  | "right-split"
  | "center-focus"
  | "dossier"
  | "cutout-hero"
  | "stat-slam";

export type MotionMode =
  | "push-in"
  | "pull-out"
  | "pan-left"
  | "pan-right"
  | "tilt-up"
  | "dutch-drift"
  | "static-shake";

export type EntryMode = "slam" | "slide-up" | "mask-reveal" | "cross-flash" | "fade";

export type SurfaceMode =
  | "noir-dark"
  | "archival-paper"
  | "blueprint-navy"
  | "red-alert"
  | "raw-photo";

export type TimelineShot = {
  /** Frame number OR DaVinci Resolve timecode ("MM:SS:FF" or "01:MM:SS:FF"). */
  at: number | string;
  /** Shot duration in frames at timeline fps (default 150 = 5s @ 30fps). */
  dur?: number;
  /** Composable layout Lego block. */
  layout?: LayoutMode;
  /** Camera motion Lego block. */
  motion?: MotionMode;
  /** Entry transition/animation Lego block. */
  entry?: EntryMode;
  /** Surface/background treatment Lego block. */
  surface?: SurfaceMode;
  /** Media path relative to public/ (.png/.jpg/.webp OR 2.5D parallax .mp4). */
  asset?: string;
  /** Optional transparent PNG cutout path relative to public/. */
  cutout?: string;
  /** Kannada/English kicker line above headline. */
  kicker?: string;
  /** Hero English/Kannada headline or big number. */
  title?: string;
  /** Supporting 50/50 Kannada+English subtitle line. */
  subtitle?: string;
  /** Optional tilted stamp slam label (e.g., "SOLD!", "SCAM", "1925"). */
  stamp?: string;
  /** Optional source attribution tag (mono). */
  source?: string;
  /** Per-shot accent override (hex). */
  accent?: string;
  /** Trigger micro-shake at local frame offset (e.g., 6). */
  shakeAt?: number;
  /** Override per-shot atmospheric overlay (single decoder max). */
  overlay?: OverlayId | null;
  /** Object position CSS for image/video framing. */
  objectPosition?: string;
};

export type EpisodeStyle = {
  palette?: string;
  accent?: string;
  danger?: string;
  grainOpacity?: number;
  vignetteOpacity?: number;
  overlay?: OverlayId | null;
  overlayOpacity?: number;
  badgeLabel?: string;
};

export type EpisodeTimeline = {
  id: string;
  fps?: number;
  width?: number;
  height?: number;
  /** Explicit total frames (auto-computed from last shot if omitted). */
  durationInFrames?: number;
  /** Main Kannada voiceover path relative to public/. */
  audio?: string;
  /** Optional background music path relative to public/. */
  bgm?: string | null;
  bgmVolume?: number;
  style?: EpisodeStyle;
  sfx?: SfxEvent[];
  shots: TimelineShot[];
};
