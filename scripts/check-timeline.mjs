import fs from "node:fs";
import path from "node:path";

/**
 * Zero-token local validator for Lego `timeline.json` files.
 * Checks:
 *  - Every referenced audio/bgm/asset/cutout/sfx exists in public/ (cached)
 *  - SFX events have finite non-negative frame, valid key/alias from SfxTrigger.tsx,
 *    optional volume in [0, 1], and stay within durationInFrames bounds
 *  - Shot start frames (Resolve 30fps TC) stay within explicit durationInFrames
 *  - Anti-repetition: warns if consecutive shots share identical layout+motion+entry
 *  - Pacing: warns if any shot exceeds 8s (240 frames)
 *
 * Usage: node scripts/check-timeline.mjs src/videos/004-slug/timeline.json
 */
const targetArg = process.argv[2];
if (!targetArg) {
  console.error("Usage: node scripts/check-timeline.mjs <path-to-timeline.json>");
  process.exit(1);
}

const timelinePath = path.resolve(targetArg);
if (!fs.existsSync(timelinePath)) {
  console.error(`Missing timeline file: ${timelinePath}`);
  process.exit(1);
}

const publicDir = path.join(process.cwd(), "public");
const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
const fps = timeline.fps ?? 30;
let errors = 0;
let warnings = 0;

/**
 * Matches EpisodeRenderer.tsx `parseTimecodeToFrame` & scripts/tc-to-json.mjs `tcToFrame`.
 * Automatically strips the default 01: hour offset from Resolve timelines.
 */
function parseTimecodeToFrame(at, frameRate = 30) {
  if (typeof at === "number") return Math.max(0, Math.round(at));
  const parts = String(at).trim().split(":").map((n) => Number(n) || 0);
  if (parts.length === 4) {
    const [hh, mm, ss, ff] = parts;
    const adjH = hh === 1 ? 0 : hh;
    return Math.max(0, Math.round((adjH * 3600 + mm * 60 + ss) * frameRate + ff));
  }
  if (parts.length === 3) {
    const [mm, ss, ff] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * frameRate + ff));
  }
  if (parts.length === 2) {
    const [mm, ss] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * frameRate));
  }
  return Math.max(0, Math.round((parts[0] ?? 0) * frameRate));
}

/**
 * Dynamically loads curated SFX keys and semantic aliases from SfxTrigger.tsx
 * (falling back to src/assets/sfx_manifest.json) to prevent hardcoded drift.
 */
function loadSfxRegistry() {
  const sfxFiles = new Map();
  const aliases = new Map();
  const sfxTriggerPath = path.join(process.cwd(), "src", "components", "studio", "SfxTrigger.tsx");

  if (fs.existsSync(sfxTriggerPath)) {
    const src = fs.readFileSync(sfxTriggerPath, "utf8");
    const filesBlock = src.match(/export\s+const\s+SFX_FILES\s*=\s*\{([\s\S]*?)\}\s*as\s+const;/);
    if (filesBlock) {
      for (const m of filesBlock[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:\s*["']([^"']+)["']/gm)) {
        sfxFiles.set(m[1], m[2]);
      }
    }
    const aliasBlock = src.match(/const\s+EVENT_ALIASES[^=]*=\s*\{([\s\S]*?)\};/);
    if (aliasBlock) {
      for (const m of aliasBlock[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:\s*["']([^"']+)["']/gm)) {
        aliases.set(m[1], m[2]);
      }
    }
  }

  if (sfxFiles.size === 0) {
    const manifestPath = path.join(process.cwd(), "src", "assets", "sfx_manifest.json");
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      for (const [k, v] of Object.entries(manifest.curated ?? {})) {
        if (v?.file) sfxFiles.set(k, v.file);
      }
      for (const [a, target] of Object.entries(manifest.eventAliases ?? {})) {
        aliases.set(a, target);
      }
    }
  }

  return { sfxFiles, aliases };
}

const existsCache = new Map();
function checkPublicFile(rel, label) {
  if (!rel) return;
  const full = path.join(publicDir, rel);
  let exists = existsCache.get(full);
  if (exists === undefined) {
    exists = fs.existsSync(full);
    existsCache.set(full, exists);
  }
  if (!exists) {
    console.error(`[MISSING] ${label}: public/${rel}`);
    errors++;
  }
}

checkPublicFile(timeline.audio, "audio");
checkPublicFile(timeline.bgm, "bgm");

const shots = timeline.shots ?? [];
const globalOverlay = timeline.style?.overlay ?? null;
const explicitDuration =
  typeof timeline.durationInFrames === "number" && Number.isFinite(timeline.durationInFrames)
    ? timeline.durationInFrames
    : undefined;

const resolvedShots = shots.map((s, i) => {
  const from = s.at !== undefined ? parseTimecodeToFrame(s.at, fps) : 0;
  const nextFrom =
    i + 1 < shots.length && shots[i + 1].at !== undefined
      ? parseTimecodeToFrame(shots[i + 1].at, fps)
      : undefined;
  const dur = s.dur ?? (nextFrom !== undefined && nextFrom > from ? nextFrom - from : 150);
  return { shot: s, from, dur };
});

const totalDuration =
  explicitDuration ??
  (resolvedShots.length > 0
    ? Math.max(...resolvedShots.map((r) => r.from + Math.max(1, r.dur)))
    : undefined);

let prevSig = "";
for (let i = 0; i < resolvedShots.length; i++) {
  const { shot: s, from, dur } = resolvedShots[i];
  checkPublicFile(s.asset, `shot[${i}].asset`);
  checkPublicFile(s.cutout, `shot[${i}].cutout`);

  if (explicitDuration !== undefined && from >= explicitDuration) {
    console.error(
      `[BOUNDS] shot[${i}].at (${s.at} -> frame ${from}) exceeds durationInFrames (${explicitDuration})`
    );
    errors++;
  }

  if (globalOverlay && s.overlay) {
    console.warn(
      `[OVERLAY] shot[${i}] sets overlay "${s.overlay}" while style.overlay "${globalOverlay}" is active (auto-muted by EpisodeRenderer to keep 1 decoder)`
    );
    warnings++;
  }

  const sig = `${s.layout ?? "full-bleed"}|${s.motion ?? "push-in"}|${s.entry ?? "slide-up"}`;
  if (i > 0 && sig === prevSig) {
    console.warn(`[REPEAT] shot[${i - 1}] & shot[${i}] share identical combo (${sig})`);
    warnings++;
  }
  prevSig = sig;

  if (dur > fps * 8) {
    console.warn(`[PACING] shot[${i}] lasts ${(dur / fps).toFixed(1)}s (> 8s)`);
    warnings++;
  }
}

const sfxEvents = timeline.sfx ?? [];
if (sfxEvents.length > 0) {
  const { sfxFiles, aliases } = loadSfxRegistry();
  for (let i = 0; i < sfxEvents.length; i++) {
    const ev = sfxEvents[i];
    if (typeof ev?.frame !== "number" || !Number.isFinite(ev.frame) || ev.frame < 0) {
      console.error(`[SFX] sfx[${i}].frame must be a non-negative finite number (got ${ev?.frame})`);
      errors++;
    } else if (totalDuration !== undefined && ev.frame >= totalDuration) {
      console.error(
        `[SFX] sfx[${i}].frame (${ev.frame}) is out of bounds for durationInFrames (${totalDuration})`
      );
      errors++;
    }

    const type = ev?.type;
    const resolvedKey = aliases.has(type) ? aliases.get(type) : type;
    if (typeof type !== "string" || !sfxFiles.has(resolvedKey)) {
      console.error(`[SFX] sfx[${i}].type "${type}" is not a valid SFX key or alias`);
      errors++;
    } else {
      checkPublicFile(sfxFiles.get(resolvedKey), `sfx[${i}] (${type})`);
    }

    if (
      ev?.volume !== undefined &&
      (typeof ev.volume !== "number" || !Number.isFinite(ev.volume) || ev.volume < 0 || ev.volume > 1)
    ) {
      console.error(`[SFX] sfx[${i}].volume must be in [0, 1] (got ${ev.volume})`);
      errors++;
    }
  }
}

const sfxSummary = sfxEvents.length > 0 ? ` and ${sfxEvents.length} SFX event(s)` : "";
console.log(`Checked ${shots.length} shots${sfxSummary}: ${errors} error(s), ${warnings} warning(s).`);
if (errors > 0) process.exit(1);
