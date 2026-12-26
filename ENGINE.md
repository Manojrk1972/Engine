# Vox-Plus Kannada Engine Documentation

Lean, aligned reference for the active **Kannada-only (`50/50 Kannada + English`)** Remotion engine.
*(Auto-loaded rulebook: [AGENTS.md](AGENTS.md). Legacy KN/TE episodes are archived in `archive/src-videos/`.)*

---

## 1. What the Engine Is Capable Of

| Capability | Details |
|---|---|
| **4 Pillar Visual Modes** | `economics` (Archival Cream `#F2EEE6`), `traps` (Dark Investigation `#141414 → #2A0F16`), `engineering` (Blueprint Navy `#15233B`), `origins` (Aged Sepia `#E9E4D9`) |
| **80/20 Hybrid Lego Renderer** | `EpisodeRenderer` turns a compact `timeline.json` into a full episode using 7 layouts, 7 camera motions, 5 entries, and 5 surfaces. Hand-craft custom TSX only for 1–2 hero beats. |
| **Dual Native Formats** | **`16:9` Long-Form** (`1920×1080 @ 30fps`) and **`9:16` Shorts** (`1080×1920 @ 30fps`), leaving bottom `112px` clear for YouTube CC/scrubber. |
| **50/50 Kannada + English** | Bold `Noto Sans Kannada` kickers/subtitles paired with `Plus Jakarta Sans` & `JetBrains Mono` English numbers, dates, and stamps (`1925`, `$70,000`, `SOLD!`). |
| **AI 2.5D Parallax (`parallax/`)** | `Depth-Anything-V2` CUDA pipeline converts flat AI images into moving 1080p clips with living motion (breathing, half-res focus rack, flicker, sway, mist drift), RAM+disk `.depth_cache/`, and auto-probed `h264_nvenc` / fast `libx264`. |
| **Studio Visual Toolkit** | `AnimatedMap` (d3-geo + TopoJSON), `PhysicsDrop` (deterministic `matter-js`), `HandDrawnMark` (`roughjs`), `CameraRig3D` (`@remotion/three`), `PhoneMockup`, `KineticCaptions` (O(log N) binary search), `MotionBlurCard`, and 15 `OverlayLayer` MP4s. |
| **Audio & Mastering** | Exact DaVinci Resolve 30fps timecodes (`01:MM:SS:FF`). Optional `SfxTrigger` (`public/sfx/`) + `AudioBed` (O(log N) auto-ducking). Final YouTube finish via `scripts/master_video.py` (`-c:v copy`, `-14 LUFS`, `-1.5 dB TP`). |
| **Zero-Token Validation** | `npm run check-timeline -- src/videos/<NNN-slug>/timeline.json` checks missing files, repeated combos, `>8s` pacing, and dual-overlay warnings. |

> **Note:** `align_script.py` and `get_timestamps.py` (Whisper) are **not** part of this repository. Sync uses exact DaVinci Resolve 30fps timecodes via `parseTimecodeToFrame` or `npm run tc-to-json`.

---

## 2. Fast Episode Workflow

1. **Anti-repetition check:** Inspect `STORY_INDEX.json` + last 15 entries of `STYLE_HISTORY.json`.
2. **Scaffold:** `node scripts/new-video.mjs <NNN> <slug> <pillar> 16:9`
3. **Drop inputs:** Voiceover (`public/videos/<NNN-slug>/kn/vo-kn.wav`) + AI images (`public/videos/<NNN-slug>/kn/`).
4. **Optional hero parallax:** Run `parallax/batch_render.py` on selected hero images only (saves to `public/parallax/<slug>/`).
5. **Edit & validate:** Update `src/videos/<NNN-slug>/timeline.json`, then run `npm run check-timeline -- src/videos/<NNN-slug>/timeline.json`.
6. **Lint & preview:** `npm run lint` → `npm run dev` (Remotion Studio).
7. **Render & master:** `npx remotion render <Id> out/<slug>_raw.mp4 --concurrency=4` → `python scripts/master_video.py out/<slug>_raw.mp4`.
8. **Log episode:** Append entry to `STORY_INDEX.json` and `STYLE_HISTORY.json`.

---

## 3. Core Exports

- **`src/engine/index.ts`**: `EpisodeRenderer`, `parseTimecodeToFrame`, `PILLAR_THEMES`, `LAYOUT`, `DEVICE_SAFE`, `VIDEO_FORMATS`, `FONTS`, `SPRINGS`, `SceneShell`, `CameraRig` (2D CSS), `PhotoFrame`, `SafeZoneGuide`, `Primitives`, `secToFrame`.
- **`src/components/studio/index.ts`**: `StudioGrainAndVignette`, `CameraRig3D` (also exported as `CameraRig` for backward compat), `ZPlane`, `MotionBlurCard`, `HandDrawnMark`, `PhysicsDrop`, `OverlayLayer`, `ParallaxScene`, `SfxTrigger`, `KineticCaptions`, `PhoneMockup`, `AudioBed`, `AnimatedMap`.
