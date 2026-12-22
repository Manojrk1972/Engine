#!/usr/bin/env python3
"""
Final FFmpeg mastering script for rendered Remotion MP4 files.

Runs a two-pass EBU R128 loudness normalization to YouTube standards
(-14 LUFS integrated, -1.5 dB true peak, LRA 11) and encodes clean
upload-ready H.264 (yuv420p, CRF 18, +faststart) / AAC (192k, 48 kHz).

Usage:
    python scripts/master_video.py out/video.mp4
    python scripts/master_video.py out/video.mp4 -o out/video_mastered.mp4
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

TARGET_I = -14.0
TARGET_TP = -1.5
TARGET_LRA = 11.0


def run_cmd(cmd: list[str], capture: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.PIPE if capture else None,
    )


def has_audio_stream(input_path: Path) -> bool:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-select_streams",
        "a",
        "-show_entries",
        "stream=index",
        "-of",
        "csv=p=0",
        str(input_path),
    ]
    res = subprocess.run(cmd, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return bool(res.stdout.strip())


def measure_loudness(input_path: Path) -> dict | None:
    af = f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json"
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-i",
        str(input_path),
        "-af",
        af,
        "-f",
        "null",
        "-",
    ]
    proc = subprocess.run(cmd, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0:
        print(proc.stderr, file=sys.stderr)
        raise RuntimeError("FFmpeg loudness measurement pass failed.")

    match = re.search(r"\{\s*\"input_i\".*?\}", proc.stderr, re.DOTALL)
    if not match:
        return None
    return json.loads(match.group(0))


def master_video(
    input_path: Path,
    output_path: Path,
    crf: int = 18,
    preset: str = "medium",
    overwrite: bool = True,
) -> None:
    if not input_path.is_file():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    audio_present = has_audio_stream(input_path)

    ffmpeg_cmd = ["ffmpeg", "-hide_banner"]
    if overwrite:
        ffmpeg_cmd.append("-y")
    ffmpeg_cmd += ["-i", str(input_path)]

    if audio_present:
        print("[1/2] Measuring audio loudness (EBU R128 pass 1)...")
        stats = measure_loudness(input_path)
        if stats:
            af = (
                f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}"
                f":measured_I={stats['input_i']}"
                f":measured_TP={stats['input_tp']}"
                f":measured_LRA={stats['input_lra']}"
                f":measured_thresh={stats['input_thresh']}"
                f":offset={stats['target_offset']}"
                f":linear=true:print_format=summary"
            )
            print(
                f"      Input: {stats['input_i']} LUFS | TP {stats['input_tp']} dB | "
                f"LRA {stats['input_lra']}"
            )
        else:
            print("      Warning: JSON stats not found, falling back to single-pass loudnorm.")
            af = f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}"

        ffmpeg_cmd += [
            "-af",
            af,
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            "48000",
        ]
    else:
        print("[1/2] No audio stream detected; mastering video only.")
        ffmpeg_cmd += ["-an"]

    print(f"[2/2] Encoding YouTube-ready H.264/AAC -> {output_path}")
    ffmpeg_cmd += [
        "-c:v",
        "libx264",
        "-preset",
        preset,
        "-crf",
        str(crf),
        "-pix_fmt",
        "yuv420p",
        "-profile:v",
        "high",
        "-movflags",
        "+faststart",
        str(output_path),
    ]

    run_cmd(ffmpeg_cmd)
    size_mb = output_path.stat().st_size / (1024 * 1024)
    print(f"Done! Mastered file saved: {output_path} ({size_mb:.2f} MB)")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Master a rendered Remotion MP4 for YouTube (-14 LUFS, -1.5 dB TP, H.264/AAC)."
    )
    parser.add_argument("input", type=Path, help="Input rendered .mp4 file.")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=None,
        help="Output mastered .mp4 path (default: <input>_mastered.mp4).",
    )
    parser.add_argument("--crf", type=int, default=18, help="H.264 CRF quality (default: 18).")
    parser.add_argument(
        "--preset",
        default="medium",
        help="x264 speed preset (default: medium).",
    )
    args = parser.parse_args()

    out_path = args.output
    if out_path is None:
        out_path = args.input.with_name(f"{args.input.stem}_mastered.mp4")

    master_video(args.input, out_path, crf=args.crf, preset=args.preset)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
