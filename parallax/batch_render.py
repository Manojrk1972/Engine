import argparse
import re
import sys
import time
from concurrent.futures import Future, ThreadPoolExecutor
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image

from app import (
    BASE_DIR,
    OUTPUT_DIR,
    PRESETS,
    get_or_estimate_depth_maps,
    hash_file_streaming,
    load_depth_model,
    prepare_1080p_frame,
    render_parallax_video,
)
from living_motion import CLI_LIVING_MAP, LivingMotionConfig

SUPPORTED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def _natural_sort_key(path: Path) -> List[object]:
    parts = re.split(r"(\d+)", path.name.lower())
    return [int(p) if p.isdigit() else p for p in parts]


def resolve_input_dir(explicit_dir: str | None) -> Path:
    """Resolve input folder, supporting both ./image and ./images automatically."""
    if explicit_dir:
        path = Path(explicit_dir)
        if not path.is_absolute():
            path = BASE_DIR / path
        return path

    for candidate in ("images", "image"):
        folder = BASE_DIR / candidate
        if folder.is_dir():
            has_images = any(
                p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
                for p in folder.iterdir()
            )
            if has_images:
                return folder

    for candidate in ("images", "image"):
        folder = BASE_DIR / candidate
        if folder.is_dir():
            return folder

    return BASE_DIR / "images"


def collect_images(input_dir: Path) -> List[Path]:
    if not input_dir.is_dir():
        raise FileNotFoundError(f"Input directory does not exist: {input_dir}")
    files = [
        p
        for p in input_dir.iterdir()
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    return sorted(files, key=_natural_sort_key)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Batch render 2.5D horror parallax & Living Image MP4 clips (1080p 30fps H.264)."
    )
    parser.add_argument(
        "--input-dir",
        default=None,
        help="Folder containing input images (defaults to ./images or ./image).",
    )
    parser.add_argument(
        "--output-dir",
        default=str(OUTPUT_DIR),
        help="Folder to save rendered .mp4 clips (default: ./output).",
    )
    parser.add_argument(
        "--preset",
        choices=list(PRESETS),
        default="Slow Creep Forward",
        help="2.5D camera motion preset.",
    )
    parser.add_argument(
        "--duration",
        type=float,
        default=6.0,
        help="Output clip duration in seconds (default: 6.0).",
    )
    parser.add_argument(
        "--intensity",
        type=float,
        default=0.035,
        help="Parallax intensity (0.0 disables parallax for standalone Living Image).",
    )
    parser.add_argument(
        "--breathing",
        action="store_true",
        help="Enable Module A: Subtle Breathing, Focus Rack, and Micro-Tremor.",
    )
    parser.add_argument(
        "--breathing-intensity",
        type=float,
        default=0.35,
        help="Breathing & focus rack intensity in 0.0-1.0 (default: 0.35).",
    )
    parser.add_argument(
        "--tremor-chance",
        type=float,
        default=0.15,
        help="Micro-tremor probability/intensity in 0.0-1.0 (default: 0.15).",
    )
    parser.add_argument(
        "--living",
        choices=list(CLI_LIVING_MAP.keys()),
        default="none",
        help="Module B Selective Living Element mode (none, auto, light, subject, mist).",
    )
    parser.add_argument(
        "--living-intensity",
        type=float,
        default=0.50,
        help="Selective Living Element intensity in 0.0-1.0 (default: 0.50).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Deterministic random seed (default: 42).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-render and overwrite existing .mp4 files in output directory.",
    )
    return parser


def _format_summary_mode(diag_text: str, breathing: bool) -> str:
    """Build concise per-image mode label for batch logs."""
    # Example diag_text: "Auto-selected: Light/Lamp Flicker (confidence 0.82) | Breathing: ON (0.35)"
    parts = []
    if "Auto-selected:" in diag_text or "Selected" in diag_text:
        head = diag_text.split("|")[0].strip()
        # Extract target and confidence cleanly
        m = re.search(r":\s*(.+?)\s*\(confidence\s*([0-9.]+)\)", head)
        if m:
            target, conf = m.group(1), m.group(2)
            parts.append(f"living: {target} (conf {conf})")
        else:
            parts.append(f"living: {head}")
    if breathing:
        parts.append("breathing")
    return " + ".join(parts) if parts else "parallax only"


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    input_dir = resolve_input_dir(args.input_dir)
    output_dir = Path(args.output_dir)
    if not output_dir.is_absolute():
        output_dir = BASE_DIR / output_dir
    output_dir.mkdir(parents=True, exist_ok=True)

    images = collect_images(input_dir)
    total = len(images)
    if total == 0:
        print(f"No supported images found in {input_dir}")
        return 1

    mapped_living = CLI_LIVING_MAP[args.living]
    living_cfg = LivingMotionConfig(
        enable_breathing=bool(args.breathing),
        breathing_intensity=float(args.breathing_intensity),
        tremor_chance=float(args.tremor_chance),
        enable_living_element=mapped_living is not None,
        living_target=mapped_living or "Auto-Detect",
        living_intensity=float(args.living_intensity),
        seed=int(args.seed),
    )

    print(
        f"Batch Render: {total} image(s) from '{input_dir}' -> '{output_dir}' | "
        f"preset='{args.preset}', duration={args.duration:.1f}s, parallax={args.intensity:.3f}, "
        f"breathing={living_cfg.enable_breathing}, living={args.living}, seed={args.seed}"
    )

    # Pre-warm depth model once for the whole batch
    load_depth_model()

    rendered = 0
    skipped = 0
    failed = 0

    PendingJob = Tuple[Future, int, str, str, dict, float]
    pending: Optional[PendingJob] = None

    def _finish_pending(job: PendingJob) -> None:
        nonlocal rendered, failed
        fut, job_idx, job_name, job_out_name, job_diag_box, job_t0 = job
        try:
            fut.result()
            elapsed = time.perf_counter() - job_t0
            mode_summary = _format_summary_mode(job_diag_box["text"], living_cfg.enable_breathing)
            print(f"[{job_idx}/{total}] {job_name} -> {mode_summary} -> {job_out_name} ({elapsed:.1f}s)")
            rendered += 1
        except Exception as exc:
            print(f"[{job_idx}/{total}] {job_name} -> ERROR: {exc}", file=sys.stderr)
            failed += 1

    # Single-worker CPU executor overlaps image N's encode with image N+1's disk load + GPU depth inference.
    # GPU depth inference stays strictly sequential on the main thread (4 GB VRAM safe).
    with ThreadPoolExecutor(max_workers=1) as render_pool:
        for idx, img_path in enumerate(images, start=1):
            out_name = f"{img_path.stem.strip().replace(' ', '_')}.mp4"
            out_path = output_dir / out_name

            if out_path.exists() and not args.force:
                print(f"[{idx}/{total}] {img_path.name} -> skipped (exists: {out_name})")
                skipped += 1
                continue

            t0 = time.perf_counter()
            try:
                with Image.open(img_path) as pil_img:
                    frame_rgb = prepare_1080p_frame(pil_img)

                # Shared streamed SHA-256 depth cache (skips GPU inference & avoids loading full PNG into RAM)
                img_hash = hash_file_streaming(img_path)
                depth_float, depth_curved, _, _ = get_or_estimate_depth_maps(
                    frame_rgb=frame_rgb,
                    cache_dir=output_dir / ".depth_cache",
                    img_hash=img_hash,
                )

                # Wait for previous CPU render before queuing the next one (keeps peak RAM bounded)
                if pending is not None:
                    _finish_pending(pending)
                    pending = None

                diag_box = {"text": ""}
                fut = render_pool.submit(
                    render_parallax_video,
                    frame_rgb=frame_rgb,
                    depth_map=depth_float,
                    preset=args.preset,
                    duration=args.duration,
                    intensity=args.intensity,
                    output_path=out_path,
                    living_config=living_cfg,
                    diagnostics_out=diag_box,
                    depth_curved=depth_curved,
                )
                pending = (fut, idx, img_path.name, out_name, diag_box, t0)
            except Exception as exc:
                print(f"[{idx}/{total}] {img_path.name} -> ERROR: {exc}", file=sys.stderr)
                failed += 1

        if pending is not None:
            _finish_pending(pending)

    print(f"Batch Complete: rendered={rendered}, skipped={skipped}, failed={failed}")
    return 1 if (failed > 0 and rendered == 0 and skipped == 0) else 0


if __name__ == "__main__":
    raise SystemExit(main())
