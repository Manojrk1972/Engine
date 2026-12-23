# Rendering Engine — Complete Technical Overview

## 1. Architecture Map

```
Rendering_Engine/
├── src/
│   ├── Root.tsx                       # Composition registry (KN / TE / 16:9 / 9:16)
│   ├── engine/                        # Vox-Plus foundation (themes, CameraRig, SceneShell, Primitives)
│   ├── components/studio/             # Reusable studio components (OverlayLayer, HandDrawnMark, AnimatedMap, etc.)
│   └── videos/                        # Per-episode Remotion scene code
├── public/
│   ├── assets/                        # Reusable cutouts & logos
│   ├── overlays/                      # 15 atmospheric MP4 overlays (screen/overlay/multiply)
│   ├── parallax/                      # Rendered 2.5D parallax clips (gitignored, regenerated locally)
│   └── videos/                        # Per-episode KN/TE voiceovers & user-supplied images
├── parallax/                          # Depth-Anything-V2 CUDA pipeline scripts (RTX 3050 4GB safe)
│   ├── app.py                         # Gradio UI + depth estimation + warp renderer
│   ├── batch_render.py                # CLI batch renderer (1080p 30fps H.264)
│   └── living_motion.py               # Breathing, focus rack, tremor, selective living motion
├── scripts/
│   ├── master_video.py                # Two-pass FFmpeg mastering (-14 LUFS / -1.5 dB TP)
│   └── new-video.mjs                  # New episode scaffolder
├── STORY_INDEX.json                   # Master story log — prevents duplicate topics/characters/twists
├── STYLE_HISTORY.json                 # Visual/animation log (last 15 episodes checked for uniqueness)
├── setup.bat                          # Fresh-laptop bootstrap
├── .gitignore                         # Keeps repo clean & GitHub-safe
└── .gitattributes                     # Git LFS rules for binary media
```

---

## 2. Permanent Channel Editing DNA (Locked Rules)

1. **NO SFX & NO BGM:** Export **pure clean voiceover audio track only** (`vo-kn.wav` / `vo-te.wav`). The creator adds all SFX and music manually during final edit.
2. **NO Whisper / NO Auto-Alignment:** Do **not** use Whisper or acoustic DP guessing. The creator provides **exact DaVinci Resolve 30fps timecodes (`MM:SS:FF`)** (stripping the default `01:` hour offset automatically) for 1-frame-exact sync (`0.000` drift).
3. **User-Supplied Images Only (No Auto Image Generation):** The creator generates and drops cohesive images into `videos/<NNN-slug>/assets/shared/` using clean names:
   - `trans_*.png` for cutouts (always defringe with 3px inward choke + bright-edge color decontamination so there is zero white halo on dark scenes).
   - Descriptive names (e.g., `paris_aerial_night_1925.png`) for full-frame 16:9 scenes.
4. **50/50 Bilingual On-Screen Typography:** Keep **numbers, dates, names, and stamp slams in crisp English** (`1925`, `$70,000`, `SOLD!`, `ALCATRAZ`, `SALESPERSON`) and **hooks, kickers, and emotional subtitles in bold `Noto Sans Kannada` / `Noto Sans Telugu`** via `@remotion/google-fonts`.
5. **Rapid 5–10s Visual Pacing (~25–30 Cuts per 3:45):** No single static image lingers long. Use **Depth-Anything-V2 2.5D parallax** on hero shots and snappy Remotion zoom/pan/crop cuts on quick B-roll inserts.
6. **16:9 YouTube Safe Zones:** **NO hardcoded bottom captions** — leave bottom `112px` clear for YouTube's built-in CC & scrubber, and keep key text ≥ `36px`.
7. **Bilingual Anti-Reused-Content Rule (20–30% Visible Difference):** Shift palette/accent, mirror hero placement/camera pan direction, reverse dossier tilt, and sync cues independently for KN vs TE — logged in `manifest.json`.
8. **Anti-Repetition & Duplicate Check (Scale to 500+ Videos):**
   - Check **`STORY_INDEX.json`** before accepting/building any new video idea so topics, characters, and twists are never repeated.
   - Check the **last 15 entries in `STYLE_HISTORY.json`** and rotate away from repeating the same opening style, transitions, signature graphics, stamp style, and outro.
   - Log every completed episode in both JSONs.
9. **Preview Before Render:** Always run `npx tsc --noEmit` and open **Remotion Studio (`http://localhost:3000`)** for live approval *before* rendering full 1080p30 MP4s and running `master_video.py` (`-14 LUFS / -1.5 dB TP`).
10. **4 GB VRAM Safety:** Run `parallax/batch_render.py` sequentially on one image at a time; avoid heavy full-screen 3D bloom/DOF passes.

---

## 3. End-to-End Episode Pipeline

1. **Duplicate & Style Check:** Read `STORY_INDEX.json` + last 15 entries of `STYLE_HISTORY.json`.
2. **Scaffold:** `node scripts/new-video.mjs <NNN> <slug> <pillar> 16:9`
3. **Inputs from Creator:**
   - Kannada & Telugu `.wav` voiceovers + scripts
   - Exact **DaVinci Resolve 30fps timecodes** (`MM:SS:FF`)
   - Cohesive image pack (`assets/shared/`, with `trans_*.png` for cutouts)
4. **Prep Cutouts & Parallax:**
   - Defringe `trans_*.png` cutouts to true-alpha PNGs (3px inward choke + edge cleanup).
   - Render 2.5D parallax on selected hero shots:
     ```powershell
     D:\Youtube_Studio\parallex\.venv\Scripts\python.exe parallax\batch_render.py --input-dir <img_folder> --output-dir public\parallax\<slug> --preset "Slow Creep Forward" --duration 7 --breathing --living auto
     ```
5. **Compose Scenes (Pure VO Only):** Wire exact DaVinci frame cues, 50/50 KN/TE + English typography, rapid 5–10s cuts, and atmospheric overlays (`OverlayLayer`). **No SFX, no BGM.**
6. **Verify & Preview:** `npx tsc --noEmit` → `npx remotion studio --port=3000`.
7. **Render & Master:**
   ```powershell
   npx remotion render <Slug>-KN out/<slug>_kn_raw.mp4 --concurrency=4
   python scripts/master_video.py out/<slug>_kn_raw.mp4 -o out/<slug>_kn_MASTERED.mp4
   ```
8. **Log Episode:** Append entry to `STORY_INDEX.json` and `STYLE_HISTORY.json`, then commit & push.

---

## 4. Atmospheric Overlays (`<OverlayLayer overlay="..." />`)

`drizzle_mist`, `night_rain_angled`, `monsoon_downpour`, `ground_fog_drift`, `windy_leaves_debris`, `floating_dust_motes`, `ash_embers_rising`, `incense_smoke_wisps`, `cobweb_vignette_sway`, `candle_lamp_flicker`, `lightning_flash_rare`, `tunnel_vignette_pulse`, `analog_film_grain`, `vhs_tracking_scanlines`, `entity_static_glitch`.
