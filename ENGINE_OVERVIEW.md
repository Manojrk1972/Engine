# Rendering Engine — Technical Overview

> **Single source of truth:** See [AGENTS.md](AGENTS.md) for active Kannada-only rules & fast 80/20 workflow.

## 1. Architecture Map

```
Rendering_Engine/
├── src/
│   ├── Root.tsx                       # Composition registry
│   ├── engine/                        # Core themes, SceneShell, CameraRig (2D), Primitives, lego/EpisodeRenderer
│   ├── components/studio/             # OverlayLayer, AnimatedMap, PhysicsDrop, HandDrawnMark, CameraRig3D, SfxTrigger, AudioBed, etc.
│   ├── audio/                         # toneFallback.ts (procedural SFX)
│   └── videos/                        # Per-episode timeline.json (+ optional custom hero TSX)
├── public/
│   ├── assets/                        # Cached grain_tile.png & reusable cutouts/logos
│   ├── overlays/                      # 15 atmospheric MP4 overlays (max 1 decoder active per frame)
│   ├── parallax/                      # Rendered 2.5D parallax clips (gitignored)
│   ├── sfx/                           # 28 optional SFX clips (for SfxTrigger)
│   └── videos/                        # Per-episode KN voiceovers & AI images
├── parallax/                          # Depth-Anything-V2 CUDA + Living Motion pipeline (for hero AI images)
│   ├── app.py                         # Gradio UI + shared RAM/disk depth cache + auto NVENC/x264 encoder
│   ├── batch_render.py                # CLI batch renderer (streamed SHA-256 hashing + .depth_cache/)
│   └── living_motion.py               # Breathing, half-res focus rack, tremor, flicker, sway, drift
├── scripts/
│   ├── new-video.mjs                  # New Kannada episode scaffolder
│   ├── check-timeline.mjs             # Zero-token validator (assets, repeats, >8s pacing, overlay check)
│   ├── tc-to-json.mjs                 # DaVinci Resolve 30fps timecode -> frame converter
│   └── master_video.py                # Fast lossless FFmpeg mastering (-c:v copy, -14 LUFS / -1.5 dB TP)
├── archive/                           # Archived legacy episodes (002, 003)
├── STORY_INDEX.json                   # Prevents duplicate topics/characters/twists
└── STYLE_HISTORY.json                 # Last 15 episodes checked for visual rotation
```

## 2. Locked Production Rules (Summary)

1. **Kannada-only** channel with **50/50 Kannada + English** typography (`Noto Sans Kannada` + `Plus Jakarta Sans`/`JetBrains Mono`).
2. **Exact DaVinci Resolve 30fps timecodes (`01:MM:SS:FF`)** — no Whisper / auto-alignment.
3. **Audio flexibility:** Default pure VO, with optional `SfxTrigger` + `AudioBed` wired into `EpisodeRenderer` when needed.
4. **Performance:** Always use `<StudioGrainAndVignette />` (cached `grain_tile.png`), max 1 atmospheric `<OffthreadVideo>` overlay per frame (`EpisodeRenderer` auto-mutes `style.overlay` during shots with `shot.overlay`).
5. **Hero parallax:** Use `parallax/batch_render.py` on hero AI images only; quick cuts animate directly inside Remotion at zero prep cost.
6. **Verify before render:** `npm run check-timeline -- <timeline.json>` → `npm run lint` → preview in Remotion Studio (`npm run dev`).

## 3. Atmospheric Overlays (`<OverlayLayer overlay="..." />`)

`drizzle_mist`, `night_rain_angled`, `monsoon_downpour`, `ground_fog_drift`, `windy_leaves_debris`, `floating_dust_motes`, `ash_embers_rising`, `incense_smoke_wisps`, `cobweb_vignette_sway`, `candle_lamp_flicker`, `lightning_flash_rare`, `tunnel_vignette_pulse`, `analog_film_grain`, `vhs_tracking_scanlines`, `entity_static_glitch`.
