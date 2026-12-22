import React from "react";
import { AbsoluteFill } from "remotion";
import {
  CameraRig,
  HighlightUnderline,
  MaskHeadline,
  SceneShell,
  getPillarTheme,
  FONTS,
} from "./index";

export const EngineReadyCard: React.FC = () => {
  const theme = getPillarTheme("economics");
  return (
    <CameraRig durationInFrames={90} zoomFrom={1.0} zoomTo={1.04}>
      <SceneShell
        theme={theme}
        chapterTag="ENGINE / READY"
        ghostText="VOX-PLUS"
        leftNavyWedge
      >
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
            padding: 96,
          }}
        >
          <MaskHeadline fontSize={120} color={theme.ink} align="center">
            CHANNEL{" "}
            <span style={{ position: "relative", display: "inline-block" }}>
              ENGINE
              <HighlightUnderline cue={10} color={theme.accent} bottom={-8} />
            </span>
          </MaskHeadline>
          <div
            style={{
              marginTop: 32,
              fontFamily: FONTS.mono,
              fontSize: 32,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: theme.inkSoft,
            }}
          >
            DROP ASSETS + VOICEOVER + SCRIPT TO BUILD
          </div>
        </AbsoluteFill>
      </SceneShell>
    </CameraRig>
  );
};
