import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONTS, SPRINGS } from "../../engine";
import {
  AnimatedMap,
  HandDrawnMark,
  OverlayLayer,
  StudioGrainAndVignette,
} from "../../components/studio";
import {
  CUES,
  LANG_THEMES,
  type CueMap,
  type Lang,
  type LangTheme,
} from "./data";
import {
  CinemaChrome,
  CinemaPlate,
  CutoutHero,
  DossierPaper,
  ImpactLabel,
  ImpactShake,
  StampSlam,
} from "./ScenePrimitives";
import { displayFont } from "./fonts";

type Props = { lang: Lang };

function chapterForFrame(frame: number, c: CueMap): string {
  if (frame < c.s02_intro) return "01 // THE IMPOSSIBLE SALE";
  if (frame < c.s03_ready) return "02 // 1889 ORIGIN";
  if (frame < c.s04_enter) return "03 // THE 20-YEAR PROBLEM";
  if (frame < c.s05_fakeTeam) return "04 // ENTER VICTOR LUSTIG";
  if (frame < c.s06_andre) return "05 // FAKE PAPERS & SUITE";
  if (frame < c.s07_escape) return "06 // $70,000 BRIBE";
  if (frame < c.s08_silent) return "07 // TRUCKS ARRIVE";
  if (frame < c.s09_round2) return "08 // SILENCE TRAP";
  if (frame < c.s10_alcatraz) return "09 // ROUND 2 & ESCAPE";
  if (frame < c.s11_twist) return "10 // ALCATRAZ";
  if (frame < c.s11_outro) return "11 // FINAL TWIST";
  return "THE END";
}

function typewriter(
  text: string,
  frame: number,
  startFrame: number,
  charsPerFrame = 0.85
): string {
  const n = Math.max(0, Math.floor((frame - startFrame) * charsPerFrame));
  return text.slice(0, Math.min(text.length, n));
}

/**
 * Subtle cross-flash transition (6 frames) on dramatic cuts.
 */
const CutFlash: React.FC<{ color?: string; duration?: number; peak?: number }> = ({
  color = "#FFFFFF",
  duration = 7,
  peak = 0.22,
}) => {
  const frame = useCurrentFrame();
  if (frame >= duration) return null;
  const opacity = interpolate(frame, [0, duration], [peak, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{ backgroundColor: color, opacity, pointerEvents: "none" }}
    />
  );
};

// ---------------------------------------------------------------------------
// SCENE 1: HOOK (4 Rapid Shots — Aerial -> Hero + Victor -> Price -> Silhouette!)
// ---------------------------------------------------------------------------
const SceneHook: React.FC<{ c: CueMap; theme: LangTheme }> = ({ c, theme }) => {
  const frame = useCurrentFrame();
  const f1925 = c.hook_1925;
  const f70k = Math.max(f1925 + 60, c.hook_10cr - 90);
  const f10cr = c.hook_10cr;
  const fSold = c.hook_sold;
  const fTwist = c.hook_twist;
  const f0inch = c.hook_0inch;

  const amount = Math.round(
    interpolate(frame, [f1925 + 24, f70k], [0, 70000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const heroSide = theme.mirrorLayout ? "right" : "left";
  const textSide = theme.mirrorLayout
    ? { left: 96, textAlign: "left" as const }
    : { right: 96, textAlign: "right" as const };

  // Shot 1A (0 -> 0:07): Sweeping aerial Paris night
  if (frame < f1925 - 45) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/paris_aerial_night_1925.mp4"
          parallaxFrames={210}
          zoomFrom={1.0}
          zoomTo={1.12}
          brightness={0.86}
        />
        <OverlayLayer overlay="ground_fog_drift" opacity={0.26} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಪ್ಯಾರಿಸ್ // ಫೇಮಸ್ ಟವರ್" : "PARIS // FAMOUS LANDMARK"}
            title={theme.lang === "kn" ? "ಐಫೆಲ್ ಟವರ್ ಗೊತ್ತಾ?" : "YOU KNOW THE EIFFEL TOWER"}
            subtitle={theme.lang === "kn" ? "ಮಚ್ಚಾ, ಕೇಳು ಈ ಕಥೆ..." : "...RIGHT?"}
            accent={theme.accent}
            align="center"
            titleSize={theme.lang === "kn" ? 90 : 98}
            fontFamily={displayFont(theme.lang)}
            startFrame={4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // Shot 1B (0:07 -> 0:14): Foggy Eiffel + Victor cutout + 1925 + $70,000 ticker
  if (frame < f70k) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/eiffel_hero_fog.mp4"
          zoomFrom={1.02}
          zoomTo={1.12}
          brightness={0.84}
        />
        <OverlayLayer overlay="ground_fog_drift" opacity={0.28} loop={false} />
        <CutoutHero
          file="victor_lustig_cutout.png"
          side={heroSide}
          heightPct={94}
          enterFrame={f1925 - 42}
          flipX={theme.mirrorLayout}
        />
        <div style={{ position: "absolute", top: 155, maxWidth: 900, ...textSide }}>
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಆದ್ರೆ..." : "BUT IN..."}
            title="1925"
            subtitle={theme.lang === "kn" ? "ಒಬ್ಬ ಮನುಷ್ಯ ಇದನ್ನೇ ಮಾರಿದ!" : "ONE MAN DID THE IMPOSSIBLE"}
            accent={theme.accent}
            align={theme.mirrorLayout ? "left" : "right"}
            titleSize={148}
            fontFamily={displayFont(theme.lang)}
            startFrame={f1925 - 30}
          />
          <div
            style={{
              marginTop: 28,
              fontFamily: FONTS.mono,
              fontSize: 82,
              fontWeight: 900,
              color: theme.accent,
              textShadow: "0 8px 28px rgba(0,0,0,0.92)",
            }}
          >
            ${amount.toLocaleString("en-US")}
          </div>
        </div>
        <CutFlash peak={0.18} />
      </AbsoluteFill>
    );
  }

  // Shot 1C (0:14 -> 0:23): Macro bank notes + brass Eiffel figurine + SOLD!
  if (frame < fTwist) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="eiffel_price_tag_mood.png"
          zoomFrom={1.02}
          zoomTo={1.15}
          panX={[-10, 12]}
          brightness={0.78}
          contrast={1.12}
        />
        <OverlayLayer overlay="floating_dust_motes" opacity={0.32} loop={false} />
        <CutoutHero
          file="trans_cash_briefcase.png"
          side={theme.mirrorLayout ? "left" : "right"}
          heightPct={52}
          bottomPx={72}
          enterFrame={f70k + 4}
        />
        <div
          style={{
            position: "absolute",
            top: 150,
            left: theme.mirrorLayout ? undefined : 96,
            right: theme.mirrorLayout ? 96 : undefined,
            textAlign: theme.mirrorLayout ? "right" : "left",
            maxWidth: 960,
          }}
        >
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಅಂದಾಜು ಬೆಲೆ" : "PRICE TAG"}
            title="$70,000"
            subtitle={
              frame >= f10cr
                ? theme.lang === "kn"
                  ? "≈ ₹10 ಕೋಟಿಗೂ ಹೆಚ್ಚು!"
                  : "≈ ₹10 CRORE+ TODAY"
                : "IN 1925 DOLLARS"
            }
            accent={theme.accent}
            align={theme.mirrorLayout ? "right" : "left"}
            titleSize={138}
            fontFamily={displayFont(theme.lang)}
            startFrame={f70k}
          />
          <div style={{ marginTop: 34 }}>
            <StampSlam
              text="SOLD!"
              color={theme.danger}
              startFrame={fSold}
              rotate={theme.mirrorLayout ? 6 : -8}
              fontSize={114}
            />
          </div>
        </div>
        <CutFlash color={theme.accent} peak={0.16} />
      </AbsoluteFill>
    );
  }

  // Shot 1D (0:23 -> 0:35): Mysterious noir silhouette + 0 INCHES OWNED
  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/lustig_shadow_silhouette.mp4"
        parallaxFrames={210}
        zoomFrom={1.0}
        zoomTo={1.12}
        brightness={0.78}
      />
      <OverlayLayer overlay="incense_smoke_wisps" opacity={0.28} loop={false} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <ImpactLabel
          kicker={theme.lang === "kn" ? "ಅತಿ ದೊಡ್ಡ ಟ್ವಿಸ್ಟ್!" : "THE BIGGEST TWIST"}
          title={theme.lang === "kn" ? "ಆ ಟವರ್ ಅವನದ್ದೇ ಅಲ್ಲ!" : "NOT EVEN HIS TOWER"}
          accent={theme.danger}
          align="center"
          titleSize={theme.lang === "kn" ? 88 : 98}
          fontFamily={displayFont(theme.lang)}
          startFrame={fTwist}
        />
        {frame >= f0inch && (
          <div style={{ marginTop: 36 }}>
            <StampSlam
              text="0 INCHES OWNED"
              color={theme.accent}
              startFrame={f0inch}
              fontSize={68}
              rotate={-3}
            />
          </div>
        )}
      </div>
      <CutFlash color={theme.danger} peak={0.28} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 2: 1889 ORIGIN (5 Rapid Shots — Expo -> Revolution -> Blueprint -> 300m -> Crowd!)
// ---------------------------------------------------------------------------
const SceneOrigin1889: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const s100 = c.s02_100yr - c.s02_intro;
  const sEng = c.s02_eng - c.s02_intro;
  const sGustave = c.s02_gustave - c.s02_intro;
  const s300 = sGustave + 75;
  const s20 = c.s02_20yr - c.s02_intro;

  const meterVal = Math.round(
    interpolate(frame, [s300, s300 + 60], [0, 300], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const rulerPct = interpolate(frame, [s300, s300 + 60], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 2A: Expo gate (0:35 -> 0:45)
  if (frame < s100) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="france_1889_expo_gate.png"
          zoomFrom={1.02}
          zoomTo={1.12}
          panX={[-14, 14]}
          brightness={0.84}
        />
        <OverlayLayer overlay="floating_dust_motes" opacity={0.3} loop={false} />
        <div style={{ position: "absolute", top: 150, left: 96, maxWidth: 960 }}>
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಮೊದಲು ಕೇಳು" : "BACK TO THE BEGINNING"}
            title={
              frame >= c.s02_1889 - c.s02_intro
                ? "1889"
                : theme.lang === "kn"
                  ? "ಯಾಕೆ ಕಟ್ಟಿದ್ರು?"
                  : "WHY BUILD IT?"
            }
            subtitle={theme.lang === "kn" ? "ಫ್ರಾನ್ಸ್ // ಇಂಟರ್ನ್ಯಾಷನಲ್ ಇವೆಂಟ್" : "FRANCE // INTERNATIONAL EXPO"}
            accent={theme.accent}
            titleSize={frame >= c.s02_1889 - c.s02_intro ? 164 : 92}
            fontFamily={displayFont(theme.lang)}
            startFrame={4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 2B: French Revolution 1789 (0:45 -> 0:52)
  if (frame < sEng) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="french_revolution_1789.png"
          zoomFrom={1.04}
          zoomTo={1.14}
          brightness={0.8}
        />
        <OverlayLayer overlay="ash_embers_rising" opacity={0.36} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker="1789 → 1889"
            title={theme.lang === "kn" ? "100 ವರ್ಷ" : "100 YEARS"}
            subtitle={theme.lang === "kn" ? "ಫ್ರೆಂಚ್ ಕ್ರಾಂತಿಯ ನೆನಪಿಗೆ" : "OF THE FRENCH REVOLUTION"}
            accent={theme.accent}
            align="center"
            titleSize={140}
            fontFamily={displayFont(theme.lang)}
            startFrame={s100}
          />
        </div>
        <CutFlash color={theme.accent} peak={0.14} />
      </AbsoluteFill>
    );
  }

  // 2C: Blueprint desk / Gustave Eiffel (0:52 -> 0:58.5)
  if (frame < s300) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="gustave_blueprint_desk.png"
          zoomFrom={1.02}
          zoomTo={1.14}
          panY={[-12, 12]}
          brightness={0.82}
        />
        <OverlayLayer overlay="floating_dust_motes" opacity={0.32} loop={false} />
        <div style={{ position: "absolute", top: 170, left: 96, maxWidth: 960 }}>
          <ImpactLabel
            kicker="ENGINEERING POWER"
            title={frame >= sGustave ? "GUSTAVE EIFFEL" : "THE MASTER PLAN"}
            subtitle="BUILDING THE IMPOSSIBLE"
            accent={theme.accent}
            titleSize={106}
            startFrame={sEng}
          />
          {frame >= sGustave && (
            <HandDrawnMark
              variant="underline"
              width={660}
              height={55}
              color={theme.accent}
              startFrame={sGustave + 8}
              style={{ marginTop: 14 }}
            />
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // 2D: Ironworkers vertigo 2.5D parallax + 300m vertical ruler (0:58.5 -> 1:03)
  if (frame < s20) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/eiffel_iron_workers_1889.mp4"
          parallaxFrames={210}
          zoomFrom={1.0}
          zoomTo={1.1}
          brightness={0.84}
        />
        <OverlayLayer overlay="drizzle_mist" opacity={0.2} loop={false} />
        <div style={{ position: "absolute", top: 150, left: 96 }}>
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಕಬ್ಬಿಣದ ಟವರ್" : "PURE WROUGHT IRON"}
            title="300 METERS"
            subtitle={theme.lang === "kn" ? "ಪ್ರಪಂಚದಲ್ಲೇ ಅತಿ ಎತ್ತರ!" : "TALLEST STRUCTURE ON EARTH"}
            accent={theme.accent}
            titleSize={114}
            fontFamily={displayFont(theme.lang)}
            startFrame={s300}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: 118,
            bottom: 130,
            height: 760,
            width: 240,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
            gap: 20,
          }}
        >
          <div style={{ textAlign: "right", marginBottom: `${rulerPct * 0.72}%` }}>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 78,
                color: "#FFFFFF",
                textShadow: "0 8px 24px rgba(0,0,0,0.92)",
              }}
            >
              {meterVal}m
            </div>
          </div>
          <div
            style={{
              width: 18,
              height: "100%",
              backgroundColor: "rgba(255,255,255,0.2)",
              border: "2px solid rgba(255,255,255,0.5)",
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <div
              style={{
                width: "100%",
                height: `${rulerPct}%`,
                backgroundColor: theme.accent,
                boxShadow: `0 0 22px ${theme.accent}`,
              }}
            />
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 2E: Bustling 1889 crowd + 20-year contract stamp (1:03 -> 1:09)
  return (
    <AbsoluteFill>
      <CinemaPlate
        image="paris_1889_crowd.png"
        zoomFrom={1.02}
        zoomTo={1.12}
        panX={[12, -14]}
        brightness={0.84}
      />
      <OverlayLayer overlay="floating_dust_motes" opacity={0.3} loop={false} />
      <div style={{ position: "absolute", top: 165, left: 96, maxWidth: 980 }}>
        <ImpactLabel
          kicker="WORLD'S FAIR ICON"
          title="TEMPORARY ONLY"
          subtitle="SIGNED FOR JUST 20 YEARS"
          accent={theme.accent}
          titleSize={98}
          startFrame={s20}
        />
        <div style={{ marginTop: 32 }}>
          <StampSlam
            text="20-YEAR CONTRACT"
            color={theme.danger}
            startFrame={s20 + 6}
            fontSize={62}
            rotate={-4}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 3: 20-YEAR EXPIRY & SCRAP (4 Rapid Shots — Contract -> Scrapyard -> Cafe -> Rust!)
// ---------------------------------------------------------------------------
const SceneRust: React.FC<{ c: CueMap; theme: LangTheme }> = ({ c, theme }) => {
  const frame = useCurrentFrame();
  const sScrap = c.s03_scrap - c.s03_ready;
  const sCafe = sScrap + 120; // ~1:18
  const sWaste = c.s03_waste - c.s03_ready;

  const year = Math.round(
    interpolate(frame, [0, Math.max(30, sScrap - 10)], [1889, 1909], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // 3A: Stamped contract book (1:09 -> 1:13)
  if (frame < sScrap) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="paris_contract_stamped.png"
          zoomFrom={1.04}
          zoomTo={1.16}
          brightness={0.82}
        />
        <OverlayLayer overlay="floating_dust_motes" opacity={0.3} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: FONTS.display,
              fontWeight: 900,
              fontSize: 162,
              color: "#FFFFFF",
              textShadow: "0 12px 36px rgba(0,0,0,0.92)",
            }}
          >
            {year}
          </div>
          <StampSlam
            text="TIME'S UP!"
            color={theme.danger}
            startFrame={42}
            fontSize={72}
            rotate={-4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 3B: Scrapyard iron pile 2.5D parallax (1:13 -> 1:18)
  if (frame < sCafe) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/scrapyard_iron_pile.mp4"
          parallaxFrames={210}
          zoomFrom={1.0}
          zoomTo={1.1}
          brightness={0.78}
        />
        <OverlayLayer overlay="drizzle_mist" opacity={0.26} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಸರ್ಕಾರದ ಪ್ಲಾನ್" : "GOVERNMENT TALKS"}
            title={theme.lang === "kn" ? "ಬಿಚ್ಚಿ ಹಾಕ್ತಾರಾ?" : "DISMANTLE IT?"}
            accent={theme.accent}
            align="center"
            titleSize={106}
            fontFamily={displayFont(theme.lang)}
            startFrame={sScrap}
          />
          <div style={{ marginTop: 30 }}>
            <StampSlam
              text="SELL FOR SCRAP"
              color={theme.danger}
              startFrame={sScrap + 20}
              fontSize={70}
              rotate={-3}
            />
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 3C: Rainy Paris critics cafe (1:18 -> 1:20)
  if (frame < sWaste) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="paris_critics_cafe.png"
          zoomFrom={1.04}
          zoomTo={1.12}
          brightness={0.82}
        />
        <OverlayLayer overlay="night_rain_angled" opacity={0.26} loop={false} />
        <div style={{ position: "absolute", bottom: 190, left: 96, maxWidth: 960 }}>
          <ImpactLabel
            kicker="PARIS CRITICS"
            title="“UGLY DESIGN”"
            accent={theme.accent}
            titleSize={98}
            startFrame={sCafe}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 3D: Rust closeup 2.5D parallax (1:20 -> 1:25)
  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/eiffel_rust_closeup.mp4"
        zoomFrom={1.02}
        zoomTo={1.14}
        brightness={0.76}
      />
      <OverlayLayer overlay="drizzle_mist" opacity={0.24} loop={false} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <StampSlam
          text="“JUST IRON WASTE”"
          color={theme.danger}
          startFrame={sWaste}
          fontSize={80}
          rotate={-3}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 4: ENTER VICTOR LUSTIG (Dark Dossier + Hotel Plan Pills!)
// ---------------------------------------------------------------------------
const SceneVictorReveal: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const sName = c.s04_name - c.s04_enter;
  const sIdea = c.s04_idea - c.s04_enter;
  const sPlan = c.s04_fakePlan - c.s04_enter;
  const heroSide = theme.mirrorLayout ? "left" : "right";
  const textStyle = theme.mirrorLayout
    ? { right: 96, textAlign: "right" as const }
    : { left: 96, textAlign: "left" as const };
  const scanY = interpolate((frame * 5) % 900, [0, 900], [0, 100]);

  if (frame < sPlan) {
    return (
      <AbsoluteFill
        style={{
          background: `linear-gradient(135deg, ${theme.darkBg} 0%, ${theme.darkBgEnd} 100%)`,
        }}
      >
        <OverlayLayer overlay="incense_smoke_wisps" opacity={0.28} loop={false} />
        <CutoutHero
          file="victor_lustig_cutout.png"
          side={heroSide}
          heightPct={96}
          enterFrame={6}
          flipX={!theme.mirrorLayout}
          glowColor="rgba(229,37,77,0.34)"
        />
        <div
          style={{
            position: "absolute",
            top: `${scanY}%`,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${theme.danger}, transparent)`,
            opacity: 0.45,
          }}
        />
        <div style={{ position: "absolute", top: 185, maxWidth: 960, ...textStyle }}>
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಅಸಲಿ ಕಿಲಾಡಿ ಎಂಟ್ರಿ!" : "ENTER THE MASTERMIND"}
            title={frame >= sName ? "VICTOR LUSTIG" : theme.lang === "kn" ? "ಮಾಸ್ಟರ್‌ಮೈಂಡ್ ವಿಲನ್" : "THE REAL VILLAIN"}
            subtitle={theme.lang === "kn" ? "ಇತಿಹಾಸದ ಅತಿ ದೊಡ್ಡ ವಂಚಕ" : "HISTORY'S SMOOTHEST CON MAN"}
            accent={theme.accent}
            align={theme.mirrorLayout ? "right" : "left"}
            titleSize={frame >= sName ? 110 : 88}
            fontFamily={displayFont(theme.lang)}
            startFrame={6}
          />
          {frame >= sIdea && (
            <div style={{ marginTop: 34, display: "inline-block", position: "relative" }}>
              <StampSlam
                text="DANGEROUS IDEA"
                color={theme.danger}
                startFrame={sIdea}
                fontSize={54}
                rotate={theme.mirrorLayout ? 4 : -4}
              />
              <HandDrawnMark
                variant="underline"
                width={520}
                height={55}
                color={theme.accent}
                startFrame={sIdea + 12}
                style={{ position: "absolute", bottom: -32, left: 0 }}
              />
            </div>
          )}
        </div>
        <CutFlash color={theme.danger} peak={0.25} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/hotel_crillon_room_1925.mp4"
        zoomFrom={1.0}
        zoomTo={1.1}
        brightness={0.68}
      />
      <OverlayLayer overlay="candle_lamp_flicker" opacity={0.22} loop={false} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <ImpactLabel
          kicker="HIS PLAN"
          title="THE ULTIMATE CON"
          accent={theme.accent}
          align="center"
          titleSize={98}
          startFrame={sPlan}
        />
        <div style={{ marginTop: 44, display: "flex", gap: 26 }}>
          {["1. SCRAP TALK", "2. FAKE GOVT", "3. SELL IT!"].map((step, i) => (
            <div
              key={step}
              style={{
                backgroundColor: i === 2 ? theme.danger : "rgba(18,16,18,0.88)",
                border: `4px solid ${i === 2 ? "#FFFFFF" : theme.accent}`,
                color: "#FFFFFF",
                fontFamily: FONTS.mono,
                fontWeight: 900,
                fontSize: 34,
                padding: "18px 30px",
                boxShadow: "10px 10px 0 rgba(0,0,0,0.65)",
                opacity: interpolate(
                  frame,
                  [sPlan + i * 24, sPlan + i * 24 + 10],
                  [0, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                ),
              }}
            >
              {step}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 5: FAKE TEAM -> TYPEWRITER PAPERS -> SECRET DEALERS MEETING
// ---------------------------------------------------------------------------
const SceneFakePapers: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const sPapers = c.s05_papers - c.s05_fakeTeam;
  const sDealers = c.s05_dealers - c.s05_fakeTeam;

  // 5A: Con team shadows (1:43 -> 1:45)
  if (frame < sPapers) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="con_team_shadows.png"
          zoomFrom={1.04}
          zoomTo={1.14}
          brightness={0.78}
        />
        <OverlayLayer overlay="candle_lamp_flicker" opacity={0.24} loop={false} />
        <div style={{ position: "absolute", top: 150, left: 96 }}>
          <ImpactLabel
            kicker="STEP 1"
            title="FAKE TEAM READY"
            accent={theme.accent}
            titleSize={98}
            startFrame={4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 5B: Typewriter forged papers (1:45 -> 1:52)
  if (frame < sDealers + 90) {
    const line1 = typewriter("MINISTÈRE DES POSTES & TÉLÉGRAPHES // 1925", frame, sPapers, 1.1);
    const line2 = typewriter("CONFIDENTIAL: EIFFEL TOWER SCRAP SALE", frame, sPapers + 20, 0.9);
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/hotel_crillon_room_1925.mp4"
          zoomFrom={1.0}
          zoomTo={1.08}
          brightness={0.58}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <DossierPaper
            width={1120}
            height={650}
            rotate={theme.mirrorLayout ? 1.6 : -1.6}
            enterFrame={sPapers}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 800,
                color: "#5B4A38",
                letterSpacing: "0.14em",
                marginBottom: 16,
              }}
            >
              {line1}
            </div>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 60,
                color: "#1B1712",
                lineHeight: 1.08,
                borderBottom: "4px solid #1B1712",
                paddingBottom: 18,
              }}
            >
              {line2}
            </div>
            <StampSlam
              text="100% FORGED"
              color={theme.danger}
              bgColor="rgba(236,228,210,0.9)"
              startFrame={sPapers + 40}
              rotate={-10}
              fontSize={72}
              style={{ position: "absolute", right: 34, bottom: 26 }}
            />
          </DossierPaper>
        </div>
      </AbsoluteFill>
    );
  }

  // 5C: Secret scrap dealers meeting (1:51 -> 1:56)
  return (
    <AbsoluteFill>
      <CinemaPlate
        image="scrap_dealers_meeting.png"
        zoomFrom={1.02}
        zoomTo={1.12}
        brightness={0.78}
      />
      <OverlayLayer overlay="incense_smoke_wisps" opacity={0.28} loop={false} />
      <div style={{ position: "absolute", top: 140, left: 96, maxWidth: 960 }}>
        <ImpactLabel
          kicker={theme.lang === "kn" ? "ಹೋಟೆಲ್ ಸೀಕ್ರೆಟ್ ಮೀಟಿಂಗ್" : "HÔTEL DE CRILLON"}
          title="TOP SECRET DEAL"
          subtitle={theme.lang === "kn" ? "ಪ್ಯಾರಿಸ್‌ನ ದೊಡ್ಡ ಗುಜರಿ ವ್ಯಾಪಾರಿಗಳು" : "TOP PARIS SCRAP DEALERS INVITED"}
          accent={theme.accent}
          titleSize={94}
          fontFamily={displayFont(theme.lang)}
          startFrame={sDealers + 90}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 6: ANDRÉ POISSON SHOWDOWN -> HANDSHAKE BRIBE + CASH BRIEFCASE!
// ---------------------------------------------------------------------------
const SceneBribe: React.FC<{ c: CueMap; theme: LangTheme }> = ({ c, theme }) => {
  const frame = useCurrentFrame();
  const s70k = c.s06_70k - c.s06_andre;
  const sBribe = c.s06_bribe - c.s06_andre;

  // 6A: Victor vs André cutout showdown (1:56 -> 2:03)
  if (frame < s70k) {
    return (
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 42%, #261C15 0%, ${theme.darkBg} 76%)`,
        }}
      >
        <OverlayLayer overlay="floating_dust_motes" opacity={0.28} loop={false} />
        <CutoutHero file="victor_lustig_cutout.png" side="left" heightPct={90} enterFrame={0} />
        <CutoutHero file="andre_poisson_cutout.png" side="right" heightPct={88} enterFrame={6} />
        <div
          style={{
            position: "absolute",
            top: 170,
            left: "50%",
            width: 740,
            marginLeft: -370,
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker="THE TARGET"
            title="ANDRÉ POISSON"
            subtitle="FELL STRAIGHT INTO THE TRAP"
            accent={theme.accent}
            align="center"
            titleSize={78}
            startFrame={4}
          />
          <HandDrawnMark
            variant="arrow"
            width={340}
            height={110}
            color={theme.danger}
            strokeWidth={7}
            startFrame={26}
            style={{ margin: "28px auto 0" }}
          />
        </div>
      </AbsoluteFill>
    );
  }

  // 6B: Handshake bribe macro + floating cash briefcase + $70,000 + PAID! (2:03 -> 2:11)
  const amount = Math.round(
    interpolate(frame, [s70k, s70k + 36], [0, 70000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  return (
    <AbsoluteFill>
      <CinemaPlate
        image="handshake_bribe_closeup.png"
        zoomFrom={1.04}
        zoomTo={1.16}
        brightness={0.72}
      />
      <OverlayLayer overlay="floating_dust_motes" opacity={0.3} loop={false} />
      <CutoutHero
        file="trans_cash_briefcase.png"
        side="right"
        heightPct={56}
        bottomPx={60}
        enterFrame={s70k + 4}
      />
      <div style={{ position: "absolute", top: 165, left: 96, maxWidth: 960 }}>
        <div
          style={{
            fontFamily: FONTS.display,
            fontWeight: 900,
            fontSize: 132,
            color: theme.accent,
            textShadow: "0 10px 30px rgba(0,0,0,0.92)",
          }}
        >
          ${amount.toLocaleString("en-US")}
        </div>
        {frame >= sBribe && (
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 38,
              fontWeight: 800,
              color: "#FFFFFF",
              letterSpacing: "0.06em",
              textShadow: "0 4px 16px rgba(0,0,0,0.95)",
            }}
          >
            + SECRET BRIBE & COMMISSION
          </div>
        )}
        <div style={{ marginTop: 32 }}>
          <StampSlam
            text="PAID!"
            color="#1E9E5A"
            startFrame={sBribe + 10}
            fontSize={96}
            rotate={-6}
          />
        </div>
      </div>
      <CutFlash color={theme.accent} peak={0.18} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 7: ORIENT EXPRESS ESCAPE (2:11 -> 2:15) -> TRUCKS ARRIVE (2:15 -> 2:28)
// ---------------------------------------------------------------------------
const SceneTrucksShock: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const sTrucks = c.s07_trucks - c.s07_escape;
  const sFool = c.s07_fool - c.s07_escape;

  if (frame < sTrucks) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/victor_train_escape.mp4"
          parallaxFrames={210}
          zoomFrom={1.0}
          zoomTo={1.12}
          brightness={0.82}
        />
        <OverlayLayer overlay="ground_fog_drift" opacity={0.32} loop={false} />
        <div style={{ position: "absolute", top: 155, left: 96 }}>
          <ImpactLabel
            kicker="CASH IN HAND"
            title="ESCAPED!"
            subtitle="VANISHED INTO THE NIGHT"
            accent={theme.accent}
            titleSize={126}
            startFrame={4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/andre_trucks_eiffel_shock.mp4"
        zoomFrom={1.0}
        zoomTo={1.12}
        brightness={0.84}
      />
      <OverlayLayer overlay="drizzle_mist" opacity={0.2} loop={false} />
      <div style={{ position: "absolute", top: 120, left: 96, maxWidth: 1020 }}>
        <ImpactLabel
          kicker={theme.lang === "kn" ? "ಮರುದಿನ ಬೆಳಿಗ್ಗೆ" : "THE NEXT MORNING"}
          title={theme.lang === "kn" ? "ಲಾರಿ & ಆಳುಗಳು ಬಂದ್ರು!" : "TRUCKS & WORKERS ARRIVED"}
          subtitle={
            frame >= sFool
              ? theme.lang === "kn"
                ? "ಇತಿಹಾಸದ ಅತಿ ದೊಡ್ಡ ಬಕ್ರಾ!"
                : "HISTORY'S BIGGEST FOOL"
              : theme.lang === "kn"
                ? "ಟವರ್ ಬಿಚ್ಚೋಕೆ ಅಂತ..."
                : "...TO DISMANTLE THE EIFFEL TOWER"
          }
          accent={theme.accent}
          titleSize={82}
          fontFamily={displayFont(theme.lang)}
          startFrame={sTrucks}
        />
        {frame >= sFool && (
          <div style={{ marginTop: 28 }}>
            <StampSlam
              text="SCAMMED!"
              color={theme.danger}
              startFrame={sFool}
              fontSize={98}
              rotate={-7}
            />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 8: SILENCE TRAP (2:28 -> 2:46)
// ---------------------------------------------------------------------------
const SceneSilenceTrap: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const sLaugh = c.s08_laugh - c.s08_silent;
  const sBribeJail = c.s08_bribeJail - c.s08_silent;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${theme.darkBg} 0%, ${theme.darkBgEnd} 100%)`,
      }}
    >
      <OverlayLayer overlay="tunnel_vignette_pulse" opacity={0.34} loop={false} />
      <CutoutHero
        file="andre_poisson_cutout.png"
        side="right"
        heightPct={89}
        enterFrame={4}
        dim={0.76}
      />
      <div style={{ position: "absolute", top: 150, left: 96, maxWidth: 960 }}>
        <ImpactLabel
          kicker={theme.lang === "kn" ? "ಪೊಲೀಸ್ ಕಂಪ್ಲೇಂಟ್: ZERO" : "POLICE REPORTS: ZERO"}
          title={theme.lang === "kn" ? "ಯಾಕೆ ಹೇಳಲಿಲ್ಲ?" : "WHY DIDN'T HE REPORT IT?"}
          accent={theme.accent}
          titleSize={84}
          fontFamily={displayFont(theme.lang)}
          startFrame={4}
        />
        <div
          style={{
            marginTop: 42,
            display: "flex",
            flexDirection: "column",
            gap: 28,
            alignItems: "flex-start",
          }}
        >
          <StampSlam
            text="1. PURE HUMILIATION"
            color={theme.accent}
            startFrame={sLaugh}
            fontSize={50}
            rotate={-2}
          />
          <StampSlam
            text="2. HE PAID A BRIBE!"
            color={theme.danger}
            startFrame={sBribeJail}
            fontSize={52}
            rotate={1.5}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 9: ROUND 2 -> FRENCH POLICE -> ANIMATED MAP -> STEAMSHIP!
// ---------------------------------------------------------------------------
const SceneRoundTwoEscape: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const sSmart = c.s09_smartDealer - c.s09_round2;
  const sPolice = c.s09_police - c.s09_round2;
  const sAmerica = c.s09_america - c.s09_round2;
  const sShip = c.s09_cheatingUS - c.s09_round2;

  const sirenPulse =
    frame >= sPolice && frame < sAmerica
      ? 0.25 + 0.18 * Math.sin(frame * 0.55)
      : 0;

  if (frame < sPolice) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/eiffel_hero_fog.mp4"
          zoomFrom={1.06}
          zoomTo={1.16}
          brightness={0.62}
        />
        <OverlayLayer overlay="entity_static_glitch" opacity={0.14} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker={frame >= sSmart ? "BIG MISTAKE" : "NO POLICE? BACK TO PARIS!"}
            title="SOLD A SECOND TIME"
            accent={theme.accent}
            align="center"
            titleSize={98}
            startFrame={4}
          />
          <div style={{ marginTop: 34 }}>
            <StampSlam
              text={frame >= sSmart ? "SHARP DEALER!" : "ATTEMPT #2"}
              color={theme.danger}
              startFrame={frame >= sSmart ? sSmart : 150}
              fontSize={80}
              rotate={-5}
            />
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (frame < sAmerica) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          image="french_police_1925.png"
          zoomFrom={1.04}
          zoomTo={1.14}
          brightness={0.78}
        />
        <OverlayLayer overlay="night_rain_angled" opacity={0.28} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <StampSlam
            text="POLICE CALLED!"
            color={theme.danger}
            startFrame={sPolice}
            fontSize={96}
            rotate={-4}
          />
        </div>
        <AbsoluteFill
          style={{
            boxShadow: `inset 0 0 180px ${theme.danger}`,
            opacity: sirenPulse,
            pointerEvents: "none",
          }}
        />
      </AbsoluteFill>
    );
  }

  if (frame < sShip) {
    return (
      <Sequence from={sAmerica}>
        <AbsoluteFill>
          <AnimatedMap
            center={[-36, 44]}
            scaleFrom={420}
            scaleTo={640}
            highlightId="840"
            backgroundColor="#0C1422"
            landColor="#1C2A3E"
            borderColor="#324764"
            highlightColor={theme.accent}
            routeColor={theme.danger}
            pins={[
              { label: "PARIS", coords: [2.35, 48.85], color: theme.accent },
              { label: "AMERICA", coords: [-74.0, 40.71], color: theme.danger },
            ]}
          />
          <div style={{ position: "absolute", top: 118, left: 96 }}>
            <ImpactLabel
              kicker="FLED ACROSS THE ATLANTIC"
              title="ESCAPE TO AMERICA"
              accent={theme.accent}
              titleSize={74}
              startFrame={4}
            />
          </div>
        </AbsoluteFill>
      </Sequence>
    );
  }

  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/steamship_atlantic_1925.mp4"
        zoomFrom={1.0}
        zoomTo={1.1}
        brightness={0.78}
      />
      <OverlayLayer overlay="ground_fog_drift" opacity={0.28} loop={false} />
      <div style={{ position: "absolute", top: 140, left: 96 }}>
        <ImpactLabel
          kicker="NEW CONTINENT, SAME CON"
          title="AMERICA // 1926"
          subtitle="...UNTIL HIS LUCK RAN OUT"
          accent={theme.accent}
          titleSize={88}
          startFrame={sShip}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 10: ALCATRAZ ISLAND (3:12 -> 3:15) -> CELLBLOCK BARS (3:15 -> 3:19)
// ---------------------------------------------------------------------------
const SceneAlcatraz: React.FC<{ c: CueMap; theme: LangTheme }> = ({ c, theme }) => {
  const frame = useCurrentFrame();
  const sDied = c.s10_died - c.s10_alcatraz;

  if (frame < sDied) {
    return (
      <AbsoluteFill>
        <CinemaPlate
          parallaxClip="parallax/eiffel/alcatraz_island_fog.mp4"
          parallaxFrames={210}
          zoomFrom={1.0}
          zoomTo={1.1}
          brightness={0.78}
        />
        <OverlayLayer overlay="ground_fog_drift" opacity={0.3} loop={false} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಕೊನೆಗೆ ಸಿಕ್ಕಿಬಿದ್ದ!" : "FINALLY CAUGHT IN THE USA"}
            title="ALCATRAZ"
            subtitle={theme.lang === "kn" ? "ಜಗತ್ತಿನ ಅತ್ಯಂತ ಭಯಾನಕ ಜೈಲು" : "THE WORLD'S MOST FEARED PRISON"}
            accent={theme.danger}
            align="center"
            titleSize={148}
            fontFamily={displayFont(theme.lang)}
            startFrame={4}
          />
        </div>
      </AbsoluteFill>
    );
  }

  const barDrop = spring({
    frame: Math.max(0, frame - sDied),
    fps: 30,
    config: { damping: 14, stiffness: 220, mass: 0.9 },
  });

  return (
    <AbsoluteFill>
      <CinemaPlate
        parallaxClip="parallax/eiffel/alcatraz_cellblock_1930s.mp4"
        zoomFrom={1.0}
        zoomTo={1.12}
        brightness={0.72}
        saturate={0.68}
      />
      <OverlayLayer overlay="floating_dust_motes" opacity={0.26} loop={false} />
      {[0, 1, 2, 10, 11, 12].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${i * 8}%`,
            width: 14,
            backgroundColor: "rgba(10,12,16,0.65)",
            transform: `translateY(${interpolate(barDrop, [0, 1], [-1080, 0])}px)`,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <StampSlam
          text="DIED BEHIND BARS"
          color={theme.danger}
          startFrame={sDied}
          fontSize={82}
          rotate={-3}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 11: DEATH CERTIFICATE TWIST ("SALESPERSON") + OUTRO
// ---------------------------------------------------------------------------
const SceneFinalTwistAndOutro: React.FC<{ c: CueMap; theme: LangTheme }> = ({
  c,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sCert = c.s11_deathCert - c.s11_twist;
  const sSales = c.s11_salesperson - c.s11_twist;
  const sOutro = c.s11_outro - c.s11_twist;

  const showOutro = frame >= sOutro;
  const outroPop = spring({
    frame: Math.max(0, frame - sOutro),
    fps,
    config: SPRINGS.pop,
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 45%, #201A16 0%, #0A0A0D 85%)`,
      }}
    >
      <OverlayLayer overlay="incense_smoke_wisps" opacity={0.22} loop={false} />

      {showOutro ? (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            opacity: outroPop,
            transform: `scale(${interpolate(outroPop, [0, 1], [0.92, 1])})`,
          }}
        >
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ನೋಡಿದಕ್ಕೆ ಧನ್ಯವಾದಗಳು!" : "THANKS FOR WATCHING"}
            title="LIKE & SUBSCRIBE"
            subtitle={theme.lang === "kn" ? "ಸಿಗೋಣ ಮುಂದಿನ ವಿಡಿಯೋದಲ್ಲಿ ಮಚ್ಚಾ!" : "MORE CRAZY TRUE STORIES COMING SOON"}
            accent={theme.accent}
            align="center"
            titleSize={98}
            fontFamily={displayFont(theme.lang)}
            startFrame={sOutro}
          />
        </AbsoluteFill>
      ) : frame < sCert ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <ImpactLabel
            kicker={theme.lang === "kn" ? "ಕೊನೆಯ..." : "WAIT..."}
            title={theme.lang === "kn" ? "ಶಾಕಿಂಗ್ ಟ್ವಿಸ್ಟ್!" : "ONE FINAL TWIST"}
            accent={theme.danger}
            align="center"
            titleSize={theme.lang === "kn" ? 110 : 122}
            fontFamily={displayFont(theme.lang)}
            startFrame={4}
          />
        </AbsoluteFill>
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <DossierPaper width={1160} height={690} rotate={-1} enterFrame={sCert}>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 800,
                color: "#5C4B3B",
                letterSpacing: "0.2em",
                textAlign: "center",
              }}
            >
              {typewriter("OFFICIAL DEATH CERTIFICATE", frame, sCert + 6, 1.2)}
            </div>
            <div
              style={{
                fontFamily: FONTS.display,
                fontWeight: 900,
                fontSize: 66,
                color: "#1B1712",
                textAlign: "center",
                marginTop: 12,
                paddingBottom: 22,
                borderBottom: "4px solid #1B1712",
              }}
            >
              VICTOR LUSTIG
            </div>
            <div
              style={{
                marginTop: 40,
                fontFamily: FONTS.mono,
                fontSize: 30,
                fontWeight: 700,
                color: "#4A3F34",
                textAlign: "center",
                letterSpacing: "0.14em",
              }}
            >
              OCCUPATION LISTED AS:
            </div>
            <div style={{ position: "relative", textAlign: "center", marginTop: 22 }}>
              <StampSlam
                text="SALESPERSON"
                color={theme.danger}
                bgColor="rgba(236,228,210,0.9)"
                startFrame={sSales}
                fontSize={86}
                rotate={-3}
              />
              <HandDrawnMark
                variant="circle"
                width={1040}
                height={230}
                color={theme.accent}
                strokeWidth={7}
                startFrame={sSales + 16}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  marginLeft: -520,
                  marginTop: -115,
                }}
              />
            </div>
          </DossierPaper>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// MAIN COMPOSITION — 30 RAPID CUTS, ZERO SFX, ZERO BGM, PURE VOICEOVER
// ---------------------------------------------------------------------------
export const EiffelTowerVideo: React.FC<Props> = ({ lang }) => {
  const frame = useCurrentFrame();
  const c = CUES[lang];
  const theme = LANG_THEMES[lang];

  const hitFrames = [
    c.hook_sold,
    c.hook_twist,
    c.s02_20yr,
    c.s03_scrap,
    c.s04_enter,
    c.s06_bribe + 10,
    c.s07_fool,
    c.s09_police,
    c.s10_died,
    c.s11_salesperson,
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0D" }}>
      <Audio src={staticFile(c.audioFile)} volume={1} />

      <ImpactShake hitFrames={hitFrames} intensity={9}>
        <Sequence from={0} durationInFrames={c.s02_intro}>
          <SceneHook c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s02_intro} durationInFrames={c.s03_ready - c.s02_intro}>
          <SceneOrigin1889 c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s03_ready} durationInFrames={c.s04_enter - c.s03_ready}>
          <SceneRust c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s04_enter} durationInFrames={c.s05_fakeTeam - c.s04_enter}>
          <SceneVictorReveal c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s05_fakeTeam} durationInFrames={c.s06_andre - c.s05_fakeTeam}>
          <SceneFakePapers c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s06_andre} durationInFrames={c.s07_escape - c.s06_andre}>
          <SceneBribe c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s07_escape} durationInFrames={c.s08_silent - c.s07_escape}>
          <SceneTrucksShock c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s08_silent} durationInFrames={c.s09_round2 - c.s08_silent}>
          <SceneSilenceTrap c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s09_round2} durationInFrames={c.s10_alcatraz - c.s09_round2}>
          <SceneRoundTwoEscape c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s10_alcatraz} durationInFrames={c.s11_twist - c.s10_alcatraz}>
          <SceneAlcatraz c={c} theme={theme} />
        </Sequence>
        <Sequence from={c.s11_twist} durationInFrames={c.durationInFrames - c.s11_twist}>
          <SceneFinalTwistAndOutro c={c} theme={theme} />
        </Sequence>
      </ImpactShake>

      <StudioGrainAndVignette grainOpacity={0.04} vignetteOpacity={0.34} />
      <CinemaChrome
        badge={theme.badgeLabel}
        chapter={chapterForFrame(frame, c)}
        accent={theme.accent}
      />
    </AbsoluteFill>
  );
};
