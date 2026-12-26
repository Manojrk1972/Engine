# HANDOFF — 003-bengaluru-traffic (`BengaluruTraffic-KN`)

- **Channel:** Kelidra?
- **Composition ID:** `BengaluruTraffic-KN`
- **Format:** `1920×1080`, `30fps`, `11,911 frames` (`397.04s` / `6:37.04`)
- **Engine Path:** `D:\Youtube_Studio\Rendering_Engine`
- **Source Assets:** `D:\Youtube_Studio\kannada_voice\k_v2.wav`, `k_v2.txt`, `k2_pic\`, `D:\Youtube_Studio\bgms\`
- **Audio Spec:** Follow [AUDIO_MASTERING.md](../../AUDIO_MASTERING.md)

## Full Plan & Live Milestone Checklist

- [x] **1. Assets & Cutouts** — 24 widescreen stills (`s01.png`–`s24.png`) + 6 cleaned transparent PNG cutouts in `public/videos/003-bengaluru-traffic/shared/`
- [x] **2. Timecode Map** — Exact 24fps DaVinci Resolve timecodes converted to 30fps frames in `src/videos/003-bengaluru-traffic/timestamps.ts`
- [x] **3. Scene Code (5 Chunks)** — `Chunk1Hook.tsx`, `Chunk2Metro.tsx`, `Chunk3Divide.tsx`, `Chunk4Bmtc.tsx`, `Chunk5Outro.tsx`, `BengaluruTrafficVideo.tsx`, `components.tsx`, `theme.ts`
- [x] **4. Visual Fixes & Polish** — All cars/autos/BMTC facing RIGHT, `8–10%` circle aligned, `≈ 50% ROAD DEFICIT` locked inside bar, `POSTER BENGALURU` below badge, TomTom `14.5s–21s` animated ranking teaser, `Kelidra?` watermark, 50/50 Kannada+English (`NotoSansKannada`)
- [x] **5. Depth Anything V2 Parallax** — 12/12 MP4s rendered in `public/videos/003-bengaluru-traffic/parallax/` (`s01`, `s03`, `s05`, `s06`, `s07`, `s10`, `s15`, `s17`, `s18`, `s20`, `s22`, `s24`)
- [x] **6. Studio Audio Mastering** — `hit_impact` & `hit_sub_drop` removed, SFX synced, `vo_polished.wav` (`-14.7 LUFS`) + `bgm_ducked.wav` (`-33.7 LUFS`, `urban intrigue.wav` → `After Rain Quiet.wav` crossfade at `5:00–5:06`, `80ms/1400ms` sidechain ducking)
- [x] **7. Engine Cleanup & TypeScript QA** — `Root.tsx` trimmed to `BengaluruTraffic-KN` & `EiffelTowerScam-KN` only; `npx tsc --noEmit` passes with zero errors
- [x] **8. Final Render + `-14 LUFS` Master** — Complete! Verified at `D:\Youtube_Studio\yt_upload_ready\BengaluruTraffic_KN.mp4` (`1920×1080`, `30fps`, `H.264/AAC 320k`, `397.10s`, `345.0 MB`, **`-14.0 LUFS`**, `LRA 3.9 LU`).
