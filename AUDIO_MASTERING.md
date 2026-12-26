# Studio Audio Mastering Standard (FFmpeg Pipeline)

Always follow this 5-step FFmpeg audio mixing pipeline for every video in this engine to handle dynamic BGM tracks (quiet intros and loud drops) while keeping a smooth, studio-level voiceover mix:

1. **Voiceover Polish:**
   - Apply a high-pass filter at `80Hz` (`highpass=f=80`).
   - Light compression: `3:1` ratio, fast attack (`acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2dB`).
   - Normalize peaks to `-3dB` (`alimiter=limit=0.7079:attack=3:release=40` after measured gain).

2. **Dynamic BGM Leveling (Before Ducking):**
   - Apply gentle compression: `3:1` ratio, threshold `-20dB`, attack `50ms`, release `500ms` (`acompressor=threshold=-20dB:ratio=3:attack=50:release=500:makeup=2dB`).
   - Normalize the BGM track to around **`-22 LUFS`** first (`loudnorm=I=-22:TP=-2:LRA=9`).
   - This evens out quiet intros and loud beat drops so the music stays consistent.

3. **Vocal Clarity EQ on BGM:**
   - Cut **`-2.5dB`** around **`2.5kHz`** on the BGM so the voice cuts through clearly (`equalizer=f=2500:t=q:w=1.2:g=-2.5`).

4. **Smooth Sidechain Ducking:**
   - Route the polished voiceover as the sidechain trigger for the leveled BGM using `sidechaincompress`:
     - Threshold: `-30dB` (`0.03162`)
     - Ratio: `4:1` (`ratio=4`)
     - Attack: `80ms` (`attack=80`)
     - Release: `1400ms` (`release=1400` — prevents pumping on short breaths)
     - Knee: `6dB` (`knee=6`)

5. **Final Mastering:**
   - Mix the voiceover, ducked BGM, and SFX together, then apply `loudnorm` to **`-14 LUFS`** with a true peak limit of **`-1.0 dBTP`** (`loudnorm=I=-14:TP=-1.0:LRA=11`, AAC `320k`, `48kHz`).

Reference post-render mastering script: `scripts/master_audio_003.ps1`.
