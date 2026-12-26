import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

// Loaded once at module scope; @remotion/google-fonts caches woff2 files locally after
// the first cold build/render. Keep weights/subsets minimal to reduce bundle & cold-start cost.
const jakarta = loadJakarta("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

const mono = loadMono("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export const FONTS = {
  display: jakarta.fontFamily,
  mono: mono.fontFamily,
} as const;

export const LAYOUT = {
  width: 1920,
  height: 1080,
  fps: 30,
  safeX: 96,
  safeY: 96,
  frameInset: 12,
  chapterTop: 44,
  chapterLeft: 48,
  cardBorder: 3,
  cardShadow: 10,
} as const;

/**
 * Cross-device YouTube readability & safe-zone standards:
 * - Phone (~6"): Key readable text >= 36px, crisp high contrast, max 12 words/screen
 * - Tablet/Laptop: 12-column balance, >= 30% open whitespace
 * - TV (overscan): All critical elements inside 96px X / 54-96px Y title-safe bounds
 */
export const DEVICE_SAFE = {
  tvOverscanX: 96, // 5% of 1920
  tvOverscanY: 54, // 5% of 1080
  titleSafeX: 96,
  titleSafeY: 96,
  phoneMinTextPx: 36,
  captionClearBottom: 112, // Leaves breathing room for YouTube scrubber & CC tracks
  minWhitespacePct: 30,
} as const;

export type VideoFormatId = "16:9" | "9:16";

export const VIDEO_FORMATS = {
  "16:9": {
    width: 1920,
    height: 1080,
    fps: 30,
    safeX: 96,
    safeTop: 96,
    safeBottom: 112,
    chapterTop: 44,
    chapterLeft: 48,
  },
  "9:16": {
    width: 1080,
    height: 1920,
    fps: 30,
    safeX: 80,
    safeTop: 180,
    safeBottom: 220, // Clears Reels/Shorts buttons, handle & captions
    chapterTop: 116,
    chapterLeft: 80,
  },
} as const;

export const SPRINGS = {
  pop: { damping: 12, stiffness: 130, mass: 0.85 },
  snap: { damping: 15, stiffness: 220, mass: 0.75 },
  smooth: { damping: 18, stiffness: 110, mass: 1.0 },
} as const;

export type PillarId = "economics" | "traps" | "engineering" | "origins";

export type PillarTheme = {
  id: PillarId;
  bg: string;
  bgGradient?: string;
  surface: string;
  ink: string;
  inkSoft: string;
  accent: string;
  danger: string;
  structure: string;
  gain: string;
  grid: string;
  ghost: string;
  frameLine: string;
  tape: string;
  chapterText: string;
  chapterDash: string;
  grainOpacity: number;
  dark: boolean;
  showFrame: boolean;
};

export const CHANNEL_PALETTE = {
  paper: "#F2EEE6",
  paper2: "#E9E4D9",
  ink: "#111111",
  inkSoft: "#3A3A3A",
  white: "#FFFFFF",
  yellow: "#FFD93D",
  red: "#E5254D",
  navy: "#15233B",
  blueprintDeep: "#0D1729",
  green: "#1E9E5A",
  darkStart: "#141414",
  darkEnd: "#2A0F16",
  darkSurface: "#1E1E1E",
} as const;

export const PILLAR_THEMES: Record<PillarId, PillarTheme> = {
  economics: {
    id: "economics",
    bg: CHANNEL_PALETTE.paper,
    surface: CHANNEL_PALETTE.white,
    ink: CHANNEL_PALETTE.ink,
    inkSoft: CHANNEL_PALETTE.inkSoft,
    accent: CHANNEL_PALETTE.yellow,
    danger: CHANNEL_PALETTE.red,
    structure: CHANNEL_PALETTE.navy,
    gain: CHANNEL_PALETTE.green,
    grid: "rgba(17, 17, 17, 0.045)",
    ghost: "rgba(17, 17, 17, 0.055)",
    frameLine: "rgba(255, 217, 61, 0.65)",
    tape: "rgba(255, 217, 61, 0.74)",
    chapterText: CHANNEL_PALETTE.ink,
    chapterDash: CHANNEL_PALETTE.red,
    grainOpacity: 0.045,
    dark: false,
    showFrame: true,
  },
  traps: {
    id: "traps",
    bg: CHANNEL_PALETTE.darkStart,
    bgGradient: `linear-gradient(135deg, ${CHANNEL_PALETTE.darkStart} 0%, ${CHANNEL_PALETTE.darkEnd} 100%)`,
    surface: CHANNEL_PALETTE.darkSurface,
    ink: CHANNEL_PALETTE.white,
    inkSoft: "rgba(242, 238, 230, 0.72)",
    accent: CHANNEL_PALETTE.yellow,
    danger: CHANNEL_PALETTE.red,
    structure: CHANNEL_PALETTE.navy,
    gain: CHANNEL_PALETTE.green,
    grid: "rgba(242, 238, 230, 0.04)",
    ghost: "rgba(242, 238, 230, 0.04)",
    frameLine: "rgba(229, 37, 77, 0.45)",
    tape: "rgba(229, 37, 77, 0.55)",
    chapterText: CHANNEL_PALETTE.white,
    chapterDash: CHANNEL_PALETTE.yellow,
    grainOpacity: 0.07,
    dark: true,
    showFrame: false,
  },
  engineering: {
    id: "engineering",
    bg: CHANNEL_PALETTE.navy,
    bgGradient: `radial-gradient(circle at 65% 50%, ${CHANNEL_PALETTE.navy} 0%, ${CHANNEL_PALETTE.blueprintDeep} 100%)`,
    surface: "rgba(255, 255, 255, 0.08)",
    ink: CHANNEL_PALETTE.white,
    inkSoft: "rgba(242, 238, 230, 0.72)",
    accent: CHANNEL_PALETTE.yellow,
    danger: CHANNEL_PALETTE.red,
    structure: CHANNEL_PALETTE.navy,
    gain: CHANNEL_PALETTE.green,
    grid: "rgba(255, 255, 255, 0.075)",
    ghost: "rgba(255, 255, 255, 0.04)",
    frameLine: "rgba(255, 217, 61, 0.4)",
    tape: "rgba(255, 217, 61, 0.65)",
    chapterText: CHANNEL_PALETTE.white,
    chapterDash: CHANNEL_PALETTE.yellow,
    grainOpacity: 0.04,
    dark: true,
    showFrame: false,
  },
  origins: {
    id: "origins",
    bg: CHANNEL_PALETTE.paper2,
    surface: CHANNEL_PALETTE.white,
    ink: CHANNEL_PALETTE.ink,
    inkSoft: CHANNEL_PALETTE.inkSoft,
    accent: CHANNEL_PALETTE.yellow,
    danger: CHANNEL_PALETTE.red,
    structure: CHANNEL_PALETTE.navy,
    gain: CHANNEL_PALETTE.green,
    grid: "rgba(17, 17, 17, 0.045)",
    ghost: "rgba(17, 17, 17, 0.055)",
    frameLine: "rgba(255, 217, 61, 0.6)",
    tape: "rgba(255, 217, 61, 0.72)",
    chapterText: CHANNEL_PALETTE.ink,
    chapterDash: CHANNEL_PALETTE.red,
    grainOpacity: 0.055,
    dark: false,
    showFrame: true,
  },
};

export function getPillarTheme(pillar: PillarId): PillarTheme {
  return PILLAR_THEMES[pillar];
}
