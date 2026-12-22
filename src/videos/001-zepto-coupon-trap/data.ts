import rawData from "../../../videos/001-zepto-coupon-trap/data.json";
import rawContent from "../../../videos/001-zepto-coupon-trap/content.en.json";
import rawTe from "../../../videos/001-zepto-coupon-trap/script.te.json";
import rawKn from "../../../videos/001-zepto-coupon-trap/script.kn.json";
import { assertValidRange, computeNetExtraOutflow } from "./calc";

export type LangId = "te" | "kn";

export type Cue = {
  id: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  subBeatFrame: number;
  note: string;
};

export type LangScript = {
  language: LangId;
  voiceoverFile: string;
  durationSeconds: number;
  durationInFrames: number;
  fps: number;
  cues: Cue[];
};

export const VIDEO_DATA = rawData;
export const CONTENT_EN = rawContent;

export const SCRIPTS: Record<LangId, LangScript> = {
  te: rawTe as LangScript,
  kn: rawKn as LangScript,
};

// Runtime sanity check matching data.json figures
assertValidRange(VIDEO_DATA.figures.tipMin, VIDEO_DATA.figures.tipMax, "tip range");
const computedNet = computeNetExtraOutflow(
  VIDEO_DATA.figures.extraSpendRequired,
  VIDEO_DATA.figures.tipSelected,
  VIDEO_DATA.figures.couponDiscount
);
if (computedNet !== VIDEO_DATA.figures.netExtraOutflow) {
  throw new Error(
    `data.json mismatch: computed netExtraOutflow ${computedNet} !== ${VIDEO_DATA.figures.netExtraOutflow}`
  );
}

export const ASSETS = {
  cartPhoto: "videos/001-zepto-coupon-trap/shared/cart-grocery.jpg",
  riderPhoto: "videos/001-zepto-coupon-trap/shared/delivery-rider.jpg",
} as const;
