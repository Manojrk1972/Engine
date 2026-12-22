# Vox-Plus + VoxDocWide Rulebook (Project Single Source of Truth)

This file is automatically read at the start of every session in `d:\remotion\phone-lag-demo`. Whenever asked to create or update a video, **follow these rules strictly before writing any scene code**. When a quick idea clashes with a rule, **the rules win**.

**Base style reference:** `src/videos/VoxDocWide/` (`out/VoxDocWide.mp4`) combined with the **Vox-Plus Rulebook v1.0** below.

---

## 1. The 12 Golden Rules

1. **One idea per screen.**
2. **Every visual change lands on a spoken word** (3 to 6 frames before the word).
3. **Something changes every 2 to 3 seconds.** Nothing sits static longer than 2.5s. Nothing is blank longer than 0.5s.
4. **Max 3 elements animating at the same moment.**
5. **Every number on screen comes from `data.json`.** Never typed by hand inside a scene.
6. **Only palette tokens from `theme.ts`.** No random hard-coded hex colors in scenes.
7. **Max 2 font families on screen** (`Plus Jakarta Sans` + `JetBrains Mono`). **All on-screen text is English only** (no Kannada or Telugu script as live text).
8. **All readable text is at least `32px`**, inside the **`96px` safe margin** on all sides.
9. **Color meaning:** Yellow = the answer. Red = pain or conflict. Navy = structure. Green = gain (rare, max once per chapter).
10. **All images share one treatment family** (white mat, ink border, bottom-right hard shadow, seeded tilt within ±2.5°, grain).
11. **Frame-driven animation only** (`useCurrentFrame`, `interpolate`, `spring`). **No CSS transitions/animations, no `setTimeout`/`setInterval`, no `Math.random`.**
12. **If QA fails, the render is blocked.**

---

## 2. Technical Specs

| Item | Value |
|---|---|
| Canvas | `1920 x 1080` (16:9) |
| Frame rate | `30 fps` (all timings below are in frames at 30fps) |
| Codec | H.264, `yuv420p`, CRF 16–18 |
| Audio | AAC 320 kbps, 48 kHz (voiceover: -15 to -14 LUFS, true peak max -1 dBTP) |
| Safe margin | `96px` on all sides |
| Grid | 12 columns, `24px` gutters; spacing in multiples of `8px` |
| Shorts version | Separate `1080 x 1920` layout, **never** a crop of the 16:9 |

---

## 3. Color System (`theme.ts` tokens — 60-30-10 rule)

60% paper, 30% ink & white, 10% accent (yellow / red).

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F2EEE6` | Main background |
| `paper2` | `#E9E4D9` | Alternate background, panels |
| `ink` | `#111111` | Headlines, borders, hard offset shadows |
| `inkSoft` | `#3A3A3A` | Body text, captions |
| `white` | `#FFFFFF` | Cards, photo frames, logo plates |
| `yellow` | `#FFD93D` | Key number, answer box, highlight underline, circles behind cutouts |
| `red` | `#E5254D` | Torn-paper edge, danger numbers, loss, warnings, chapter emphasis word |
| `navy` | `#15233B` | Corner wedges, footer bars, structural shapes |
| `green` | `#1E9E5A` | Profit or gain only. Max once per chapter |
| `darkBg` | `#141414` → `#2A0F16` | Dramatic scenes: hook, twist, cliffhanger |
| `gridLine` | `ink` at `4%` opacity | Background scrolling grid |
| `ghostText` | `ink` at `5%–7%` opacity | Giant background drifting words and numbers |

**Color rules:**
- Text on `yellow` is **always** `ink` (contrast > 12:1).
- White text on `red` is allowed **only** for large text (`60px+`).
- Never put `red` text on `navy` or `yellow` on `white`.
- Max 1 hero accent per scene (yellow or red); the other is supporting.
- Dark scenes use white text with a yellow underline. Never mix dark and paper in the same shot except during a transition.

---

## 4. Typography & Language Policy

- **Headlines & Hero Numbers:** `Plus Jakarta Sans` ExtraBold (`800`). Use `fontVariantNumeric: "tabular-nums"` for any counting number.
- **Labels, Tags, Sources:** `JetBrains Mono`, uppercase, `letter-spacing: 0.12em`.
- Load with `@remotion/google-fonts` and wait for fonts to load before rendering.
- **Type scale at 1080p:**
  - Hero number: `160–240px`, weight `800` (one per screen)
  - Headline: `96–120px`, weight `800`, max 6 words / 2 lines, line-height `1.0–1.05`, tracking `-0.02em`
  - Subhead: `48–64px`, weight `700`
  - Body / caption: `36–44px`, weight `600`, max 12 words per screen
  - Mono label / source: `22–28px`, weight `500` (decoration/credits only, never key info)
  - Ghost text: `300–420px`, weight `800`, rotated `2°–4°`
- **All on-screen text is English only** (headlines, numbers, labels, chapter tags, sources). Regional meaning comes from the Kannada/Telugu voiceover + separate `.srt` caption files (never burned in). Use `en-IN` number formatting (`₹20,000`, `1,00,000`).
- Regional-script items (newspaper headline, shop board) go in as images/screenshots inside the standard photo frame, never as live text.

---

## 5. VoxDocWide Base Visual DNA & Layout Rules

Every video keeps the signature **VoxDocWide** documentary collage look:
- **3-layer parallax:**
  1. Background (`0.4x` drift): `paper` `#F2EEE6`, subtle grain, scrolling `80px` grid (`gridLine`), giant rotated `ghostText` (`5%–7%` opacity).
  2. Midground (`1.0x`): Editorial cards, torn-paper halftone crimson edge on the right (for Reality Check scenes), navy wedge in the bottom-left corner, yellow sun circle behind cutouts.
  3. Foreground (`1.3x`): Hero number, kinetic headline, sweeping yellow underline, self-drawing dashed SVG arrows.
- **Chapter tag:** Fixed top-left at `(48, 44)` — red dash + mono text (e.g., `03 / THE SQUEEZE`).
- **Thin yellow frame line:** Inset `12px` around the screen.
- **Hero placement:** Left or right third (never dead center unless it is a title card). Keep at least `25%` empty space.
- **Continuous `<CameraRig>`:** Slow Ken Burns push-in **`1.00 → 1.06`** (never more than `1.06`), subtle focal panning, and impact camera shake **6–8 frames, max `8px`** only on shock numbers/slams.

---

## 6. Image & Footage Treatment Family

- **Photo frame:** White mat `12px`, `3px` `ink` border outside, hard offset shadow `10px 10px 0px #111111` (no blur, top-left light). Corner radius `0px` (sharp editorial). Rounded `8px` only for icon chips.
- **Tilt:** Seeded (never `Math.random`) between `-2.5°` and `+2.5°`.
- **Label tag:** Small `ink` rectangle at bottom-left of the frame with white mono uppercase text (e.g., `RETAILER`).
- **Tape strip:** Semi-transparent yellow tape on one top corner of framed photos.
- **Cutouts (people, products):** Clean background removal, `10px` white sticker outline + `2px` `ink` outer stroke, placed over a yellow circle or `paper2` panel.
- **Color vs B&W:** Present-day/products/people = full color + slight contrast boost. Stock B-roll = desaturate 10–20% + 3–4% grain. History/archive = B&W or sepia duotone. Negative/past = B&W + 15% red tint multiply. Logos = original colors on a white plate, never recolored or stretched.
- **Quality & legal:** Source resolution ≥ 2x on-screen size. Every image gets `alt` text and license/credit info in `data.json`. Indian maps **must** use the official Survey of India boundary.

---

## 7. Motion Rules (30fps)

- Enter slower than exit (`exit = 70%` of enter time). Ease-out arriving, ease-in leaving (except linear background drift).
- Stagger groups by `4–6` frames.
- **Catalog:**
  - Slide-fade in: `12–18` frames (`40px`, ease-out cubic)
  - Pop-in (cards/stickers): spring `damping: 12, stiffness: 120`, scale `0.85 → 1`, `2°` tilt settle
  - Number count-up: `30–45` frames, ease-out, tabular digits, lands on exact value + 6-frame pulse `1.0 → 1.06`
  - Underline draw: `10–15` frames, left to right
  - Highlight sweep: `12` frames, yellow box behind keyword
  - Word-by-word reveal: `3–5` frames per word, slide up `20px` with mask
  - Torn-paper wipe: `15–20` frames between chapters
  - Whip/push: `8–10` frames, max once per `10s`
  - Float idle (cutouts only): loop `90–120` frames, `±6px`
  - Dashed line draw: `15–25` frames (`strokeDashoffset`)
  - Bar grow: `20–30` frames, stagger `4` frames
  - Shrink/squeeze: `20–30` frames for loss
  - Camera shake: `6–8` frames, max `8px`, impact moments only
- **Motion bans:** No spinning text, no bounce on body text, no glitch effects, no lens flares, no 3D flips.

---

## 8. Data Integrity, File Structure & Bilingual Workflow

Every new video folder (`src/videos/<VideoName>/`) must separate data, copy, math, and components:
- `data.json` — Every figure, range, source (2-source rule), source date, `estimated` flag, and image `alt` + credit.
- `content.en.json` — All English on-screen headlines, labels, chapter tags, and cue IDs.
- `script.kn.json` & `script.te.json` — Kannada and Telugu voiceover scripts with cue timestamps.
- `calc.ts` — Pure math functions (`margin`, `percent`, `profit`, `formatINR`, etc.) with unit tests; range assertion `low <= high`.
- `schema.ts` — Zod schema validating composition props.
- `theme.ts` — All color, font, spacing, and spring tokens.
- `CameraRig.tsx`, `BackgroundLayer.tsx`, reusable scene templates (Title card, Big number, Compare 2, Card stack, Waterfall, Process flow, Timeline, Map, Chart, Cutout + callouts, Footage frame, Source card, Cliffhanger end card).
- **Timeline length:** Driven by voiceover duration (via `calculateMetadata` / exact waveform analysis).

---

## 9. Audio & QA Gate (Blocks Render)

- **Audio targets:** Voiceover `-15 to -14 LUFS`, true peak `≤ -1 dBTP`. Optional instrumental music `-12 to -15 dB` under voice (90–110 BPM). Max 1 subtle SFX per major visual event (`-20 to -14 dB`).
- **Pre-render QA (`npm run qa`):**
  - TypeScript strict check (`tsc --noEmit`), zero errors
  - ESLint (`eslint`), zero errors
  - Unit tests for `calc.ts` + verify every displayed number equals `data.json`
  - Fail on: `Math.random`, `setTimeout`, `setInterval`, CSS `transition`/`animation`, `fetch` inside scenes, hard-coded hex colors outside `theme.ts`, readable font sizes `< 32px`, live Kannada/Telugu text on screen
  - Verify Remotion-only media components (`Img`, `OffthreadVideo`, `Audio`) and all asset paths exist
  - Render start/middle/end stills of every scene + contact sheet to verify safe area (`96px`), overflow, contrast (`4.5:1` / `3:1` for `60px+`), max 3 simultaneous animations
- **Post-render checks (if `ffmpeg`/`ffprobe` installed):** Verify `1920x1080`, `30fps`, `h264`, `yuv420p`, AAC, black/freeze/silence detection, loudness.

---

## 10. Ready-Made Engine (`src/engine/`) & One-Shot Production Workflow

Whenever the user asks to generate a new video (even in a brand-new chat), **DO NOT rebuild core primitives from scratch**. Import directly from `src/engine/`:
- `getPillarTheme(pillar)` — 4 channel pillar modes (`economics`, `traps`, `engineering`, `origins`) preserving one unmistakable channel backbone (`Plus Jakarta Sans` + `JetBrains Mono`, hard offset shadows, `96px` safe margin, chapter tag at `(48, 44)`, archival film grain) while shifting color mood per topic.
- `CameraRig` — Continuous Ken Burns `1.00 → 1.06` push-in, focal pan, `≤ 8px` impact shake.
- `SceneShell` — 3-layer grid, drifting ghost text, optional `rightRedTear` / `leftNavyWedge`, frame border, chapter tag, film grain.
- `PhotoFrame` — Standard white-mat frame, `3px` ink border, `10px 10px 0px` hard shadow, seeded tilt `±2.5°`, yellow tape, mono label tag, `color`/`broll`/`archive` treatment.
- `MaskHeadline`, `InkStamp`, `DashedArrow`, `HighlightUnderline`, `SourceBadge` — Signature editorial primitives.

### Reference Engine Entry
- All reusable primitives and pillar presets live in `src/engine/` (import from `../../engine`).
- Use `DEVICE_SAFE` tokens and the optional dev-only `<SafeZoneGuide visible />` overlay when checking layouts.

### Cross-Device YouTube Standards (Phone · Tablet · Laptop · TV)
Every video MUST look crisp, uncluttered, and effortlessly readable on ALL 4 device classes:
1. **Phone (~6" portrait/landscape):** Key readable text **`≥ 36px`** (`DEVICE_SAFE.phoneMinTextPx`), high contrast (`≥ 4.5:1`), max 1 focal visual + 6–12 words on screen so nothing feels cramped on tiny screens.
2. **TV (Overscan):** Keep all critical headlines, numbers, and badges inside the **`96px` X / `54–96px` Y title-safe box** (`DEVICE_SAFE.titleSafeX/Y`), and clear the bottom **`112px`** (`DEVICE_SAFE.captionClearBottom`) for YouTube's scrubber bar and separate Kannada/Telugu CC caption tracks.
3. **Tablet & Laptop:** Align cleanly to the 12-column grid with **`≥ 30%` open whitespace**, crisp `3px` ink borders, and sharp `10px` hard offset shadows that survive YouTube H.264 compression without muddying.
4. **Never leave `<SafeZoneGuide visible />` enabled in final renders.**

### Default One-Shot Flow When User Gives Assets + Voiceover + Script
1. **Scaffold per-video subfolder** via `node scripts/new-video.mjs <num> <slug> <pillar> <16:9|9:16>` (creates `videos/<num>-<slug>/` for assets, `data.json`, `content.en.json`, `script.kn.json`, `script.te.json`, `manifest.json`, and `renders/kn|te/` + `src/videos/<num>-<slug>/` for code) so every project stays monetization-audit ready from Day 1.
2. **Generate EXACT word-level timestamps FIRST (MANDATORY — never guess or use silence-only timing!):**
   - **Recommended for Kannada / Telugu (0.3s, zero hallucinations):** `python align_script.py --audio <wav> --script <script.txt> --lang <kn|te> --output <timestamps.json>` — deterministic acoustic-pause DP forced aligner using 10ms RMS energy valleys + phonetic-weighted word distribution.
   - **Fallback / English / no-script audio:** `python get_timestamps.py --audio <wav> --lang <kn|te|en> --output <timestamps.json>` (tuned for RTX 3050 4GB: `model="medium"`, `device="cuda"`, `compute_type="int8_float16"`, `word_timestamps=True`).
   - Use `secToFrame` / `localFrameFromSec` from `src/engine` so **every pop-up, stamp, card, number, and SFX lands 3 frames before the exact spoken word** (zero elements showing up early and waiting!).
3. **Select format & Pillar Mode** (`16:9` vs `9:16` via `VIDEO_FORMATS`, plus `economics` / `traps` / `engineering` / `origins`). Adjust accent emphasis freely while keeping the channel's signature DNA consistent.
4. **Invent fresh, non-repetitive visual metaphors** tailored to that specific script (never copy-paste the exact same layout sequence across videos!).
5. **Bilingual Anti-Reused-Content Rule (`kn` vs `te`):** When creating the second language version of the same concept, introduce **20–30% meaningful visible difference** (subtle palette/accent shift, mirrored or alternate layout, swapped regional B-roll/example, independent audio cue timing) and log every difference in `manifest.json`.
6. **Run automated QA gate** (`tsc --noEmit`, `eslint`, banned-API scan, hard-coded hex scan, English-only script check, asset existence, `calc.ts` math check) + **render preview stills** across every scene and visually inspect them to catch any overlap, clipping, or white-box background defect.
7. **Fix anything spotted, then render** to `videos/<num>-<slug>/renders/<lang>/<slug>.mp4` (`1920x1080` or `1080x1920`, `30fps`, synced audio) and deliver clickable links.

Full engine documentation lives in [ENGINE.md](./ENGINE.md).

