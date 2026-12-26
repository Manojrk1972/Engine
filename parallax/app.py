import argparse
import hashlib
import math
import os
import queue
import subprocess
import threading
import time
from collections import OrderedDict
from datetime import datetime
from pathlib import Path
from typing import Callable, Dict, Optional, Tuple

import cv2
import gradio as gr
import imageio_ffmpeg
import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

from living_motion import (
    LIVING_TARGET_AUTO,
    LIVING_TARGETS,
    LivingMotionConfig,
    allocate_frame_buffers,
    analyze_living_scene,
    apply_living_frame_effects,
)

MODEL_ID = "depth-anything/Depth-Anything-V2-Small-hf"
TARGET_WIDTH = 1920
TARGET_HEIGHT = 1080
FPS = 30
BASE_CROP_RATIO = 0.04  # 4% base crop margin to prevent edge gaps
DEPTH_BLUR_SIGMA = 5.0
DEPTH_TOE = 0.04
DEPTH_GAMMA = 1.45

PRESETS = (
    "Slow Creep Forward",
    "Eerie Side Drift",
    "Subtle Handheld Look",
)

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "output"

_MODEL_CACHE: dict = {
    "processor": None,
    "model": None,
    "device": None,
}

_GRID_CACHE: dict = {}
_PIXEL_GRID_CACHE: dict = {}
_DEPTH_MEM_CACHE: "OrderedDict[str, Tuple[np.ndarray, np.ndarray]]" = OrderedDict()
_DEPTH_MEM_CACHE_MAX = 16
_ENCODER_CACHE: dict = {"args": None, "name": None}


def _get_base_grids(width: int, height: int) -> Tuple[np.ndarray, np.ndarray, float, float]:
    """Cache float32 coordinate offset grids so clips never re-allocate ~33 MB per render."""
    key = (width, height)
    if key not in _GRID_CACHE:
        xs = np.linspace(0.0, width - 1.0, width, dtype=np.float32)
        ys = np.linspace(0.0, height - 1.0, height, dtype=np.float32)
        grid_x, grid_y = np.meshgrid(xs, ys)
        cx = (width - 1.0) * 0.5
        cy = (height - 1.0) * 0.5
        _GRID_CACHE[key] = (grid_x - cx, grid_y - cy, cx, cy)
    return _GRID_CACHE[key]


def _get_pixel_grids(width: int, height: int) -> Tuple[np.ndarray, np.ndarray]:
    """Reuse cached pixel coordinate grids (ys, xs) instead of calling np.mgrid per render."""
    key = (width, height)
    if key not in _PIXEL_GRID_CACHE:
        rel_x, rel_y, cx, cy = _get_base_grids(width, height)
        _PIXEL_GRID_CACHE[key] = (rel_y + cy, rel_x + cx)
    return _PIXEL_GRID_CACHE[key]


def hash_file_streaming(file_path: Path, chunk_size: int = 65536) -> str:
    """Compute a short SHA-256 hex digest without reading large images fully into RAM."""
    h = hashlib.sha256()
    with file_path.open("rb") as f:
        while chunk := f.read(chunk_size):
            h.update(chunk)
    return h.hexdigest()[:16]


def _fast_frame_hash(frame_rgb: np.ndarray) -> str:
    """Hash a downsampled 64x36 frame thumbnail + shape for fast cache lookup."""
    h = hashlib.sha256()
    h.update(f"{frame_rgb.shape[0]}x{frame_rgb.shape[1]}".encode("ascii"))
    thumb = cv2.resize(frame_rgb, (64, 36), interpolation=cv2.INTER_AREA)
    h.update(memoryview(thumb))
    return h.hexdigest()[:16]


def _depth_mem_cache_get(key: str) -> Optional[Tuple[np.ndarray, np.ndarray]]:
    entry = _DEPTH_MEM_CACHE.get(key)
    if entry is None:
        return None
    _DEPTH_MEM_CACHE.move_to_end(key)
    depth_smooth_16, depth_curved_16 = entry
    return depth_smooth_16.astype(np.float32), depth_curved_16.astype(np.float32)


def _depth_mem_cache_put(key: str, depth_smooth: np.ndarray, depth_curved: np.ndarray) -> None:
    _DEPTH_MEM_CACHE[key] = (
        depth_smooth.astype(np.float16),
        depth_curved.astype(np.float16),
    )
    _DEPTH_MEM_CACHE.move_to_end(key)
    while len(_DEPTH_MEM_CACHE) > _DEPTH_MEM_CACHE_MAX:
        _DEPTH_MEM_CACHE.popitem(last=False)


def get_or_estimate_depth_maps(
    frame_rgb: np.ndarray,
    cache_dir: Optional[Path] = None,
    img_hash: Optional[str] = None,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, str]:
    """
    Shared cached depth inference used by both Gradio UI and CLI batch_render.py.
    Returns (depth_smooth_f32, depth_curved_f32, depth_gray_u8, device_label).
    Stores float16 in the bounded LRU RAM cache to halve memory and skip recomputing
    shape_depth_curve() on cache hits.
    """
    key = img_hash or _fast_frame_hash(frame_rgb)
    cached = _depth_mem_cache_get(key)
    if cached is not None:
        depth_smooth, depth_curved = cached
        depth_gray = np.clip(depth_curved * 255.0, 0, 255).astype(np.uint8)
        return depth_smooth, depth_curved, depth_gray, "CACHE (RAM)"

    if cache_dir is not None:
        cache_file = cache_dir / f"{key}.npy"
        if cache_file.is_file():
            depth_smooth = np.load(cache_file).astype(np.float32)
            depth_curved = shape_depth_curve(depth_smooth)
            _depth_mem_cache_put(key, depth_smooth, depth_curved)
            depth_gray = np.clip(depth_curved * 255.0, 0, 255).astype(np.uint8)
            return depth_smooth, depth_curved, depth_gray, "CACHE (disk)"

    depth_smooth, depth_curved, depth_gray, device_label = _estimate_depth_map_full(frame_rgb)
    _depth_mem_cache_put(key, depth_smooth, depth_curved)
    if cache_dir is not None:
        cache_dir.mkdir(parents=True, exist_ok=True)
        np.save(cache_dir / f"{key}.npy", depth_smooth.astype(np.float16))
    return depth_smooth, depth_curved, depth_gray, device_label


def get_or_estimate_depth_map(
    frame_rgb: np.ndarray,
    cache_dir: Optional[Path] = None,
    img_hash: Optional[str] = None,
) -> Tuple[np.ndarray, np.ndarray, str]:
    """Backwards-compatible wrapper returning (depth_smooth, depth_gray, device_label)."""
    depth_smooth, _, depth_gray, device_label = get_or_estimate_depth_maps(
        frame_rgb=frame_rgb,
        cache_dir=cache_dir,
        img_hash=img_hash,
    )
    return depth_smooth, depth_gray, device_label


def get_selected_encoder_name() -> str:
    """Return human-readable name of the cached H.264 encoder."""
    return str(_ENCODER_CACHE["name"] or "libx264")


def _select_video_encoder_args(ffmpeg_exe: str) -> list:
    """Probe h264_nvenc once with a 1-frame dummy encode; fall back to fast libx264 CRF 16."""
    if _ENCODER_CACHE["args"] is not None:
        return _ENCODER_CACHE["args"]
    try:
        res = subprocess.run(
            [
                ffmpeg_exe,
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "color=c=black:s=256x256:d=0.1",
                "-frames:v",
                "1",
                "-c:v",
                "h264_nvenc",
                "-f",
                "null",
                "-",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=5,
        )
        if res.returncode == 0:
            _ENCODER_CACHE["args"] = [
                "-c:v", "h264_nvenc",
                "-preset", "p4",
                "-cq", "18",
                "-pix_fmt", "yuv420p",
            ]
            _ENCODER_CACHE["name"] = "h264_nvenc"
            return _ENCODER_CACHE["args"]
    except Exception:
        pass
    _ENCODER_CACHE["args"] = [
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "fast",
        "-crf", "16",
    ]
    _ENCODER_CACHE["name"] = "libx264"
    return _ENCODER_CACHE["args"]


def get_device() -> torch.device:
    """Return CUDA device if available, otherwise CPU."""
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


def load_depth_model() -> Tuple[AutoImageProcessor, AutoModelForDepthEstimation, torch.device]:
    """Load and cache Depth-Anything-V2-Small-hf on CUDA or CPU."""
    if _MODEL_CACHE["model"] is None:
        device = get_device()
        processor = AutoImageProcessor.from_pretrained(MODEL_ID)
        model = AutoModelForDepthEstimation.from_pretrained(MODEL_ID)
        model.to(device)
        model.eval()
        _MODEL_CACHE["processor"] = processor
        _MODEL_CACHE["model"] = model
        _MODEL_CACHE["device"] = device
    return _MODEL_CACHE["processor"], _MODEL_CACHE["model"], _MODEL_CACHE["device"]


def prepare_1080p_frame(image: Image.Image) -> np.ndarray:
    """Convert PIL image to a 1920x1080 RGB uint8 array using aspect-fill center crop."""
    rgb = np.array(image.convert("RGB"), dtype=np.uint8)
    src_h, src_w = rgb.shape[:2]

    scale = max(TARGET_WIDTH / src_w, TARGET_HEIGHT / src_h)
    resized_w = max(TARGET_WIDTH, int(round(src_w * scale)))
    resized_h = max(TARGET_HEIGHT, int(round(src_h * scale)))

    interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_LANCZOS4
    resized = cv2.resize(rgb, (resized_w, resized_h), interpolation=interp)

    x0 = (resized_w - TARGET_WIDTH) // 2
    y0 = (resized_h - TARGET_HEIGHT) // 2
    cropped = resized[y0 : y0 + TARGET_HEIGHT, x0 : x0 + TARGET_WIDTH]
    return np.ascontiguousarray(cropped)


def _estimate_depth_map_full(frame_rgb: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray, str]:
    """
    Estimate a normalized, Gaussian-smoothed (sigma=5) depth map in [0, 1].
    Higher values correspond to closer foreground regions.
    Returns (depth_smooth_f32, depth_curved_f32, depth_gray_u8, device_label).
    """
    processor, model, device = load_depth_model()
    pil_frame = Image.fromarray(frame_rgb)

    inputs = processor(images=pil_frame, return_tensors="pt")
    inputs = {k: v.to(device) for k, v in inputs.items()}

    with torch.no_grad():
        outputs = model(**inputs)
        predicted_depth = outputs.predicted_depth

    depth_resized = torch.nn.functional.interpolate(
        predicted_depth.unsqueeze(1),
        size=(TARGET_HEIGHT, TARGET_WIDTH),
        mode="bicubic",
        align_corners=False,
    ).squeeze()

    depth_np = depth_resized.detach().cpu().float().numpy()

    d_min = float(depth_np.min())
    d_max = float(depth_np.max())
    if d_max - d_min > 1e-6:
        depth_norm = (depth_np - d_min) / (d_max - d_min)
    else:
        depth_norm = np.zeros((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)

    # Smooth edges so foreground silhouettes don't look jagged or tear during warp
    depth_blurred = cv2.GaussianBlur(
        depth_norm.astype(np.float32),
        ksize=(0, 0),
        sigmaX=DEPTH_BLUR_SIGMA,
        sigmaY=DEPTH_BLUR_SIGMA,
        borderType=cv2.BORDER_REFLECT_101,
    )

    b_min = float(depth_blurred.min())
    b_max = float(depth_blurred.max())
    if b_max - b_min > 1e-6:
        depth_smooth = ((depth_blurred - b_min) / (b_max - b_min)).astype(np.float32)
    else:
        depth_smooth = np.zeros((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)

    depth_curved = shape_depth_curve(depth_smooth)
    depth_gray = np.clip(depth_curved * 255.0, 0, 255).astype(np.uint8)
    device_label = (
        f"CUDA ({torch.cuda.get_device_name(0)})"
        if device.type == "cuda"
        else "CPU"
    )
    return depth_smooth, depth_curved, depth_gray, device_label


def estimate_depth_map(frame_rgb: np.ndarray) -> Tuple[np.ndarray, np.ndarray, str]:
    """Backwards-compatible wrapper returning (depth_float32, depth_gray_uint8, device_label)."""
    depth_smooth, _, depth_gray, device_label = _estimate_depth_map_full(frame_rgb)
    return depth_smooth, depth_gray, device_label


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def shape_depth_curve(depth_smooth: np.ndarray) -> np.ndarray:
    """
    Apply a non-linear toe + gamma + smoothstep curve so close foreground elements
    separate strongly from midground while distant mist and figures stay anchored.
    """
    d_toe = np.clip((depth_smooth - DEPTH_TOE) / (1.0 - DEPTH_TOE), 0.0, 1.0)
    d_gamma = np.power(d_toe, DEPTH_GAMMA)
    d_scurve = d_gamma * d_gamma * (3.0 - 2.0 * d_gamma)
    shaped = 0.70 * d_gamma + 0.30 * d_scurve
    return np.clip(shaped, 0.0, 1.0).astype(np.float32)


def detect_mist_and_figure_masks(
    frame_rgb: np.ndarray,
    depth_smooth: np.ndarray,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Automatically detect:
    1) A soft, heavily feathered mid-to-background foggy mist region.
    2) A compact, softly feathered distant standing figure mask with planted-feet taper.
    """
    hsv = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2HSV)
    lum = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    sat = hsv[:, :, 1].astype(np.float32) / 255.0

    # Distant figure: upright mid-far subject with both local luminance & depth prominence
    lum_bg = cv2.GaussianBlur(
        lum, ksize=(0, 0), sigmaX=36.0, sigmaY=36.0, borderType=cv2.BORDER_REFLECT_101
    )
    depth_bg = cv2.GaussianBlur(
        depth_smooth, ksize=(0, 0), sigmaX=36.0, sigmaY=36.0, borderType=cv2.BORDER_REFLECT_101
    )
    lum_prom = np.maximum(0.0, cv2.GaussianBlur(lum, (3, 3), 0) - lum_bg)
    depth_prom = np.maximum(0.0, depth_smooth - depth_bg)

    ys, xs = _get_pixel_grids(TARGET_WIDTH, TARGET_HEIGHT)
    corridor = (
        (ys >= 0.32 * TARGET_HEIGHT)
        & (ys <= 0.75 * TARGET_HEIGHT)
        & (xs >= 0.12 * TARGET_WIDTH)
        & (xs <= 0.88 * TARGET_WIDTH)
    ).astype(np.float32)
    mid_far = _smoothstep(0.04, 0.08, depth_smooth) * (
        1.0 - _smoothstep(0.18, 0.28, depth_smooth)
    )

    fig_score = lum_prom * (0.015 + depth_prom) * corridor * mid_far
    fig_score_smooth = cv2.GaussianBlur(fig_score, ksize=(0, 0), sigmaX=12.0, sigmaY=24.0)
    peak_val = float(fig_score_smooth.max())

    figure_mask = np.zeros((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)
    if peak_val > 0.0004:
        cy, cx = np.unravel_index(np.argmax(fig_score_smooth), fig_score_smooth.shape)
        dx_norm = (xs - float(cx)) / (0.030 * TARGET_WIDTH)
        dy_norm = (ys - float(cy)) / (0.080 * TARGET_HEIGHT)
        envelope = np.exp(-0.5 * (dx_norm * dx_norm + dy_norm * dy_norm)).astype(np.float32)
        anchor_y = float(cy) + 0.075 * TARGET_HEIGHT
        vertical_taper = np.clip(
            (anchor_y - ys) / (0.13 * TARGET_HEIGHT), 0.15, 1.0
        ).astype(np.float32)
        figure_mask = np.clip(envelope * vertical_taper, 0.0, 1.0)
        figure_mask[figure_mask < 0.02] = 0.0

    # Soft mist zone: far depth + luminous fog + low saturation
    far_w = 1.0 - _smoothstep(0.04, 0.16, depth_smooth)
    lum_sm = cv2.GaussianBlur(
        lum, ksize=(0, 0), sigmaX=12.0, sigmaY=12.0, borderType=cv2.BORDER_REFLECT_101
    )
    sat_sm = cv2.GaussianBlur(
        sat, ksize=(0, 0), sigmaX=12.0, sigmaY=12.0, borderType=cv2.BORDER_REFLECT_101
    )
    bright_w = _smoothstep(0.11, 0.21, lum_sm)
    desat_w = 1.0 - _smoothstep(0.09, 0.22, sat_sm)

    mist_raw = far_w * bright_w * desat_w
    mist_mask = cv2.GaussianBlur(
        mist_raw, ksize=(0, 0), sigmaX=32.0, sigmaY=32.0, borderType=cv2.BORDER_REFLECT_101
    )
    m_max = float(mist_mask.max())
    if m_max > 0.05:
        mist_mask = (mist_mask / m_max).astype(np.float32)
    else:
        mist_mask = np.zeros((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)

    mist_mask = (mist_mask * (1.0 - np.clip(figure_mask * 1.15, 0.0, 1.0))).astype(np.float32)
    return mist_mask, figure_mask


def compute_camera_offset(
    preset: str,
    frame_idx: int,
    total_frames: int,
    duration: float,
    intensity: float,
) -> Tuple[float, float, float]:
    """
    Compute subtle camera translation (tx, ty, tz) in normalized frame units.
    Displacement stays subtle (typically 3%-6% max) to avoid stretching dark scenes.
    """
    t = frame_idx / max(total_frames - 1, 1)
    sec = frame_idx / float(FPS)
    fade_in = min(1.0, sec / 0.5)

    if preset == "Slow Creep Forward":
        smooth_t = t * t * (3.0 - 2.0 * t)
        creep = 0.8 * t + 0.2 * smooth_t
        tz = min(0.095, intensity * 1.60 * creep)
        tx = (
            intensity * 0.14 * math.sin(2.0 * math.pi * 0.22 * sec)
            + intensity * 0.05 * math.sin(2.0 * math.pi * 0.53 * sec)
        ) * fade_in
        ty = (
            intensity * 0.16 * math.sin(2.0 * math.pi * 0.31 * sec + 0.7)
            + intensity * 0.05 * math.cos(2.0 * math.pi * 0.67 * sec)
        ) * fade_in
        return tx, ty, tz

    if preset == "Eerie Side Drift":
        pan_curve = -math.cos(math.pi * t)
        tx = intensity * 0.68 * pan_curve
        ty = intensity * 0.10 * math.sin(2.0 * math.pi * t)
        tz = intensity * 0.30 * t
        return tx, ty, tz

    if preset == "Subtle Handheld Look":
        freq = 0.25
        tx = (
            intensity * 0.52 * math.sin(2.0 * math.pi * freq * sec)
            + intensity * 0.07 * math.sin(2.0 * math.pi * 0.63 * sec)
        ) * fade_in
        ty = (
            intensity * 0.34 * math.sin(4.0 * math.pi * freq * sec)
            + intensity * 0.06 * math.cos(2.0 * math.pi * 0.71 * sec)
        ) * fade_in
        tz = intensity * 0.28 * (1.0 - math.cos(2.0 * math.pi * freq * sec))
        return tx, ty, tz

    raise ValueError(f"Unknown camera motion preset: {preset}")


def render_parallax_video(
    frame_rgb: np.ndarray,
    depth_map: np.ndarray,
    preset: str,
    duration: float,
    intensity: float,
    output_path: Path,
    progress_cb: Optional[Callable[[float, str], None]] = None,
    living_config: Optional[LivingMotionConfig] = None,
    diagnostics_out: Optional[Dict[str, str]] = None,
    depth_curved: Optional[np.ndarray] = None,
) -> Path:
    """Warp 1080p frame across time using cv2.remap and encode H.264 MP4 via async ffmpeg pipe."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    total_frames = max(1, int(round(float(duration) * FPS)))

    frame_bgr = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2BGR)

    rel_x, rel_y, cx, cy = _get_base_grids(TARGET_WIDTH, TARGET_HEIGHT)
    cx_f32 = np.float32(cx)
    cy_f32 = np.float32(cy)

    use_living = living_config is not None and living_config.any_enabled()
    extra_overscan = (
        0.025 * float(np.clip(living_config.breathing_intensity, 0.0, 1.0))
        if (living_config is not None and living_config.enable_breathing)
        else 0.0
    )

    # 4% base inward crop (+ breathing overscan if active) keeps borders hidden
    base_span = np.float32(1.0 - BASE_CROP_RATIO - extra_overscan)
    if depth_curved is None:
        depth_curved = shape_depth_curve(depth_map)
    zoom_weight = (0.04 + 0.96 * depth_curved).astype(np.float32, copy=False)
    lateral_weight = (0.06 + 0.94 * depth_curved).astype(np.float32, copy=False)

    living_analysis = None
    mist_mask = None
    figure_mask = None
    if use_living:
        assert living_config is not None
        living_analysis = analyze_living_scene(
            frame_rgb=frame_rgb,
            depth_norm=depth_map,
            config=living_config,
            total_frames=total_frames,
            frame_bgr=frame_bgr,
        )
        if diagnostics_out is not None:
            diagnostics_out["text"] = living_analysis.diagnostic_text
    else:
        mist_mask, figure_mask = detect_mist_and_figure_masks(frame_rgb, depth_map)
        if diagnostics_out is not None:
            diagnostics_out["text"] = "Living Image: OFF"

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    enc_args = _select_video_encoder_args(ffmpeg_exe)
    cmd = [
        ffmpeg_exe,
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-s",
        f"{TARGET_WIDTH}x{TARGET_HEIGHT}",
        "-pix_fmt",
        "bgr24",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-an",
        *enc_args,
        "-movflags",
        "+faststart",
        str(output_path),
    ]

    # Pre-allocate coordinate & scratch buffers once per clip
    living_buffers = allocate_frame_buffers(TARGET_HEIGHT, TARGET_WIDTH) if use_living else None
    map_x = (
        living_buffers.map_x
        if living_buffers is not None
        else np.empty((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)
    )
    map_y = (
        living_buffers.map_y
        if living_buffers is not None
        else np.empty((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)
    )
    scale_factor = np.empty((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)
    tmp_1ch = np.empty((TARGET_HEIGHT, TARGET_WIDTH), dtype=np.float32)

    # Bounded producer-consumer pool overlaps CPU rendering with FFmpeg pipe writes safely
    pipe_queue_size = 4
    write_queue: "queue.Queue[Optional[np.ndarray]]" = queue.Queue(maxsize=pipe_queue_size)
    free_pool: "queue.Queue[np.ndarray]" = queue.Queue()
    for _ in range(pipe_queue_size + 1):
        free_pool.put(np.empty((TARGET_HEIGHT, TARGET_WIDTH, 3), dtype=np.uint8))

    writer_err: list = []
    writer_failed = threading.Event()

    proc = subprocess.Popen(
        cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )

    def _writer_worker() -> None:
        assert proc.stdin is not None
        try:
            while True:
                buf = write_queue.get()
                if buf is None:
                    break
                try:
                    proc.stdin.write(memoryview(buf))
                finally:
                    free_pool.put(buf)
        except Exception as exc:
            writer_err.append(exc)
            writer_failed.set()
            # Drain queued buffers back to free_pool so producer never blocks on exit
            while True:
                try:
                    item = write_queue.get_nowait()
                except queue.Empty:
                    break
                if item is not None:
                    free_pool.put(item)

    writer_thread = threading.Thread(target=_writer_worker, daemon=True)
    writer_thread.start()

    try:
        for idx in range(total_frames):
            if writer_failed.is_set():
                raise writer_err[0]

            # Acquire a free output buffer owned exclusively by producer until enqueued
            while True:
                if writer_failed.is_set():
                    raise writer_err[0]
                try:
                    out_buf = free_pool.get(timeout=0.1)
                    break
                except queue.Empty:
                    continue

            tx, ty, tz = compute_camera_offset(
                preset=preset,
                frame_idx=idx,
                total_frames=total_frames,
                duration=float(duration),
                intensity=float(intensity),
            )

            # In-place base remap coordinate math (zero per-frame allocations)
            np.multiply(zoom_weight, np.float32(tz), out=scale_factor)
            np.add(scale_factor, np.float32(1.0), out=scale_factor)
            np.divide(base_span, scale_factor, out=scale_factor)

            np.multiply(rel_x, scale_factor, out=map_x)
            np.add(map_x, cx_f32, out=map_x)
            np.multiply(lateral_weight, np.float32(tx * TARGET_WIDTH), out=tmp_1ch)
            np.add(map_x, tmp_1ch, out=map_x)

            np.multiply(rel_y, scale_factor, out=map_y)
            np.add(map_y, cy_f32, out=map_y)
            np.multiply(lateral_weight, np.float32(ty * TARGET_HEIGHT), out=tmp_1ch)
            np.add(map_y, tmp_1ch, out=map_y)

            if use_living and living_analysis is not None:
                assert living_config is not None
                apply_living_frame_effects(
                    frame_bgr=frame_bgr,
                    map_x=map_x,
                    map_y=map_y,
                    depth_norm=depth_map,
                    frame_idx=idx,
                    total_frames=total_frames,
                    config=living_config,
                    analysis=living_analysis,
                    buffers=living_buffers,
                    out_u8=out_buf,
                )
            else:
                assert mist_mask is not None and figure_mask is not None
                # Subtle 1-3 px mist drift and 1-2 px distant figure micro-sway
                t_norm = idx / max(total_frames - 1, 1)
                sec = idx / float(FPS)
                mist_fade = min(1.0, sec / 0.4)
                fig_fade = min(1.0, sec / 0.6)

                mist_dx = np.float32(
                    (2.3 * t_norm + 0.45 * math.sin(2.0 * math.pi * 0.17 * sec)) * mist_fade
                )
                mist_dy = np.float32(
                    (-1.1 * t_norm + 0.25 * math.sin(2.0 * math.pi * 0.23 * sec)) * mist_fade
                )
                fig_dx = np.float32(1.35 * math.sin(2.0 * math.pi * 0.19 * sec) * fig_fade)
                fig_dy = np.float32(0.75 * math.sin(2.0 * math.pi * 0.38 * sec + 0.5) * fig_fade)

                np.multiply(mist_mask, mist_dx, out=tmp_1ch)
                np.subtract(map_x, tmp_1ch, out=map_x)
                np.multiply(figure_mask, fig_dx, out=tmp_1ch)
                np.subtract(map_x, tmp_1ch, out=map_x)

                np.multiply(mist_mask, mist_dy, out=tmp_1ch)
                np.subtract(map_y, tmp_1ch, out=map_y)
                np.multiply(figure_mask, fig_dy, out=tmp_1ch)
                np.subtract(map_y, tmp_1ch, out=map_y)

                cv2.remap(
                    frame_bgr,
                    map_x,
                    map_y,
                    interpolation=cv2.INTER_CUBIC,
                    dst=out_buf,
                    borderMode=cv2.BORDER_REFLECT_101,
                )

            while True:
                if writer_failed.is_set():
                    raise writer_err[0]
                try:
                    write_queue.put(out_buf, timeout=0.1)
                    break
                except queue.Full:
                    continue

            if progress_cb is not None and (idx % 10 == 0 or idx == total_frames - 1):
                progress_cb(0.2 + 0.78 * ((idx + 1) / total_frames), f"Rendering frame {idx + 1}/{total_frames}...")

        # Signal writer thread to exit cleanly
        while True:
            if writer_failed.is_set():
                raise writer_err[0]
            try:
                write_queue.put(None, timeout=0.1)
                break
            except queue.Full:
                continue
        writer_thread.join()
        if writer_err:
            raise writer_err[0]

        if proc.stdin is not None:
            proc.stdin.close()
        stderr_bytes = proc.stderr.read() if proc.stderr is not None else b""
        return_code = proc.wait()
        if return_code != 0:
            err_msg = stderr_bytes.decode("utf-8", errors="replace")
            raise RuntimeError(f"FFmpeg encoding failed (exit {return_code}):\n{err_msg}")
    except Exception:
        writer_failed.set()
        if writer_thread.is_alive():
            try:
                write_queue.put_nowait(None)
            except queue.Full:
                pass
            writer_thread.join(timeout=2.0)
        if proc.stdin is not None and not proc.stdin.closed:
            try:
                proc.stdin.close()
            except Exception:
                pass
        if proc.poll() is None:
            proc.kill()
        raise

    return output_path


def generate_parallax(
    image: Optional[Image.Image],
    preset: str,
    duration: float,
    intensity: float,
    output_filename: Optional[str] = None,
    progress: Optional[gr.Progress] = None,
    enable_breathing: bool = False,
    breathing_intensity: float = 0.35,
    tremor_chance: float = 0.15,
    enable_living_element: bool = False,
    living_target: str = LIVING_TARGET_AUTO,
    living_intensity: float = 0.50,
    seed: int = 42,
) -> Tuple[np.ndarray, str, str, str]:
    """End-to-end pipeline: prepare 1080p frame -> depth map -> 2.5D parallax MP4."""
    if image is None:
        raise gr.Error("Please upload a 16:9 image before generating.")

    t0 = time.perf_counter()

    def report(val: float, desc: str) -> None:
        if progress is not None:
            progress(val, desc=desc)

    report(0.05, "Preparing 1920x1080 frame...")
    frame_rgb = prepare_1080p_frame(image)

    report(0.12, "Estimating depth map (Depth-Anything-V2-Small, cached)...")
    depth_float, depth_curved, depth_gray, device_label = get_or_estimate_depth_maps(
        frame_rgb, cache_dir=OUTPUT_DIR / ".depth_cache"
    )

    if output_filename:
        out_path = OUTPUT_DIR / output_filename
    else:
        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        slug = preset.lower().replace(" ", "_")
        out_path = OUTPUT_DIR / f"parallax_{slug}_{ts}.mp4"

    living_cfg = LivingMotionConfig(
        enable_breathing=bool(enable_breathing),
        breathing_intensity=float(breathing_intensity),
        tremor_chance=float(tremor_chance),
        enable_living_element=bool(enable_living_element),
        living_target=str(living_target),
        living_intensity=float(living_intensity),
        seed=int(seed if seed is not None else 42),
    )
    diag_box: Dict[str, str] = {"text": "Living Image: OFF"}

    report(0.20, "Rendering 2.5D parallax frames...")
    render_parallax_video(
        frame_rgb=frame_rgb,
        depth_map=depth_float,
        preset=preset,
        duration=duration,
        intensity=intensity,
        output_path=out_path,
        progress_cb=report,
        living_config=living_cfg,
        diagnostics_out=diag_box,
        depth_curved=depth_curved,
    )

    elapsed = time.perf_counter() - t0
    report(1.0, "Done!")

    diag_text = diag_box["text"]
    codec_name = get_selected_encoder_name()
    status_text = (
        f"**Saved:** `{out_path}`  \n"
        f"**Preset:** {preset} | **Duration:** {duration:.1f}s ({int(round(duration * FPS))} frames @ {FPS}fps) | "
        f"**Parallax:** {intensity:.3f} | **{diag_text}**  \n"
        f"**Device:** {device_label} | **Render Time:** {elapsed:.2f}s | **Codec:** H.264 (`{codec_name}`, `yuv420p`)"
    )
    depth_vis = cv2.cvtColor(depth_gray, cv2.COLOR_GRAY2RGB)
    return depth_vis, str(out_path), status_text, diag_text


def find_sample_image() -> Optional[Path]:
    """Locate an initial image inside ./image or ./images."""
    supported = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}
    for folder_name in ("image", "images"):
        folder = BASE_DIR / folder_name
        if folder.is_dir():
            files = sorted(
                p for p in folder.iterdir()
                if p.is_file() and p.suffix.lower() in supported
            )
            if files:
                return files[0]
    return None


def run_initial_test_render() -> Tuple[Path, Path, str]:
    """Render the default 6s Slow Creep Forward test clip for the workspace image."""
    sample = find_sample_image()
    if sample is None:
        raise FileNotFoundError(
            f"No image found in {BASE_DIR / 'image'} or {BASE_DIR / 'images'}."
        )

    img = Image.open(sample)
    stem = sample.stem.strip().replace(" ", "_")
    out_name = f"{stem}_slow_creep_test.mp4"
    depth_vis, out_path_str, status_text, _ = generate_parallax(
        image=img,
        preset="Slow Creep Forward",
        duration=6.0,
        intensity=0.035,
        output_filename=out_name,
    )

    depth_path = OUTPUT_DIR / f"{stem}_depth_map.png"
    Image.fromarray(depth_vis).save(depth_path)
    return Path(out_path_str), depth_path, status_text


def build_ui() -> gr.Blocks:
    """Create the Gradio web interface."""
    sample_path = find_sample_image()
    default_image = str(sample_path) if sample_path is not None else None

    with gr.Blocks(title="2.5D Horror Parallax Studio") as demo:
        gr.Markdown(
            "# 2.5D Horror Parallax Studio\n"
            "Convert static 16:9 scenes into smooth 1920x1080 @ 30fps H.264 (`yuv420p`) "
            "parallax clips ready for DaVinci Resolve."
        )

        with gr.Row():
            with gr.Column(scale=1):
                input_image = gr.Image(
                    value=default_image,
                    type="pil",
                    label="Input Image (16:9)",
                    height=320,
                )
            with gr.Column(scale=1):
                preset = gr.Dropdown(
                    choices=list(PRESETS),
                    value="Slow Creep Forward",
                    label="Camera Motion Preset",
                )
                duration = gr.Slider(
                    minimum=4,
                    maximum=12,
                    step=0.5,
                    value=6,
                    label="Duration (seconds)",
                )
                intensity = gr.Slider(
                    minimum=0.00,
                    maximum=0.08,
                    step=0.005,
                    value=0.035,
                    label="Parallax Intensity (0.00 = Living Image only)",
                )
                with gr.Accordion("Living Image Effects (Breathing & Selective Motion)", open=False):
                    with gr.Row():
                        enable_breathing = gr.Checkbox(
                            value=False,
                            label="Enable Subtle Breathing & Tension",
                        )
                        enable_living_element = gr.Checkbox(
                            value=False,
                            label="Enable Selective Living Element",
                        )
                    with gr.Row():
                        breathing_intensity = gr.Slider(
                            minimum=0.0,
                            maximum=1.0,
                            step=0.05,
                            value=0.35,
                            label="Breathing & Focus Intensity",
                        )
                        tremor_chance = gr.Slider(
                            minimum=0.0,
                            maximum=1.0,
                            step=0.05,
                            value=0.15,
                            label="Micro-Tremor Chance",
                        )
                    with gr.Row():
                        living_target = gr.Dropdown(
                            choices=list(LIVING_TARGETS),
                            value=LIVING_TARGET_AUTO,
                            label="Living Target",
                        )
                        living_intensity = gr.Slider(
                            minimum=0.0,
                            maximum=1.0,
                            step=0.05,
                            value=0.50,
                            label="Living Element Intensity",
                        )
                    with gr.Row():
                        seed_input = gr.Number(
                            value=42,
                            precision=0,
                            label="Random Seed",
                        )
                        randomize_seed_btn = gr.Button(
                            "Randomize Seed",
                            size="sm",
                        )
                generate_btn = gr.Button(
                    "Generate 2.5D Parallax Video",
                    variant="primary",
                    size="lg",
                )

        status_md = gr.Markdown("Ready. Upload an image or use the preloaded scene and click **Generate 2.5D Parallax Video**.")
        living_diag = gr.Textbox(
            label="Living Image Diagnostics",
            value="Living Image: OFF",
            interactive=False,
        )

        with gr.Row():
            depth_output = gr.Image(
                type="numpy",
                label="Generated Depth Map (Normalized, Gaussian Sigma=5)",
                height=360,
            )
            video_output = gr.Video(
                label="2.5D Parallax Video (1920x1080 @ 30fps, H.264)",
                height=360,
            )

        randomize_seed_btn.click(
            fn=lambda: int(np.random.default_rng().integers(1, 999999)),
            inputs=[],
            outputs=[seed_input],
        )

        generate_btn.click(
            fn=lambda img, pr, dur, inten, eb, bi, tc, el, lt, li, sd, prog=gr.Progress(): generate_parallax(
                image=img,
                preset=pr,
                duration=dur,
                intensity=inten,
                progress=prog,
                enable_breathing=eb,
                breathing_intensity=bi,
                tremor_chance=tc,
                enable_living_element=el,
                living_target=lt,
                living_intensity=li,
                seed=int(sd if sd is not None else 42),
            ),
            inputs=[
                input_image,
                preset,
                duration,
                intensity,
                enable_breathing,
                breathing_intensity,
                tremor_chance,
                enable_living_element,
                living_target,
                living_intensity,
                seed_input,
            ],
            outputs=[depth_output, video_output, status_md, living_diag],
        )

    return demo


def main() -> None:
    parser = argparse.ArgumentParser(description="2.5D Horror Parallax Video Generator")
    parser.add_argument(
        "--render-test",
        action="store_true",
        help="Render the initial 6s Slow Creep Forward test video from ./image or ./images and exit.",
    )
    parser.add_argument(
        "--render-test-and-serve",
        action="store_true",
        help="Render the initial test video and then start the Gradio server.",
    )
    parser.add_argument("--host", default="127.0.0.1", help="Gradio server host")
    parser.add_argument("--port", type=int, default=7860, help="Gradio server port")
    args = parser.parse_args()

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    if args.render_test or args.render_test_and_serve:
        out_video, out_depth, status = run_initial_test_render()
        print(f"[TEST RENDER COMPLETE] Video: {out_video}")
        print(f"[TEST RENDER COMPLETE] Depth Map: {out_depth}")
        print(status)
        if args.render_test:
            return

    demo = build_ui()
    demo.queue()
    demo.launch(
        server_name=args.host,
        server_port=args.port,
        allowed_paths=[str(OUTPUT_DIR)],
        inbrowser=False,
    )


if __name__ == "__main__":
    main()
