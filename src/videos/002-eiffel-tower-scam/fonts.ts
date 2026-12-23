import { loadFont as loadKannada } from "@remotion/google-fonts/NotoSansKannada";
import { FONTS } from "../../engine";
import type { Lang } from "./data";

const kannada = loadKannada("normal", {
  weights: ["600", "700", "800"],
  subsets: ["kannada", "latin"],
});

export function displayFont(lang: Lang): string {
  return lang === "kn" ? `${kannada.fontFamily}, ${FONTS.display}` : FONTS.display;
}

export function bodyFont(lang: Lang): string {
  return lang === "kn" ? `${kannada.fontFamily}, ${FONTS.mono}` : FONTS.mono;
}
