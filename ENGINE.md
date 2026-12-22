# Vox-Plus Channel Engine Documentation

Your Hollywood-grade, monetization-safe, bilingual Remotion production engine for **Economics**, **System & Traps**, **Hidden Engineering**, and **Weird Origins**.

---

## 1. What the Engine Is Capable Of

| Capability | Details |
|---|---|
| **4 Pillar Visual Modes** | `economics` (Archival Cream `#F2EEE6`), `traps` (Dark Investigation `#141414 → #2A0F16`), `engineering` (Blueprint Navy `#15233B`), `origins` (Aged Sepia `#E9E4D9`) — one recognizable channel backbone, shifting atmosphere per topic. |
| **Dual Native Formats** | **`16:9` Long-Form YouTube** (`1920×1080`, `30fps`) and **`9:16` Reel/Short Funnel** (`1080×1920`, `30fps`) with separate safe margins (never cropped). |
| **Cross-Device YouTube Polish** | Built for **Phone** (`≥ 36px` key text, high contrast), **TV** (`96px` X / `54–96px` Y overscan safe, `112px` bottom clearance for scrubber & CC), **Tablet & Laptop** (`≥ 30%` open whitespace, crisp `3px` ink borders & `10px` hard shadows). |
| **3-Layer Parallax System** | Background (`0.4x` scrolling `80px` grid + drifting ghost text), Midground (`1.0x` cards, torn-paper crimson halftone edge, navy corner wedge, sun circles), Foreground (`1.3x` headlines, stamps, dashed SVG arrows). |
| **Continuous `<CameraRig>`** | Slow Ken Burns push-in (`1.00 → 1.06`), focal pan, and tight `6–7` frame impact micro-shakes (`≤ 8px`) on heavy slams/stamps. |
| **Standard Media Treatment** | `<PhotoFrame>` enforces identical `12px` white mat, `3px` ink border, `10px 10px 0px` hard offset shadow, `±2.5°` seeded tilt, yellow tape strip, bottom-left mono label tag, and `color` / `broll` / `archive` filters. |
| **Signature Primitives** | `MaskHeadline`, `InkStamp`, `DashedArrow`, `HighlightUnderline`, `SourceBadge`, and dev-only `<SafeZoneGuide />`. |
| **Audio-Driven Precision** | **Primary (KN/TE):** `align_script.py` — deterministic acoustic-pause DP forced aligner (10ms RMS energy valleys + phonetic word weighting, ~0.3s, zero hallucinations, exact 2-decimal `start`/`end` & frames). **Fallback (EN / no script):** `get_timestamps.py` (`faster-whisper` `medium`, `cuda`, `int8_float16`, `word_timestamps=True` tuned for RTX 3050 4GB). Every Remotion pop-up, stamp, and SFX wires directly to `timestamps.json` via `secToFrame` / `localFrameFromSec`. |
| **Automated QA Gate** | TypeScript strict check, ESLint, banned-API scan (`Math.random`, `setTimeout`, `setInterval`, `fetch`, `<img>`), hard-coded hex check, English-only on-screen text check, asset existence check, `calc.ts` math check, and visual still inspection before final MP4 render. |

---

## 2. Per-Video Monetization-Safe Folder Structure

Every video from Day 1 lives in its own numbered folder so you have **complete proof of original creation** (scripts, data sources, licensed assets, source code, bilingual diff log, and final renders):

```text
videos/
└── 001-<slug>/
    ├── assets/
    │   ├── shared/          # Images used in both KN & TE versions
    │   ├── kn/              # Kannada voiceover + KN-specific images
    │   └── te/              # Telugu voiceover + TE-specific images
    ├── data.json            # Every number, 2-source rule, image alt & license
    ├── content.en.json      # Shared English on-screen copy & cue IDs
    ├── script.kn.json       # Kannada VO script + cue timestamps
    ├── script.te.json       # Telugu VO script + cue timestamps
    ├── manifest.json        # Originality proof + KN vs TE 20–30% diff log
    └── renders/
        ├── kn/              # Final Kannada MP4 + .srt captions
        └── te/              # Final Telugu MP4 + .srt captions

src/videos/
└── 001-<slug>/              # Remotion scene code for that exact video
```

Create a new video folder anytime with:
```bash
node scripts/new-video.mjs 001 <slug> economics 16:9
```
*(Or just tell me **"bro we're ready for a new video"** and I'll scaffold it for you instantly!)*

---

## 3. Bilingual Anti-Reused-Content Rule (20–30% Visible Difference)

When producing the second language version (`kn` → `te` or `te` → `kn`) for the same concept, the engine **must create 20–30% meaningful visual difference** so both channels stay completely safe from YouTube reused-content flags:

1. **Palette / Accent Shift:** Shift primary surface/accent treatment slightly (e.g., `paper` + `yellow` hero in KN vs `paper2` + `navy`/`red` emphasis or alternate wipe colors in TE).
2. **Layout / Camera Variation:** Mirror left/right hero placement or vary camera pan/zoom choreography on at least 1–2 scenes.
3. **Alternate Visual Metaphors & Regional Examples:** Swap 1–2 local B-roll photos/examples (`Bengaluru` vs `Hyderabad`) and at least 1 chart/card arrangement.
4. **Independent Audio Sync:** Measure exact voiceover pauses and cue timestamps separately for each language (never copy cue timings blindly from KN to TE).
5. **Diff Log in `manifest.json`:** Record every intentional KN vs TE difference for easy monetization-review proof.

---

## 4. Reusable Engine Files (`src/engine/`)

| File | Purpose |
|---|---|
| `src/engine/themes.ts` | `CHANNEL_PALETTE`, `PILLAR_THEMES` (4 modes), `DEVICE_SAFE` (Phone/TV/Tablet/Laptop), `VIDEO_FORMATS` (`16:9` & `9:16`), `FONTS`, `SPRINGS` |
| `src/engine/CameraRig.tsx` | Continuous `1.00 → 1.06` Ken Burns zoom, focal pan, `≤ 8px` impact micro-shake |
| `src/engine/SceneShell.tsx` | 3-layer grid, drifting ghost text, optional `rightRedTear` / `leftNavyWedge`, thin frame border, fixed `(48, 44)` chapter tag, procedural film grain |
| `src/engine/PhotoFrame.tsx` | Standard white mat, `3px` ink border, `10px 10px 0px` hard shadow, seeded `±2.5°` tilt, tape strip, label tag, `color`/`broll`/`archive` filters |
| `src/engine/Primitives.tsx` | `MaskHeadline`, `InkStamp`, `DashedArrow`, `HighlightUnderline`, `SourceBadge` |
| `src/engine/SafeZoneGuide.tsx` | Dev-only overlay for TV overscan & phone/title-safe verification |
| `src/engine/index.ts` | Single barrel import for all future videos |

---

## 5. Exact Prompts to Use From Day 1

- **Start a new video:**
  > *"Bro we are ready for a new video — `16:9` long form (or `9:16` reel), topic: `<title>`, pillar: `<economics/traps/engineering/origins>`."*
  → I create `videos/00X-<slug>/` and `src/videos/00X-<slug>/` so you can drop your assets inside.
- **Generate the first language video:**
  > *"Assets and Kannada voiceover are inside `videos/001-<slug>/assets/`, here is the script — go!"*
  → I inspect audio + images, build custom non-repetitive scenes, run QA + inspect preview stills, fix anything spotted, and render to `videos/001-<slug>/renders/kn/`.
- **Generate the second language video (20–30% different):**
  > *"Telugu voiceover is ready inside `videos/001-<slug>/assets/te/` — make the Telugu version!"*
  → I re-sync every cue to Telugu audio, apply 20–30% visual/layout/palette variation, log every difference in `manifest.json`, run QA, and render to `videos/001-<slug>/renders/te/`.
