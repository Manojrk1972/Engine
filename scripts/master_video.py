#!/usr/bin/env python3
"""
Fast FFmpeg audio mastering script for rendered Remotion MP4 files.

Runs a two-pass EBU R128 loudness normalization to YouTube standards
(-14 LUFS integrated, -1.5 dB true peak, LRA 11).

By default it STREAM-COPIES the video track (-c:v copy) so mastering an
8-minute video finishes in seconds with ZERO quality loss. Pass
--reencode-video only if you explicitly want to re-encode H.264.

Usage:
    python scripts/master_video.py out/video.mp4
    python scripts/master_video.py out/video.mp4 -o out/video_mastered.mp4
    python scripts/master_video.py out/video.mp4 --reencode-video --crf 18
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


_NO_AUDIO_PATTERNS = (
    "output file #0 does not contain any stream",
    "output file does not contain any stream",
    "does not contain any stream",
    "stream map 'a'",
    "matches no streams",
)


class _NoAudioStreamError(Exception):
    """Raised when FFmpeg reports the input has no audio stream."""


def measure_loudness(input_path: Path) -> dict | None:
    af = f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json"
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-vn",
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
        stderr_low = (proc.stderr or "").lower()
        if any(pat in stderr_low for pat in _NO_AUDIO_PATTERNS):
            raise _NoAudioStreamError()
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
    reencode_video: bool = False,
    overwrite: bool = True,
) -> None:
    if not input_path.is_file():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    output_path.parent.mkdir(parents=True, exist_ok=True)

    ffmpeg_cmd = ["ffmpeg", "-hide_banner"]
    if overwrite:
        ffmpeg_cmd.append("-y")
    ffmpeg_cmd += ["-i", str(input_path)]

    print("[1/2] Measuring audio loudness (EBU R128 pass 1, -vn fast scan)...")
    try:
        stats = measure_loudness(input_path)
        audio_present = True
    except _NoAudioStreamError:
        stats = None
        audio_present = False

    if audio_present:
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
        print("      No audio stream detected; remuxing video only.")
        ffmpeg_cmd += ["-an"]

    if reencode_video:
        print(f"[2/2] Re-encoding H.264/AAC (CRF {crf}, {preset}) -> {output_path}")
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
    else:
        print(f"[2/2] Stream-copying video (-c:v copy) + mastering audio -> {output_path}")
        ffmpeg_cmd += [
            "-c:v",
            "copy",
            "-movflags",
            "+faststart",
            str(output_path),
        ]

    run_cmd(ffmpeg_cmd)
    size_mb = output_path.stat().st_size / (1024 * 1024)
    print(f"Done! Mastered file saved: {output_path} ({size_mb:.2f} MB)")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Master a rendered Remotion MP4 for YouTube (-14 LUFS, -1.5 dB TP, instant video copy)."
    )
    parser.add_argument("input", type=Path, help="Input rendered .mp4 file.")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=None,
        help="Output mastered .mp4 path (default: <input>_mastered.mp4).",
    )
    parser.add_argument(
        "--reencode-video",
        action="store_true",
        help="Re-encode H.264 video instead of fast lossless -c:v copy.",
    )
    parser.add_argument("--crf", type=int, default=18, help="H.264 CRF quality (with --reencode-video).")
    parser.add_argument(
        "--preset",
        default="medium",
        help="x264 speed preset (with --reencode-video).",
    )
    args = parser.parse_args()

    out_path = args.output
    if out_path is None:
        out_path = args.input.with_name(f"{args.input.stem}_mastered.mp4")

    master_video(
        args.input,
        out_path,
        crf=args.crf,
        preset=args.preset,
        reencode_video=bool(args.reencode_video),
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
