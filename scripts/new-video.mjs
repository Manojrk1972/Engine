import fs from "node:fs";
import path from "node:path";

/**
 * Zero-dependency per-video scaffolder for monetization-safe organization.
 * Usage: node scripts/new-video.mjs 001 mobile-margin-secret economics 16:9
 */
const [, , num, slug, pillar = "economics", format = "16:9"] = process.argv;

if (!num || !slug) {
  console.error(
    "Usage: node scripts/new-video.mjs <number> <slug> [economics|traps|engineering|origins] [16:9|9:16]"
  );
  process.exit(1);
}

const folderName = `${num.padStart(3, "0")}-${slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
const root = process.cwd();
const videoDir = path.join(root, "videos", folderName);
const srcVideoDir = path.join(root, "src", "videos", folderName);

const dirs = [
  path.join(videoDir, "assets", "shared"),
  path.join(videoDir, "assets", "kn"),
  path.join(videoDir, "assets", "te"),
  path.join(videoDir, "renders", "kn"),
  path.join(videoDir, "renders", "te"),
  srcVideoDir,
];

for (const d of dirs) {
  fs.mkdirSync(d, { recursive: true });
}

const manifest = {
  id: folderName,
  createdAt: new Date().toISOString().slice(0, 10),
  pillar,
  format,
  status: "scaffolding",
  originalityProof: {
    scriptWrittenByHuman: true,
    voiceoversRecordedSeparately: { kn: false, te: false },
    assetLicensesLoggedInDataJson: false,
  },
  bilingualDiffChecklist: {
    targetDiffPct: "20-30%",
    accentOrPaletteShift: "",
    mirroredOrAlternateLayouts: [],
    swappedRegionalExamples: { kn: "", te: "" },
    independentCueTiming: true,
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
      locale: "en-IN",
      figures: {},
      sources: [],
      assets: { shared: [], kn: [], te: [] },
    },
    null,
    2
  ) + "\n"
);

fs.writeFileSync(
  path.join(videoDir, "content.en.json"),
  JSON.stringify({ chapters: {}, scenes: {} }, null, 2) + "\n"
);

fs.writeFileSync(
  path.join(videoDir, "script.kn.json"),
  JSON.stringify({ language: "kn", voiceoverFile: "", cues: [] }, null, 2) + "\n"
);

fs.writeFileSync(
  path.join(videoDir, "script.te.json"),
  JSON.stringify({ language: "te", voiceoverFile: "", cues: [] }, null, 2) + "\n"
);

console.log(`Created video workspace:\n  - videos/${folderName}/\n  - src/videos/${folderName}/`);
console.log(`Drop your assets into: videos/${folderName}/assets/`);
