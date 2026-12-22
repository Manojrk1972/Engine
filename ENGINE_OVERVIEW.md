# Rendering Engine — Complete Technical Overview

## 1. Architecture Map

```
Rendering_Engine/
├── src/
│   ├── Root.tsx                      # Composition registry (KN / TE / 16:9 / 9:16)
│   ├── engine/                       # Vox-Plus foundation (themes, 2D CameraRig, SceneShell, Primitives)
│   ├── components/studio/            # 12 modular God-Mode studio components
│   │   ├── index.ts                  # Single barrel export
│   │   ├── StudioGrainAndVignette.tsx# Animated SVG feTurbulence film grain (3%-5%) + vignette
│   │   ├── CameraRig.tsx             # 3D <ThreeCanvas> Z-axis rig (z=0,-2,-5) + micro-shake
│   │   ├── MotionBlurCard.tsx        # <CameraMotionBlur> slide/wipe/stamp wrapper
│   │   ├── HandDrawnMark.tsx         # roughjs + evolvePath circles, underlines, arrows
│   │   ├── PhysicsDrop.tsx           # Deterministic per-frame matter-js coin/badge drops
│   │   ├── OverlayLayer.tsx          # Typed catalog for all 15 atmospheric overlays
│   │   ├── ParallaxScene.tsx         # Depth-Anything-V2 2.5D MP4 scene wrapper
│   │   ├── SfxTrigger.tsx            # Exact-frame <Audio> triggers from public/sfx/
│   │   ├── AnimatedMap.tsx           # d3-geo + topojson-client + world-atlas route maps
│   │   ├── PhoneMockup.tsx           # Animated chat/notification phone UI mockup
│   │   ├── KineticCaptions.tsx       # Word-by-word captions (9:16 Shorts/Reels ONLY)
│   │   └── AudioBed.tsx              # Auto-ducking background music/ambience bed
│   ├── audio/
│   │   └── toneFallback.ts           # Tone.Offline procedural SFX (only if public/sfx/ lacks a fit)
│   ├── assets/
│   │   └── sfx_manifest.json         # Full index of all 935 files in 1000+UR.FASTEDITOR SFX
│   └── videos/                       # Episode source folders
├── public/
│   ├── assets/                       # Reusable cutouts & logos
│   ├── overlays/                     # 15 atmospheric MP4 overlays (screen/overlay/multiply)
│   ├── parallax/                     # Rendered 2.5D parallax clips (gitignored)
│   ├── sfx/                          # 28 curated WAV/MP3 SFX (fast bundling)
│   └── videos/                       # Per-episode KN/TE voiceovers & images
├── parallax/                         # Depth-Anything-V2 CUDA pipeline scripts
│   ├── app.py                        # Gradio UI + depth estimation + warp renderer
│   ├── batch_render.py               # CLI batch renderer (1080p 30fps H.264)
│   ├── living_motion.py              # Breathing, focus rack, tremor, selective living motion
│   ├── requirements.txt
│   ├── run.bat
│   └── render_all.bat
├── scripts/
│   ├── master_video.py               # Two-pass FFmpeg mastering (-14 LUFS / -1.5 dB TP)
│   └── new-video.mjs                 # New episode scaffolder
├── get_timestamps.py                 # Voiceover timestamp extraction
├── align_script.py                   # Script-to-audio alignment
├── setup.bat                         # Fresh-laptop bootstrap
├── .gitignore                        # Keeps repo clean & GitHub-safe
└── .gitattributes                    # Git LFS rules for binary media
```

---

## 2. Core Editorial Rules

- **16:9 Long-Form YouTube:** **NO hardcoded bottom captions** (leaves the bottom `112px` clear for YouTube's built-in CC & scrubber). Use punchy on-screen kinetic numbers/keywords only when a beat calls for emphasis.
- **9:16 Shorts / Reels:** Use `<KineticCaptions />` only when burned-in captions are wanted.
- **4 GB VRAM Safety:** Keep `<MotionBlurCard samples={6} />`, avoid heavy full-screen 3D post-processing bloom/DOF passes, and run `parallax/batch_render.py` sequentially on one image at a time.
- **SFX Priority:** Always pick from curated `public/sfx/` via `<SfxTrigger />` first. Use `src/audio/toneFallback.ts` (`paper_tear`, `marker_scratch`, `sub_pulse`, `ui_ping`, `tension_riser`) only when the sample library has no suitable match.

---

## 3. End-to-End Episode Pipeline (KN + TE `.wav` + Images)

1. **Scaffold:** Create `src/videos/<NNN-slug>/` and `public/videos/<NNN-slug>/{kn,te,shared}/`.
2. **Timestamps:** Run `get_timestamps.py` / `align_script.py` separately for Kannada and Telugu `.wav` files → convert seconds to 30 fps frame cues.
3. **2.5D Parallax (optional per hero image):**
   ```powershell
   parallax\.venv\Scripts\python.exe parallax\batch_render.py --input-dir <img_folder> --output-dir public\parallax --preset "Slow Creep Forward" --duration 6 --breathing --living auto
   ```
4. **Compose Scenes:** Layer `<ParallaxScene />` / `<CameraRig />` + `<MotionBlurCard />` + `<HandDrawnMark />` + `<AnimatedMap />` / `<PhoneMockup />` + `<PhysicsDrop />` + `<OverlayLayer />` + `<StudioGrainAndVignette />`.
5. **Sound Design:** Add `<SfxTrigger events={[...]} />` aligned to exact beat frames and `<AudioBed voiceSegments={[...]} />` if using BGM.
6. **Verify:** `npx tsc --noEmit` → preview in `npm run dev`.
7. **Render & Master:**
   ```powershell
   npx remotion render <Slug>-KN out/<slug>_kn.mp4
   python scripts/master_video.py out/<slug>_kn.mp4 -o out/<slug>_kn_mastered.mp4
   ```

---

## 4. Curated SFX Event Aliases (`<SfxTrigger />`)

| Alias | Curated File | Best Used For |
| :--- | :--- | :--- |
| `stamp` | `sfx/stamp_deep.wav` | Heavy stamp slams + micro-shake |
| `whoosh` | `sfx/whoosh_soft.wav` | Fast card slides & transitions |
| `tick` | `sfx/tick_click_01.wav` | Counters, UI taps, list reveals |
| `tear` | `sfx/tear_swish.wav` | Crisp swipe/tear fallback |
| `pop` | `sfx/pop_bubble.mp3` | Badges, chat bubbles, chart dots |
| `riser` | `sfx/riser_quick.wav` | Build-up before major reveals |
| `hit` | `sfx/hit_boom_soft.wav` | Punchline / cliffhanger impact |
| `glitch` | `sfx/glitch_trans.wav` | Horror / tech cut transitions |
| `camera` | `sfx/camera_shutter.wav` | Photo evidence freeze-frames |
| `cash` | `sfx/cash_kaching.mp3` | Price / money / scam reveals |
| `bell` | `sfx/bell_clean.wav` | Notification / takeaway chime |
| `ambience` | `sfx/ambience_tension.mp3` | Tension bed for horror/mystery |

---

## 5. Atmospheric Overlays (`<OverlayLayer overlay="..." />`)

`drizzle_mist`, `night_rain_angled`, `monsoon_downpour`, `ground_fog_drift`, `windy_leaves_debris`, `floating_dust_motes`, `ash_embers_rising`, `incense_smoke_wisps`, `cobweb_vignette_sway`, `candle_lamp_flicker`, `lightning_flash_rare`, `tunnel_vignette_pulse`, `analog_film_grain`, `vhs_tracking_scanlines`, `entity_static_glitch`.
