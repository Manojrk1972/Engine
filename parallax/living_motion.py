import math
from dataclasses import dataclass
from typing import Optional, Tuple

import cv2
import numpy as np

TARGET_WIDTH = 1920
TARGET_HEIGHT = 1080
FPS = 30

LIVING_TARGET_AUTO = "Auto-Detect"
LIVING_TARGET_LIGHT = "Light/Lamp Flicker"
LIVING_TARGET_SUBJECT = "Isolated Subject Sway"
LIVING_TARGET_MIST = "Mist/Sky Drift"

LIVING_TARGETS = (
    LIVING_TARGET_AUTO,
    LIVING_TARGET_LIGHT,
    LIVING_TARGET_SUBJECT,
    LIVING_TARGET_MIST,
)

CLI_LIVING_MAP = {
    "none": None,
    "auto": LIVING_TARGET_AUTO,
    "light": LIVING_TARGET_LIGHT,
    "subject": LIVING_TARGET_SUBJECT,
    "mist": LIVING_TARGET_MIST,
}


@dataclass
class LivingMotionConfig:
    """Configuration for optional non-destructive Living Image animation modes."""

    enable_breathing: bool = False
    breathing_intensity: float = 0.35
    tremor_chance: float = 0.15
    enable_living_element: bool = False
    living_target: str = LIVING_TARGET_AUTO
    living_intensity: float = 0.50
    seed: int = 42

    def any_enabled(self) -> bool:
        return bool(self.enable_breathing or self.enable_living_element)


@dataclass
class TremorBurst:
    start_sec: float
    duration_sec: float
    freq_x: float
    freq_y: float
    phase_x: float
    phase_y: float
    amp_px: float


@dataclass
class LivingSceneAnalysis:
    """Precomputed masks, scores, and deterministic motion curves for a scene."""

    selected_target: str
    confidence: float
    auto_selected: bool
    diagnostic_text: str
    light_mask: Optional[np.ndarray] = None
    subject_mask: Optional[np.ndarray] = None
    subject_pivot: Optional[Tuple[float, float]] = None
    inpaint_bg_bgr: Optional[np.ndarray] = None
    mist_mask: Optional[np.ndarray] = None
    mist_angle_rad: float = 0.15
    flicker_curve: Optional[np.ndarray] = None
    tremor_bursts: Tuple[TremorBurst, ...] = ()
    breath_phases: Tuple[float, float, float, float] = (0.0, 1.1, 2.3, 0.7)
    breath_freqs: Tuple[float, float, float, float] = (0.16, 0.15, 0.19, 0.14)


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return (t * t * (3.0 - 2.0 * t)).astype(np.float32)


def _detect_light_candidate(
    frame_rgb: np.ndarray,
    depth_norm: np.ndarray,
) -> Tuple[float, Optional[np.ndarray]]:
    """
    Detect localized warm or high-luminance light sources (lamps, lanterns,
    glowing windows, headlights, embers), excluding wide sky bands.
    Returns (confidence, feathered_mask_float32).
    """
    h, w = frame_rgb.shape[:2]
    rgb_f = frame_rgb.astype(np.float32) / 255.0
    r, g, b = rgb_f[:, :, 0], rgb_f[:, :, 1], rgb_f[:, :, 2]

    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    warmth = np.maximum(0.0, 0.5 * (r + g) - b)

    # Local contrast isolates compact bulbs/windows while suppressing wide fog/sky
    local_bg = cv2.GaussianBlur(
        lum, ksize=(0, 0), sigmaX=72.0, sigmaY=72.0, borderType=cv2.BORDER_REFLECT_101
    )
    local_peak = np.maximum(0.0, lum - local_bg)

    # Edge energy detects painted signs/lit concrete texture vs smooth glowing light sources
    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    edge_mag = np.sqrt(gx * gx + gy * gy)

    core = _smoothstep(0.58, 0.92, lum) * _smoothstep(0.16, 0.38, local_peak)
    warm_factor = 0.35 + 0.65 * _smoothstep(0.10, 0.32, warmth)
    light_score_map = core * warm_factor

    # Suppress broad upper sky bands unless a sharp bright core exists
    ys = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]
    sky_penalty = np.where((ys < 0.22) & (local_peak < 0.24), 0.25, 1.0).astype(np.float32)
    light_score_map *= sky_penalty

    binary = (light_score_map > 0.16).astype(np.uint8)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)

    if num_labels <= 1:
        return 0.0, None

    total_pixels = float(h * w)
    candidates = []
    for lbl in range(1, num_labels):
        area = float(stats[lbl, cv2.CC_STAT_AREA])
        area_ratio = area / total_pixels
        # Reject tiny noise specks or huge floodlit walls/sky
        if area_ratio < 0.00012 or area_ratio > 0.055:
            continue
        comp_mask = labels == lbl
        peak_val = float(light_score_map[comp_mask].max())
        mean_warm = float(warmth[comp_mask].mean())
        mean_lum = float(lum[comp_mask].mean())
        # Lit painted signs/road lines have high internal surface edge texture vs smooth lamps
        mean_edge = float(edge_mag[comp_mask].mean())
        texture_penalty = float(np.clip(1.0 - max(0.0, mean_edge - 0.065) * 9.0, 0.08, 1.0))
        warm_ratio = mean_warm / max(mean_lum, 1e-4)
        warm_bonus = 0.25 + 0.75 * min(1.0, warm_ratio / 0.32)
        size_bonus = 1.0 if area_ratio < 0.015 else max(0.55, 1.0 - (area_ratio - 0.015) * 12.0)

        strength = (
            peak_val
            * warm_bonus
            * min(1.0, max(0.0, mean_lum - 0.42) / 0.46)
            * texture_penalty
            * size_bonus
        )
        if strength > 0.10:
            candidates.append((strength, lbl, area_ratio))

    if not candidates:
        return 0.0, None

    candidates.sort(key=lambda item: item[0], reverse=True)
    selected_map = np.zeros((h, w), dtype=np.float32)
    accum_area = 0.0
    for strength, lbl, area_ratio in candidates[:3]:
        if accum_area + area_ratio > 0.08 and accum_area > 0.0:
            break
        selected_map[labels == lbl] = light_score_map[labels == lbl]
        accum_area += area_ratio

    if float(selected_map.max()) < 0.12:
        return 0.0, None

    # Wide 38px Gaussian feathering creates soft natural glow halo with zero edges
    feathered = cv2.GaussianBlur(
        selected_map, ksize=(0, 0), sigmaX=38.0, sigmaY=38.0, borderType=cv2.BORDER_REFLECT_101
    )
    f_max = float(feathered.max())
    if f_max < 1e-4:
        return 0.0, None
    feathered = np.clip(feathered / f_max, 0.0, 1.0).astype(np.float32)
    feathered[feathered < 0.01] = 0.0

    top_strength = candidates[0][0]
    confidence = float(np.clip(top_strength * 1.45, 0.0, 0.96))
    return confidence, feathered


def _detect_subject_candidate(
    frame_rgb: np.ndarray,
    depth_norm: np.ndarray,
) -> Tuple[float, Optional[np.ndarray], Optional[Tuple[float, float]], Optional[np.ndarray]]:
    """
    Detect a distinct localized foreground/mid-ground object or figure using depth
    prominence and connected-component isolation (rejecting full-frame planes).
    Returns (confidence, feathered_mask, (pivot_x, pivot_y), inpainted_bg_bgr).
    """
    h, w = frame_rgb.shape[:2]
    total_pixels = float(h * w)
    lum = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0

    # Local depth & luminance prominence relative to surrounding neighborhood
    depth_bg = cv2.GaussianBlur(
        depth_norm, ksize=(0, 0), sigmaX=46.0, sigmaY=46.0, borderType=cv2.BORDER_REFLECT_101
    )
    lum_bg = cv2.GaussianBlur(
        lum, ksize=(0, 0), sigmaX=40.0, sigmaY=40.0, borderType=cv2.BORDER_REFLECT_101
    )
    depth_prom = np.maximum(0.0, depth_norm - depth_bg)
    lum_prom = np.maximum(0.0, cv2.GaussianBlur(lum, (5, 5), 0) - lum_bg)

    # Strategy A: Localized protruding depth blob (foreground/midground object)
    # Exclude bottom 12% ground plane and outer 3% margins
    ys_grid, xs_grid = np.mgrid[0:h, 0:w].astype(np.float32)
    interior = (
        (ys_grid >= 0.08 * h)
        & (ys_grid <= 0.88 * h)
        & (xs_grid >= 0.04 * w)
        & (xs_grid <= 0.96 * w)
    )
    depth_band = (depth_norm >= 0.05) & (depth_norm <= 0.88)
    blob_bin = ((depth_prom > 0.045) & interior & depth_band).astype(np.uint8)
    blob_bin = cv2.morphologyEx(blob_bin, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))

    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(blob_bin, connectivity=8)
    best_score = 0.0
    best_mask: Optional[np.ndarray] = None
    best_pivot: Optional[Tuple[float, float]] = None

    for lbl in range(1, num_labels):
        x, y, bw, bh, area = stats[lbl]
        area_ratio = float(area) / total_pixels
        if area_ratio < 0.002 or area_ratio > 0.13:
            continue
        touches = int(x <= 8) + int(x + bw >= w - 8) + int(y <= 8) + int(y + bh >= h - 8)
        if touches >= 2:
            continue
        # Reject huge flat walls/planes
        if bw > 0.55 * w or bh > 0.78 * h:
            continue

        comp = labels == lbl
        mean_prom = float(depth_prom[comp].mean())
        mean_depth = float(depth_norm[comp].mean())
        aspect = float(bh) / max(float(bw), 1.0)
        upright_bonus = min(1.35, 0.8 + 0.25 * min(aspect, 2.2))
        border_penalty = 0.65 if touches == 1 else 1.0

        score = (
            min(1.0, mean_prom / 0.12)
            * (0.55 + 0.45 * min(1.0, mean_depth / 0.45))
            * upright_bonus
            * border_penalty
        )
        if score > best_score:
            best_score = score
            raw = comp.astype(np.float32)
            # Wide 28px feathering so edges melt smoothly
            feathered = cv2.GaussianBlur(
                raw, ksize=(0, 0), sigmaX=28.0, sigmaY=28.0, borderType=cv2.BORDER_REFLECT_101
            )
            f_max = float(feathered.max())
            if f_max > 1e-4:
                feathered = np.clip(feathered / f_max, 0.0, 1.0).astype(np.float32)
                feathered[feathered < 0.015] = 0.0
                best_mask = feathered
                cx, _ = centroids[lbl]
                best_pivot = (float(cx), float(y + 0.88 * bh))

    # Strategy B: Distant standing silhouette in foggy corridor (subtle depth + upright luminance prominence)
    corridor = (
        (ys_grid >= 0.30 * h)
        & (ys_grid <= 0.76 * h)
        & (xs_grid >= 0.12 * w)
        & (xs_grid <= 0.88 * w)
    ).astype(np.float32)
    mid_far = _smoothstep(0.04, 0.08, depth_norm) * (1.0 - _smoothstep(0.18, 0.30, depth_norm))
    fig_score = lum_prom * (0.015 + depth_prom) * corridor * mid_far
    fig_smooth = cv2.GaussianBlur(fig_score, ksize=(0, 0), sigmaX=12.0, sigmaY=24.0)
    peak_fig = float(fig_smooth.max())

    if peak_fig > 0.00055:
        fig_conf = float(np.clip(0.45 + 0.45 * min(1.0, peak_fig / 0.0022), 0.0, 0.90))
        if fig_conf > best_score:
            cy, cx = np.unravel_index(np.argmax(fig_smooth), fig_smooth.shape)
            dx_n = (xs_grid - float(cx)) / (0.032 * w)
            dy_n = (ys_grid - float(cy)) / (0.082 * h)
            env = np.exp(-0.5 * (dx_n * dx_n + dy_n * dy_n)).astype(np.float32)
            anchor_y = float(cy) + 0.075 * h
            taper = np.clip((anchor_y - ys_grid) / (0.13 * h), 0.12, 1.0).astype(np.float32)
            fig_mask = np.clip(env * taper, 0.0, 1.0)
            fig_mask = cv2.GaussianBlur(
                fig_mask, ksize=(0, 0), sigmaX=26.0, sigmaY=26.0, borderType=cv2.BORDER_REFLECT_101
            )
            f_max = float(fig_mask.max())
            if f_max > 1e-4:
                fig_mask = np.clip(fig_mask / f_max, 0.0, 1.0).astype(np.float32)
                fig_mask[fig_mask < 0.015] = 0.0
                best_score = fig_conf
                best_mask = fig_mask
                best_pivot = (float(cx), float(anchor_y))

    if best_mask is None or best_score < 0.35:
        return 0.0, None, None, None

    # Precompute clean inpainted background under the subject core so tiny sways leave zero torn holes
    frame_bgr = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2BGR)
    core_u8 = (best_mask > 0.35).astype(np.uint8) * 255
    core_u8 = cv2.dilate(core_u8, np.ones((15, 15), np.uint8), iterations=1)
    # Inpaint at half-res for speed & smoother natural background fill, then upscale
    small_bgr = cv2.resize(frame_bgr, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    small_mask = cv2.resize(core_u8, (w // 2, h // 2), interpolation=cv2.INTER_NEAREST)
    small_inpaint = cv2.inpaint(small_bgr, small_mask, inpaintRadius=7, flags=cv2.INPAINT_TELEA)
    inpaint_bg_bgr = cv2.resize(small_inpaint, (w, h), interpolation=cv2.INTER_CUBIC)
    bg_alpha = best_mask[:, :, None]
    clean_plate_bgr = np.clip(
        frame_bgr.astype(np.float32) * (1.0 - bg_alpha)
        + inpaint_bg_bgr.astype(np.float32) * bg_alpha,
        0.0,
        255.0,
    ).astype(np.uint8)

    confidence = float(np.clip(best_score, 0.0, 0.94))
    return confidence, best_mask, best_pivot, clean_plate_bgr


def _detect_mist_candidate(
    frame_rgb: np.ndarray,
    depth_norm: np.ndarray,
) -> Tuple[float, Optional[np.ndarray]]:
    """
    Identify low-texture, lower-contrast atmospheric zones (mist, fog bank, night sky,
    dim corridor haze) using local gradient energy, saturation, luminance, and depth.
    Returns (confidence, wide_feathered_mask_float32).
    """
    hsv = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2HSV)
    lum = cv2.cvtColor(frame_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    sat = hsv[:, :, 1].astype(np.float32) / 255.0

    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    grad = np.sqrt(gx * gx + gy * gy)
    grad_sm = cv2.GaussianBlur(
        grad, ksize=(0, 0), sigmaX=16.0, sigmaY=16.0, borderType=cv2.BORDER_REFLECT_101
    )

    lum_sm = cv2.GaussianBlur(
        lum, ksize=(0, 0), sigmaX=14.0, sigmaY=14.0, borderType=cv2.BORDER_REFLECT_101
    )
    sat_sm = cv2.GaussianBlur(
        sat, ksize=(0, 0), sigmaX=14.0, sigmaY=14.0, borderType=cv2.BORDER_REFLECT_101
    )

    low_edge = 1.0 - _smoothstep(0.025, 0.11, grad_sm)
    far_prior = 1.0 - _smoothstep(0.05, 0.24, depth_norm)
    bright_fog = _smoothstep(0.08, 0.20, lum_sm)
    desat_fog = 1.0 - _smoothstep(0.10, 0.26, sat_sm)

    mist_raw = low_edge * far_prior * bright_fog * desat_fog
    feathered = cv2.GaussianBlur(
        mist_raw, ksize=(0, 0), sigmaX=42.0, sigmaY=42.0, borderType=cv2.BORDER_REFLECT_101
    )

    m_max = float(feathered.max())
    if m_max < 0.06:
        return 0.0, None

    feathered = np.clip(feathered / m_max, 0.0, 1.0).astype(np.float32)
    feathered[feathered < 0.015] = 0.0

    coverage = float((feathered > 0.25).mean())
    if coverage < 0.01:
        return 0.0, None

    # Cap over-broad masks gently so most of the frame remains grounded
    if coverage > 0.22:
        feathered = np.power(feathered, 1.4).astype(np.float32)

    confidence = float(np.clip(0.38 + 0.44 * min(1.0, m_max / 0.48), 0.0, 0.82))
    return confidence, feathered


def _build_flicker_curve(total_frames: int, intensity: float, seed: int) -> np.ndarray:
    """Generate a deterministic, organic lamp flicker curve around 1.0."""
    rng = np.random.default_rng(seed + 307)
    t_sec = np.arange(total_frames, dtype=np.float32) / float(FPS)

    p1, p2, p3 = rng.uniform(0.0, 2.0 * math.pi, size=3)
    multi_sine = (
        0.50 * np.sin(2.0 * math.pi * 1.15 * t_sec + p1)
        + 0.32 * np.sin(2.0 * math.pi * 2.75 * t_sec + p2)
        + 0.18 * np.sin(2.0 * math.pi * 5.40 * t_sec + p3)
    )

    # Smooth random walk modulation
    steps = rng.normal(0.0, 0.18, size=total_frames).astype(np.float32)
    walk = np.zeros(total_frames, dtype=np.float32)
    acc = 0.0
    for i in range(total_frames):
        acc = 0.88 * acc + steps[i]
        walk[i] = acc
    walk = np.tanh(walk * 0.8)

    # Occasional brief eerie dim dip (1 or 2 dips depending on duration)
    dip = np.zeros(total_frames, dtype=np.float32)
    duration = total_frames / float(FPS)
    n_dips = 2 if duration >= 7.5 else 1
    for _ in range(n_dips):
        center = float(rng.uniform(1.0, max(1.5, duration - 0.8)))
        width = float(rng.uniform(0.12, 0.26))
        dip += np.exp(-0.5 * ((t_sec - center) / width) ** 2).astype(np.float32)
    dip = np.clip(dip, 0.0, 1.0)

    delta = intensity * (0.13 * multi_sine + 0.09 * walk - 0.28 * dip)
    return np.clip(1.0 + delta, 0.50, 1.28).astype(np.float32)


def _build_tremor_bursts(duration: float, breathing_intensity: float, tremor_chance: float, seed: int) -> Tuple[TremorBurst, ...]:
    """Generate 0-2 deterministic damped micro-tremor bursts (0.25s-0.45s, 1-3px)."""
    if tremor_chance <= 0.0 or duration < 2.0:
        return ()

    rng = np.random.default_rng(seed + 101)
    if duration >= 6.0 and rng.random() < tremor_chance:
        n_bursts = 2
    elif tremor_chance >= 0.10 or rng.random() < tremor_chance * 4.0:
        n_bursts = 1
    else:
        return ()

    bursts = []
    safe_end = max(1.2, duration - 0.85)
    windows = (
        [(0.8, safe_end)]
        if n_bursts == 1
        else [(0.75, duration * 0.48), (duration * 0.52, safe_end)]
    )
    for lo, hi in windows:
        if hi <= lo:
            continue
        start_sec = float(rng.uniform(lo, hi))
        burst_dur = float(rng.uniform(0.25, 0.45))
        amp_px = float(1.0 + 2.0 * min(1.0, 0.45 * breathing_intensity + 0.55 * tremor_chance))
        bursts.append(
            TremorBurst(
                start_sec=start_sec,
                duration_sec=burst_dur,
                freq_x=float(rng.uniform(15.0, 22.0)),
                freq_y=float(rng.uniform(13.0, 20.0)),
                phase_x=float(rng.uniform(0.0, 2.0 * math.pi)),
                phase_y=float(rng.uniform(0.0, 2.0 * math.pi)),
                amp_px=amp_px,
            )
        )
    return tuple(bursts)


def analyze_living_scene(
    frame_rgb: np.ndarray,
    depth_norm: np.ndarray,
    config: LivingMotionConfig,
    total_frames: int,
) -> LivingSceneAnalysis:
    """
    Analyze scene and prepare deterministic masks/curves for Module A & Module B.
    Zero manual masking required; handles safe fallback when requested target is absent.
    """
    rng = np.random.default_rng(config.seed)
    breath_phases = tuple(float(x) for x in rng.uniform(0.0, 2.0 * math.pi, size=4))
    breath_freqs = (
        float(rng.uniform(0.14, 0.18)),
        float(rng.uniform(0.14, 0.19)),
        float(rng.uniform(0.16, 0.22)),
        float(rng.uniform(0.14, 0.17)),
    )
    duration = total_frames / float(FPS)
    tremor_bursts = (
        _build_tremor_bursts(duration, config.breathing_intensity, config.tremor_chance, config.seed)
        if config.enable_breathing
        else ()
    )

    if not config.enable_living_element:
        diag = (
            f"Breathing: ON (intensity {config.breathing_intensity:.2f}, tremor {config.tremor_chance:.2f}) | Living Element: OFF"
            if config.enable_breathing
            else "Living Image: OFF"
        )
        return LivingSceneAnalysis(
            selected_target="None",
            confidence=0.0,
            auto_selected=False,
            diagnostic_text=diag,
            tremor_bursts=tremor_bursts,
            breath_phases=breath_phases,
            breath_freqs=breath_freqs,
        )

    # Evaluate all three candidates so Auto-Detect and safe fallback always have options
    light_conf, light_mask = _detect_light_candidate(frame_rgb, depth_norm)
    subj_conf, subj_mask, subj_pivot, inpaint_bg = _detect_subject_candidate(frame_rgb, depth_norm)
    mist_conf, mist_mask = _detect_mist_candidate(frame_rgb, depth_norm)

    requested = config.living_target
    auto_selected = requested == LIVING_TARGET_AUTO
    fallback_note = ""

    if requested == LIVING_TARGET_LIGHT:
        chosen = LIVING_TARGET_LIGHT if light_mask is not None else None
        if chosen is None:
            fallback_note = " (fallback from Light)"
    elif requested == LIVING_TARGET_SUBJECT:
        chosen = LIVING_TARGET_SUBJECT if subj_mask is not None else None
        if chosen is None:
            fallback_note = " (fallback from Subject)"
    elif requested == LIVING_TARGET_MIST:
        chosen = LIVING_TARGET_MIST if mist_mask is not None else None
        if chosen is None:
            fallback_note = " (fallback from Mist)"
    else:
        chosen = None

    if chosen is None:
        ranked = [
            (light_conf, LIVING_TARGET_LIGHT, light_mask is not None),
            (subj_conf, LIVING_TARGET_SUBJECT, subj_mask is not None),
            (mist_conf, LIVING_TARGET_MIST, mist_mask is not None),
        ]
        valid = [item for item in ranked if item[2]]
        if valid:
            valid.sort(key=lambda item: item[0], reverse=True)
            chosen = valid[0][1]
        else:
            chosen = "None"

    flicker_curve = None
    conf = 0.0
    if chosen == LIVING_TARGET_LIGHT:
        conf = light_conf
        flicker_curve = _build_flicker_curve(total_frames, config.living_intensity, config.seed)
    elif chosen == LIVING_TARGET_SUBJECT:
        conf = subj_conf
    elif chosen == LIVING_TARGET_MIST:
        conf = mist_conf

    prefix = "Auto-selected" if auto_selected else f"Selected{fallback_note}"
    diag = f"{prefix}: {chosen} (confidence {conf:.2f})"
    if config.enable_breathing:
        diag += f" | Breathing: ON ({config.breathing_intensity:.2f})"

    return LivingSceneAnalysis(
        selected_target=chosen,
        confidence=conf,
        auto_selected=auto_selected,
        diagnostic_text=diag,
        light_mask=light_mask if chosen == LIVING_TARGET_LIGHT else None,
        subject_mask=subj_mask if chosen == LIVING_TARGET_SUBJECT else None,
        subject_pivot=subj_pivot if chosen == LIVING_TARGET_SUBJECT else None,
        inpaint_bg_bgr=inpaint_bg if chosen == LIVING_TARGET_SUBJECT else None,
        mist_mask=mist_mask if chosen == LIVING_TARGET_MIST else None,
        mist_angle_rad=float(rng.uniform(-0.35, 0.35)),
        flicker_curve=flicker_curve,
        tremor_bursts=tremor_bursts,
        breath_phases=breath_phases,
        breath_freqs=breath_freqs,
    )


def compute_breathing_frame_params(
    frame_idx: int,
    config: LivingMotionConfig,
    analysis: LivingSceneAnalysis,
) -> Tuple[float, float, float, float]:
    """
    Return (scale_pulse, dx_px, dy_px, focal_plane) for Module A on frame_idx.
    """
    if not config.enable_breathing or config.breathing_intensity <= 0.0:
        return 1.0, 0.0, 0.0, 0.5

    sec = frame_idx / float(FPS)
    fade_in = min(1.0, sec / 0.5)
    bi = float(np.clip(config.breathing_intensity, 0.0, 1.0))

    f_s, f_x, f_y, f_dof = analysis.breath_freqs
    p_s, p_x, p_y, p_dof = analysis.breath_phases

    # ±0.5% to ±2.0% scale pulse scaled smoothly by breathing_intensity
    scale_amp = bi * 0.020
    scale_pulse = 1.0 + scale_amp * math.sin(2.0 * math.pi * f_s * sec + p_s) * fade_in

    # ±2 to ±8 px micro-drift at 1080p
    drift_amp = bi * 8.0
    dx_px = drift_amp * math.sin(2.0 * math.pi * f_x * sec + p_x) * fade_in
    dy_px = drift_amp * 0.75 * math.sin(2.0 * math.pi * f_y * sec + p_y) * fade_in

    # Rare damped micro-tremor burst
    for burst in analysis.tremor_bursts:
        if burst.start_sec <= sec <= burst.start_sec + burst.duration_sec:
            u = (sec - burst.start_sec) / burst.duration_sec
            env = math.sin(math.pi * u) * math.exp(-2.6 * u)
            dx_px += burst.amp_px * env * math.sin(2.0 * math.pi * burst.freq_x * sec + burst.phase_x)
            dy_px += burst.amp_px * 0.8 * env * math.sin(2.0 * math.pi * burst.freq_y * sec + burst.phase_y)

    # Smooth optical focus rack between distant background (0.12) and foreground (0.68)
    focal_plane = 0.40 + 0.28 * math.sin(2.0 * math.pi * f_dof * sec + p_dof)
    return scale_pulse, dx_px, dy_px, focal_plane


def apply_living_frame_effects(
    frame_bgr: np.ndarray,
    map_x: np.ndarray,
    map_y: np.ndarray,
    depth_norm: np.ndarray,
    frame_idx: int,
    total_frames: int,
    config: LivingMotionConfig,
    analysis: LivingSceneAnalysis,
) -> np.ndarray:
    """
    Render one 1080p BGR frame combining the base parallax remap coordinates with:
    - Module A (organic breathing, focus rack, damped micro-tremor)
    - Module B (Light/Lamp Flicker, Isolated Subject Sway, or Mist/Sky Drift)
    """
    sec = frame_idx / float(FPS)
    t_norm = frame_idx / max(total_frames - 1, 1)

    # --- Module A: breathing camera offset ---
    scale_pulse, dx_breath, dy_breath, focal_plane = compute_breathing_frame_params(
        frame_idx, config, analysis
    )
    if config.enable_breathing and config.breathing_intensity > 0.0:
        cx = (TARGET_WIDTH - 1.0) * 0.5
        cy = (TARGET_HEIGHT - 1.0) * 0.5
        inv_pulse = 1.0 / max(scale_pulse, 0.90)
        map_x = cx + (map_x - cx) * inv_pulse + dx_breath
        map_y = cy + (map_y - cy) * inv_pulse + dy_breath

    # --- Module B (geometric): Mist/Sky Drift advection ---
    if analysis.selected_target == LIVING_TARGET_MIST and analysis.mist_mask is not None:
        li = float(np.clip(config.living_intensity, 0.0, 1.0))
        drift_mag = (2.0 + 8.0 * li) * t_norm * min(1.0, sec / 0.4)
        dx_mist = drift_mag * math.cos(analysis.mist_angle_rad)
        dy_mist = -abs(drift_mag * 0.35) + 0.8 * li * math.sin(2.0 * math.pi * 0.16 * sec)
        map_x = map_x - dx_mist * analysis.mist_mask
        map_y = map_y - dy_mist * analysis.mist_mask

    map_x_32 = map_x.astype(np.float32)
    map_y_32 = map_y.astype(np.float32)

    # --- Module B (geometric): Isolated Subject Sway with clean inpainted background ---
    if (
        analysis.selected_target == LIVING_TARGET_SUBJECT
        and analysis.subject_mask is not None
        and analysis.inpaint_bg_bgr is not None
    ):
        li = float(np.clip(config.living_intensity, 0.0, 1.0))
        fade_sub = min(1.0, sec / 0.5)
        sway_x = (1.5 + 3.5 * li) * math.sin(2.0 * math.pi * 0.17 * sec) * fade_sub
        sway_y = (0.6 + 1.4 * li) * math.sin(2.0 * math.pi * 0.34 * sec + 0.5) * fade_sub
        angle_deg = (0.20 + 0.40 * li) * math.sin(2.0 * math.pi * 0.17 * sec) * fade_sub

        # Background layer has subject core cleanly inpainted so swayed edges never leave holes
        bg_warped = cv2.remap(
            analysis.inpaint_bg_bgr,
            map_x_32,
            map_y_32,
            interpolation=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_REFLECT_101,
        )

        # Apply subtle pivot rotation + translation to subject's sample coordinates
        px, py = analysis.subject_pivot or (TARGET_WIDTH * 0.5, TARGET_HEIGHT * 0.6)
        rad = math.radians(angle_deg)
        cos_a, sin_a = math.cos(rad), math.sin(rad)
        dx_p = map_x_32 - px
        dy_p = map_y_32 - py
        subj_map_x = (px + dx_p * cos_a + dy_p * sin_a - sway_x).astype(np.float32)
        subj_map_y = (py - dx_p * sin_a + dy_p * cos_a - sway_y).astype(np.float32)

        subj_warped = cv2.remap(
            frame_bgr,
            subj_map_x,
            subj_map_y,
            interpolation=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_REFLECT_101,
        )
        alpha = cv2.remap(
            analysis.subject_mask,
            subj_map_x,
            subj_map_y,
            interpolation=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=0.0,
        )[:, :, None]

        warped_bgr = np.clip(
            bg_warped.astype(np.float32) * (1.0 - alpha)
            + subj_warped.astype(np.float32) * alpha,
            0.0,
            255.0,
        ).astype(np.uint8)
    else:
        warped_bgr = cv2.remap(
            frame_bgr,
            map_x_32,
            map_y_32,
            interpolation=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_REFLECT_101,
        )

    # --- Module B (photometric): Light/Lamp Flicker ---
    if (
        analysis.selected_target == LIVING_TARGET_LIGHT
        and analysis.light_mask is not None
        and analysis.flicker_curve is not None
    ):
        light_m = cv2.remap(
            analysis.light_mask,
            map_x_32,
            map_y_32,
            interpolation=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=0.0,
        )
        gain = float(analysis.flicker_curve[frame_idx])
        delta = gain - 1.0
        # Subtle warm shift on BGR channels: boost R/G slightly on bright flare, attenuate B
        gain_b = 1.0 + delta * 0.72
        gain_g = 1.0 + delta * 0.96
        gain_r = 1.0 + delta * 1.12
        channel_gains = np.stack(
            [
                1.0 + (gain_b - 1.0) * light_m,
                1.0 + (gain_g - 1.0) * light_m,
                1.0 + (gain_r - 1.0) * light_m,
            ],
            axis=-1,
        )
        warped_bgr = np.clip(warped_bgr.astype(np.float32) * channel_gains, 0.0, 255.0).astype(
            np.uint8
        )

    # --- Module A (optical): Depth-Aware Focus Rack ---
    if config.enable_breathing and config.breathing_intensity > 0.0:
        bi = float(np.clip(config.breathing_intensity, 0.0, 1.0))
        blur_sigma = 0.8 + 2.2 * bi
        warped_depth = cv2.remap(
            depth_norm,
            map_x_32,
            map_y_32,
            interpolation=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_REFLECT_101,
        )
        coc = np.clip((np.abs(warped_depth - focal_plane) - 0.12) / 0.55, 0.0, 1.0)
        coc_weight = (coc * (0.25 + 0.55 * bi))[:, :, None].astype(np.float32)
        soft_bgr = cv2.GaussianBlur(
            warped_bgr,
            ksize=(0, 0),
            sigmaX=blur_sigma,
            sigmaY=blur_sigma,
            borderType=cv2.BORDER_REFLECT_101,
        )
        warped_bgr = np.clip(
            warped_bgr.astype(np.float32) * (1.0 - coc_weight)
            + soft_bgr.astype(np.float32) * coc_weight,
            0.0,
            255.0,
        ).astype(np.uint8)

    return warped_bgr
