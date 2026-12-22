"""Word-level timestamp extractor tuned for RTX 3050 4GB GPU.

Default usage:
  python get_timestamps.py --audio public/voiceover.wav --lang kn --output src/timestamps.json

Per-video engine usage:
  python get_timestamps.py --audio videos/001-zepto-coupon-trap/assets/te/vo-te.wav --lang te --output videos/001-zepto-coupon-trap/timestamps.te.json
  python get_timestamps.py --audio videos/001-zepto-coupon-trap/assets/kn/vo-kn.wav --lang kn --output videos/001-zepto-coupon-trap/timestamps.kn.json
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path


def _register_windows_cuda_dlls() -> None:
    """Ensure pip-installed nvidia CUDA/cuDNN DLL folders are discoverable on Windows."""
    if os.name != "nt":
        return
    try:
        import site

        roots = list(site.getsitepackages()) + [site.getusersitepackages()]
        for root in roots:
            nvidia_dir = Path(root) / "nvidia"
            if not nvidia_dir.is_dir():
                continue
            for bin_dir in nvidia_dir.rglob("bin"):
                if bin_dir.is_dir():
                    os.add_dll_directory(str(bin_dir))
                    os.environ["PATH"] = str(bin_dir) + os.pathsep + os.environ.get("PATH", "")
    except Exception:
        pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Extract word-level timestamps with faster-whisper (RTX 3050 4GB tuned)")
    parser.add_argument("--audio", default="public/voiceover.wav", help="Path to input .wav/.mp3 audio file")
    parser.add_argument("--lang", default=None, help="Language code: 'kn' (Kannada), 'te' (Telugu), or omit for auto-detect")
    parser.add_argument("--output", default="src/timestamps.json", help="Output JSON path")
    parser.add_argument("--model", default="medium", help="Whisper model size (default: medium)")
    parser.add_argument("--device", default="cuda", help="Device: cuda or cpu (default: cuda)")
    parser.add_argument("--compute-type", default="int8_float16", help="Compute type (default: int8_float16 for RTX 3050 4GB)")
    parser.add_argument("--fps", type=int, default=30, help="Video FPS for frame calculations (default: 30)")
    return parser.parse_args()


def round2(value: float) -> float:
    return round(float(value), 2)


def _load_wav_16k(path: Path):
    """Load a PCM WAV directly with stdlib wave + numpy (avoids av>=19 metadata_errors break)."""
    import wave

    import numpy as np

    with wave.open(str(path), "rb") as w:
        ch = w.getnchannels()
        sw = w.getsampwidth()
        sr = w.getframerate()
        raw = w.readframes(w.getnframes())

    if sw == 2:
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    elif sw == 4:
        data = np.frombuffer(raw, dtype=np.int32).astype(np.float32) / 2147483648.0
    else:
        raise ValueError(f"Unsupported WAV sample width: {sw * 8}-bit")

    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)

    target_sr = 16000
    if sr != target_sr and len(data) > 0:
        new_len = int(round(len(data) * target_sr / sr))
        x_old = np.linspace(0.0, 1.0, num=len(data), endpoint=False)
        x_new = np.linspace(0.0, 1.0, num=new_len, endpoint=False)
        data = np.interp(x_new, x_old, data).astype(np.float32)

    return data


def main() -> int:
    args = parse_args()
    audio_path = Path(args.audio)
    if not audio_path.is_file():
        print(f"ERROR: Audio file not found: {audio_path}", file=sys.stderr)
        return 1

    os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
    _register_windows_cuda_dlls()

    from faster_whisper import WhisperModel

    model_size = args.model
    device = args.device
    compute_type = args.compute_type

    print(f"Loading Whisper model: size={model_size}, device={device}, compute_type={compute_type}")
    try:
        model = WhisperModel(model_size, device=device, compute_type=compute_type)
    except Exception as exc:
        print(f"ERROR loading model on {device}/{compute_type}: {exc}", file=sys.stderr)
        return 2

    print(f"Transcribing: {audio_path} (lang={args.lang or 'auto'}, word_timestamps=True)")
    audio_input = _load_wav_16k(audio_path) if audio_path.suffix.lower() == ".wav" else str(audio_path)
    segments_iter, info = model.transcribe(
        audio_input,
        language=args.lang,
        word_timestamps=True,
        condition_on_previous_text=False,
        beam_size=5,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 200, "speech_pad_ms": 150},
    )

    segments_out = []
    words_flat = []

    for idx, seg in enumerate(segments_iter):
        seg_words = []
        for w in seg.words or []:
            w_start = round2(w.start)
            w_end = round2(w.end)
            word_entry = {
                "word": w.word.strip(),
                "start": w_start,
                "end": w_end,
                "startFrame": int(round(w_start * args.fps)),
                "endFrame": int(round(w_end * args.fps)),
            }
            seg_words.append(word_entry)
            words_flat.append(word_entry)

        s_start = round2(seg.start)
        s_end = round2(seg.end)
        segments_out.append(
            {
                "id": idx,
                "start": s_start,
                "end": s_end,
                "startFrame": int(round(s_start * args.fps)),
                "endFrame": int(round(s_end * args.fps)),
                "text": seg.text.strip(),
                "words": seg_words,
            }
        )

    duration = round2(info.duration)
    payload = {
        "audioFile": str(audio_path).replace("\\", "/"),
        "language": info.language,
        "languageProbability": round2(info.language_probability),
        "model": model_size,
        "device": device,
        "computeType": compute_type,
        "fps": args.fps,
        "duration": duration,
        "durationInFrames": int(round(duration * args.fps)),
        "segments": segments_out,
        "words": words_flat,
    }

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(
        f"Saved {len(segments_out)} segments / {len(words_flat)} words "
        f"({duration}s, {payload['durationInFrames']} frames @ {args.fps}fps) -> {out_path}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
