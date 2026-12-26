import fs from "node:fs";
import path from "node:path";

/**
 * Kannada-only episode scaffolder (50/50 Kannada + English typography).
 * Creates folder structure + a ready-to-edit composable Lego `timeline.json`.
 *
 * Usage:
 *   node scripts/new-video.mjs 004 mysore-palace-mystery origins 16:9
 */
const [, , num, slug, pillar = "traps", format = "16:9"] = process.argv;

if (!num || !slug) {
  console.error(
    "Usage: node scripts/new-video.mjs <number> <slug> [economics|traps|engineering|origins] [16:9|9:16]"
  );
  process.exit(1);
}

const folderName = `${num.padStart(3, "0")}-${slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
const root = process.cwd();
const videoDir = path.join(root, "videos", folderName);
const publicVideoDir = path.join(root, "public", "videos", folderName);
const srcVideoDir = path.join(root, "src", "videos", folderName);

const dirs = [
  path.join(videoDir, "assets"),
  path.join(videoDir, "renders"),
  path.join(publicVideoDir, "kn"),
  srcVideoDir,
];

for (const d of dirs) {
  fs.mkdirSync(d, { recursive: true });
}

const manifest = {
  id: folderName,
  language: "kn",
  typography: "50-50 kannada + english",
  createdAt: new Date().toISOString().slice(0, 10),
  pillar,
  format,
  status: "scaffolding",
  originalityProof: {
    scriptWrittenByHuman: true,
    voiceoverRecordedKn: false,
    assetLicensesLoggedInDataJson: false,
  },
};

fs.writeFileSync(
  path.join(videoDir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n"
);

fs.writeFileSync(
  path.join(videoDir, "data.json"),
  JSON.stringify(
    {
      videoId: folderName,
      locale: "kn-IN",
      figures: {},
      sources: [],
      assets: [],
    },
    null,
    2
  ) + "\n"
);

fs.writeFileSync(
  path.join(videoDir, "script.kn.json"),
  JSON.stringify({ language: "kn", voiceoverFile: "", cues: [] }, null, 2) + "\n"
);

const timeline = {
  id: folderName,
  fps: 30,
  width: format === "9:16" ? 1080 : 1920,
  height: format === "9:16" ? 1920 : 1080,
  audio: `videos/${folderName}/kn/vo-kn.wav`,
  bgm: null,
  style: {
    palette: pillar,
    grainOpacity: 0.08,
    vignetteOpacity: 0.34,
    accent: "#FFD93D",
    danger: "#E5254D",
    overlay: "ground_fog_drift",
    overlayOpacity: 0.16,
  },
  sfx: [],
  shots: [
    {
      at: "00:00:00",
      dur: 150,
      layout: "full-bleed",
      motion: "push-in",
      entry: "mask-reveal",
      surface: "noir-dark",
      asset: `videos/${folderName}/kn/s01.png`,
      kicker: "ಕನ್ನಡ ಕಿಕರ್",
      title: "ENGLISH HOOK",
      subtitle: "50-50 ಕನ್ನಡ + English",
      accent: "#FFD93D",
    },
  ],
};

fs.writeFileSync(
  path.join(srcVideoDir, "timeline.json"),
  JSON.stringify(timeline, null, 2) + "\n"
);

console.log(`Created Kannada-only episode workspace:`);
console.log(`  - videos/${folderName}/`);
console.log(`  - public/videos/${folderName}/kn/`);
console.log(`  - src/videos/${folderName}/timeline.json`);
console.log(`Next: drop vo-kn.wav + images, edit timeline.json, run: npm run check-timeline -- src/videos/${folderName}/timeline.json`);
