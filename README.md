# Rendering Engine

Unified, GitHub-ready **Remotion + 2.5D Depth Parallax + Curated SFX + Atmospheric Overlays + FFmpeg Mastering** video studio built for bilingual **Kannada & Telugu** YouTube production on modest hardware (tested on HP Victus: 16 GB RAM, NVIDIA RTX 3050 4 GB VRAM).

See **[ENGINE_OVERVIEW.md](./ENGINE_OVERVIEW.md)** for the full architecture, component catalog, and end-to-end production pipeline.

---

## Disaster Recovery (If Your Laptop Dies Tomorrow)

1. Install **Node.js 20+**, **Python 3.10+**, **Git**, **Git LFS**, and **FFmpeg** (`winget install Gyan.FFmpeg`).
2. Clone your repo:
   ```powershell
   git lfs install
   git clone <YOUR_GITHUB_REPO_URL> D:\Youtube_Studio\Rendering_Engine
   cd D:\Youtube_Studio\Rendering_Engine
   ```
3. Run the bootstrap script:
   ```powershell
   .\setup.bat
   npm run dev
   ```
4. *(Optional, for 2.5D parallax generation)* Run `parallax\run.bat` once to rebuild the CUDA Python `.venv` with `Depth-Anything-V2-Small-hf`.

---

## Smart Backup Split for GitHub

| Asset | Size | Where to Store |
| :--- | :--- | :--- |
| **Rendering Engine code + studio components + parallax scripts + FFmpeg masterer** | ~10 MB | **GitHub (this repo)** |
| **Curated `public/sfx/` (28 essential SFX) + `sfx_manifest.json`** | ~21 MB | **GitHub (this repo)** |
| **Atmospheric `public/overlays/` (15 MP4 overlays)** | ~76 MB | **GitHub (this repo, via Git LFS)** |
| **Episode assets & sample VO (`public/assets`, `public/videos`)** | ~14 MB | **GitHub (this repo, via Git LFS)** |
| **Raw `1000+UR.FASTEDITOR SFX` vault (935 files)** | ~635 MB | **Google Drive / External Drive** (avoid blowing GitHub's free 1 GB Git LFS quota) |
| **`node_modules/`, `parallax/.venv/`, `out/`** | GBs | **Never commit** (ignored via `.gitignore`, rebuilt automatically) |

---

## Quick Commands

```powershell
npm run dev                                              # Launch Remotion Studio
npx tsc --noEmit                                         # Type-check all compositions
npx remotion render <CompId> out/<name>.mp4              # Render composition
python scripts/master_video.py out/<name>.mp4            # Master to -14 LUFS / -1.5 dB TP
```
