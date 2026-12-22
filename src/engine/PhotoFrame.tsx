import React from "react";
import { Img, staticFile } from "remotion";
import { CHANNEL_PALETTE, FONTS, LAYOUT } from "./themes";

export type PhotoFrameProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  tiltDeg?: number;
  labelTag?: string;
  tape?: boolean;
  tapeColor?: string;
  treatment?: "color" | "broll" | "archive";
  objectFit?: "cover" | "contain";
  imageScale?: number;
  style?: React.CSSProperties;
};

export const PhotoFrame: React.FC<PhotoFrameProps> = ({
  src,
  alt,
  width,
  height,
  tiltDeg = 0,
  labelTag,
  tape = false,
  tapeColor = "rgba(255, 217, 61, 0.74)",
  treatment = "color",
  objectFit = "cover",
  imageScale = 1,
  style,
}) => {
  const safeTilt = Math.max(-2.5, Math.min(2.5, tiltDeg));
  const filter =
    treatment === "archive"
      ? "grayscale(1) contrast(1.12) sepia(0.18)"
      : treatment === "broll"
        ? "saturate(0.84) contrast(1.06)"
        : "contrast(1.05)";

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        padding: 12,
        backgroundColor: CHANNEL_PALETTE.white,
        border: `${LAYOUT.cardBorder}px solid ${CHANNEL_PALETTE.ink}`,
        boxShadow: `${LAYOUT.cardShadow}px ${LAYOUT.cardShadow}px 0px ${CHANNEL_PALETTE.ink}`,
        borderRadius: 0,
        transform: `rotate(${safeTilt}deg)`,
        ...style,
      }}
    >
      {tape && (
        <div
          style={{
            position: "absolute",
            top: -18,
            left: 32,
            width: 126,
            height: 32,
            backgroundColor: tapeColor,
            border: `1px solid ${CHANNEL_PALETTE.ink}`,
            transform: "rotate(-4deg)",
            zIndex: 5,
          }}
        />
      )}

      <div
        style={{
          width: "100%",
          height: "100%",
          overflow: "hidden",
          backgroundColor: CHANNEL_PALETTE.white,
          display: "flex",
          justifyContent: "center",
          alignItems: treatment === "color" ? "flex-end" : "center",
        }}
      >
        <Img
          src={staticFile(src)}
          alt={alt}
          style={{
            width: "100%",
            height: "100%",
            objectFit,
            transform: imageScale !== 1 ? `scale(${imageScale})` : undefined,
            filter,
          }}
        />
      </div>

      {labelTag && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            backgroundColor: CHANNEL_PALETTE.ink,
            color: CHANNEL_PALETTE.white,
            fontFamily: FONTS.mono,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            padding: "6px 14px",
            zIndex: 4,
          }}
        >
          {labelTag}
        </div>
      )}
    </div>
  );
};
