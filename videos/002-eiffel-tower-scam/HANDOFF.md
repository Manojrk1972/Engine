# HANDOFF — Episode 002: The Man Who Sold the Eiffel Tower Twice (Victor Lustig)

> Saved on `2026-12-22`. To resume tomorrow in a fresh chat, just say:
> **"Read `videos/002-eiffel-tower-scam/HANDOFF.md` and let's finish Telugu + render both!"**

## Current Status — KANNADA IS LOCKED & APPROVED!
- **Composition:** `EiffelTowerScam-KN` (30 rapid cuts, 28 assets, 13 real 2.5D Depth-Anything-V2 parallax clips, 3 defringed true-alpha cutouts, **50/50 Kannada + English** typography using `Noto Sans Kannada` + `Plus Jakarta Sans` / `JetBrains Mono`, **zero SFX & zero BGM**, 100% locked to user's 50+ exact human-verified timestamps).
- **Backup of English-only v1:** `D:\Youtube_Studio\Rendering_Engine\src\videos\002-eiffel-tower-scam-LOCKED-EN\`
- **Latest Polish Done:** `s04_idea` (`DANGEROUS IDEA`) set to `2730` (`1:31.0`), and all 3 cutouts (`victor_lustig_cutout.png`, `andre_poisson_cutout.png`, `trans_cash_briefcase.png`) defringed 3px inward + color-decontaminated (zero white halo).

## Permanent Channel Engine Rules (Locked In!)
1. **50/50 Bilingual On-Screen Typography:** Keep numbers, dates, names, and stamps in crisp English (`1925`, `$70,000`, `SOLD!`, `ALCATRAZ`, `SALESPERSON`) and hooks/kickers/subtitles in bold `Noto Sans Kannada` / `Noto Sans Telugu`.
2. **Exact Human-Verified Timestamps:** User provides ~30–50 exact timestamps per language before final sync (zero Whisper/`align_script.py` drift!).
3. **Zero SFX & Zero BGM:** Export pure clean voiceover audio track only. User adds SFX & music manually.
4. **Rapid 5–10s Visual Pacing:** Target ~25–30 distinct shots per ~3:45 video; use **2.5D parallax** on hero shots and dynamic Remotion pan/zoom on fast B-roll cuts.
5. **Always Defringe Cutouts:** Run 3px inward choke + bright-edge decontamination on any flat-backdrop cutout before dropping into dark scenes.
6. **Master Final MP4s:** Run `python scripts\master_video.py <raw.mp4> -o <MASTERED.mp4>` (`-14 LUFS / -1.5 dB TP`; essential for `Kannada_v1.wav` which peaks at `0.00 dB`).
7. **Bilingual Anti-Reused-Content Diff (20–30%):** KN (`#FFD93D` / `#E5254D`, left Victor) vs TE (`#F2B632` / `#D63A3A`, mirrored right Victor, alternate badge label, reversed dossier tilt).

## Tomorrow's Next Steps
1. User drops **Telugu exact timestamps** (same format as Kannada).
2. Add **`Noto Sans Telugu`** to `src/videos/002-eiffel-tower-scam/fonts.ts` and add 50/50 Telugu + English text variants for `lang === "te"` in `EiffelTowerVideo.tsx`.
3. Update `CUES.te` in `data.ts` with exact Telugu timestamps & preview in Remotion Studio (`http://localhost:3000`).
4. Render & master final MP4s:
   - `videos/002-eiffel-tower-scam/renders/kn/eiffel_kn_FINAL_MASTERED.mp4`
   - `videos/002-eiffel-tower-scam/renders/te/eiffel_te_FINAL_MASTERED.mp4`
