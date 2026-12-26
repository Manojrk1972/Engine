/**
 * Zero-token DaVinci Resolve 30fps timecode -> frame converter.
 * Automatically strips the default 01: hour offset.
 *
 * Usage:
 *   node scripts/tc-to-json.mjs 01:00:07:15 01:00:17:24 01:00:20:02
 */
const args = process.argv.slice(2);
const fps = 30;

if (args.length === 0) {
  console.error("Usage: node scripts/tc-to-json.mjs <TC1> <TC2> ...");
  process.exit(1);
}

function tcToFrame(tc) {
  if (typeof tc === "number") return Math.max(0, Math.round(tc));
  const parts = tc.trim().split(":").map((n) => Number(n) || 0);
  if (parts.length === 4) {
    const [hh, mm, ss, ff] = parts;
    const adjH = hh === 1 ? 0 : hh;
    return Math.max(0, Math.round((adjH * 3600 + mm * 60 + ss) * fps + ff));
  }
  if (parts.length === 3) {
    const [mm, ss, ff] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * fps + ff));
  }
  if (parts.length === 2) {
    const [mm, ss] = parts;
    return Math.max(0, Math.round((mm * 60 + ss) * fps));
  }
  return Math.max(0, Math.round((parts[0] ?? 0) * fps));
}

const out = Object.fromEntries(args.map((tc) => [tc, tcToFrame(tc)]));
console.log(JSON.stringify(out, null, 2));
