# Kannada YouTube Rendering Engine — Lean Rulebook

Auto-loaded every session. Kept short on purpose to save tokens.

## Core DNA
- **Language:** **Kannada-only** (no Telugu).
- **On-Screen Typography:** **50/50 Kannada + English** — numbers, dates, names & stamps in crisp English (`1925`, `$70,000`, `SOLD!`); hooks, kickers & subtitles in bold `Noto Sans Kannada` (`@remotion/google-fonts/NotoSansKannada`).
- **Format:** `1920x1080` @ `30fps` (or `1080x1920` Shorts, never cropped). Leave bottom `112px` clear for YouTube CC/scrubber.
- **Sync:** Use exact DaVinci Resolve 30fps timecodes (`01:MM:SS:FF` → auto-stripped by `parseTimecodeToFrame` or `npm run tc-to-json`).
- **Determinism:** Frame-driven only (`useCurrentFrame`, `interpolate`, `spring`). No `Math.random`, `setTimeout`, `setInterval`, `fetch`, or raw `<img>`.

## Fast & Low-Token Workflow (80/20 Hybrid)
1. **Scaffold:** `node scripts/new-video.mjs <NNN> <slug> <pillar> 16:9`
2. **80% of episode:** Edit `src/videos/<NNN-slug>/timeline.json` using composable Lego blocks via `<EpisodeRenderer>`:
   - `layout`: `full-bleed | left-split | right-split | center-focus | dossier | cutout-hero | stat-slam`
   - `motion`: `push-in | pull-out | pan-left | pan-right | tilt-up | dutch-drift | static-shake`
   - `entry`: `slam | slide-up | mask-reveal | cross-flash | fade`
   - `surface`: `noir-dark | archival-paper | blueprint-navy | red-alert | raw-photo`
3. **20% hero moments:** Hand-craft custom TSX only for 1–2 viral beats (hook/twist).
4. **Validate (0 tokens):** `npm run check-timeline -- src/videos/<NNN-slug>/timeline.json` (checks missing files, back-to-back repeats, >8s pacing).
5. **Anti-repetition:** Check `STORY_INDEX.json` + last 15 entries of `STYLE_HISTORY.json` before starting.
6. **Master fast:** `python scripts/master_video.py out/<raw>.mp4` (lossless `-c:v copy` + `-14 LUFS` audio in seconds).

## Performance Rules
- **Grain:** Always use `<StudioGrainAndVignette />` (cached `public/assets/grain_tile.png`). Never use live SVG `<feTurbulence>`.
- **Overlays:** Max 1 `<OffthreadVideo>` atmospheric overlay on top of a parallax clip.
- **Parallax (4GB VRAM):** Run `parallax/batch_render.py` sequentially; depth maps auto-cache in `.depth_cache/`.
