import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CameraRig,
  CHANNEL_PALETTE,
  DashedArrow,
  FONTS,
  getPillarTheme,
  HighlightUnderline,
  InkStamp,
  LAYOUT,
  MaskHeadline,
  PhotoFrame,
  SceneShell,
  SourceBadge,
  SPRINGS,
} from "../../engine";
import { formatINR } from "./calc";
import { ASSETS, CONTENT_EN, LangId, VIDEO_DATA } from "./data";

const F = VIDEO_DATA.figures;

function useLangConfig(lang: LangId) {
  const isTe = lang === "te";
  const baseTheme = isTe ? getPillarTheme("origins") : getPillarTheme("economics");
  const darkTheme = getPillarTheme("traps");
  return {
    isTe,
    cityBadge: isTe ? "HYDERABAD" : "BENGALURU",
    baseTheme,
    darkTheme,
    primaryAccent: isTe ? CHANNEL_PALETTE.navy : CHANNEL_PALETTE.yellow,
    primaryAccentText: isTe ? CHANNEL_PALETTE.white : CHANNEL_PALETTE.ink,
    secondaryAccent: isTe ? CHANNEL_PALETTE.red : CHANNEL_PALETTE.navy,
  };
}

const CardBox: React.FC<{
  children: React.ReactNode;
  bg?: string;
  borderColor?: string;
  shadowColor?: string;
  style?: React.CSSProperties;
}> = ({
  children,
  bg = CHANNEL_PALETTE.white,
  borderColor = CHANNEL_PALETTE.ink,
  shadowColor = CHANNEL_PALETTE.ink,
  style,
}) => (
  <div
    style={{
      backgroundColor: bg,
      border: `${LAYOUT.cardBorder}px solid ${borderColor}`,
      boxShadow: `${LAYOUT.cardShadow}px ${LAYOUT.cardShadow}px 0px ${shadowColor}`,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * SCENE 1 — HOOK / CART CHECK
 * KN: Photo left / Headline & Cart UI right (cream paper)
 * TE: Mirrored — Headline & Cart UI left / Photo right (dark investigation hook)
 */
export const Scene1CartHook: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const theme = cfg.isTe ? cfg.darkTheme : cfg.baseTheme;
  const enter = spring({ frame, fps, config: SPRINGS.pop });
  const couponPulse = spring({
    frame: frame - subBeatLocal,
    fps,
    config: SPRINGS.snap,
  });

  const photoBlock = (
    <div
      style={{
        transform: `translateY(${interpolate(enter, [0, 1], [50, 0])}px)`,
      }}
    >
      <PhotoFrame
        src={ASSETS.cartPhoto}
        alt="Everyday grocery items next to smartphone cart app"
        width={680}
        height={510}
        tiltDeg={cfg.isTe ? 2.0 : -2.0}
        tape
        tapeColor={theme.tape}
        labelTag={`${CONTENT_EN.scenes.s1.tag} · ${cfg.cityBadge}`}
        treatment="color"
      />
    </div>
  );

  const infoBlock = (
    <div style={{ width: 820, display: "flex", flexDirection: "column", gap: 36 }}>
      <MaskHeadline
        cue={4}
        fontSize={106}
        color={theme.ink}
      >
        {CONTENT_EN.scenes.s1.headline}
      </MaskHeadline>

      <div
        style={{
          fontFamily: FONTS.display,
          fontSize: 40,
          fontWeight: 600,
          color: theme.inkSoft,
          lineHeight: 1.25,
          opacity: interpolate(frame, [10, 26], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {CONTENT_EN.scenes.s1.subhead}
      </div>

      {/* Coupon check pill animates in on subBeat */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 24,
          alignSelf: "flex-start",
          transform: `scale(${interpolate(couponPulse, [0, 1], [0.88, 1])})`,
          opacity: frame < Math.max(0, subBeatLocal - 6) ? 0.15 : 1,
        }}
      >
        <CardBox
          bg={CHANNEL_PALETTE.yellow}
          borderColor={CHANNEL_PALETTE.ink}
          shadowColor={theme.dark ? CHANNEL_PALETTE.red : CHANNEL_PALETTE.ink}
          style={{
            padding: "24px 40px",
            display: "flex",
            alignItems: "center",
            gap: 22,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 36,
              fontWeight: 800,
              color: CHANNEL_PALETTE.ink,
              letterSpacing: "0.08em",
            }}
          >
            COUPONS?
          </span>
          <span
            style={{
              display: "inline-block",
              width: 18,
              height: 18,
              backgroundColor: CHANNEL_PALETTE.red,
              border: `2px solid ${CHANNEL_PALETTE.ink}`,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 38,
              fontWeight: 800,
              color: CHANNEL_PALETTE.ink,
            }}
          >
            TAP TO CHECK
          </span>
        </CardBox>
      </div>
    </div>
  );

  return (
    <CameraRig durationInFrames={durationInFrames} zoomFrom={1.0} zoomTo={1.05}>
      <SceneShell
        theme={theme}
        chapterTag={CONTENT_EN.chapters.s1}
        ghostText="CART"
        leftNavyWedge={!cfg.isTe}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "130px 96px 128px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 64,
          }}
        >
          {cfg.isTe ? (
            <>
              {infoBlock}
              {photoBlock}
            </>
          ) : (
            <>
              {photoBlock}
              {infoBlock}
            </>
          )}
        </div>
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 2 — THE COUPON CATCH (₹20 OFF vs ₹100 CONDITION)
 * KN: ₹20 ticket left -> dashed arrow -> ₹100 gate right
 * TE: Mirrored — ₹100 gate left <- dashed arrow <- ₹20 ticket right
 */
export const Scene2CouponCatch: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const ticketEnter = spring({ frame: frame - 4, fps, config: SPRINGS.pop });
  const gateEnter = spring({
    frame: frame - subBeatLocal,
    fps,
    config: SPRINGS.snap,
  });

  const couponTicket = (
    <div
      style={{
        transform: `rotate(${cfg.isTe ? 1.8 : -1.8}deg) scale(${interpolate(
          ticketEnter,
          [0, 1],
          [0.85, 1]
        )})`,
      }}
    >
      <CardBox
        bg={CHANNEL_PALETTE.yellow}
        style={{
          width: 640,
          padding: "48px 54px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          position: "relative",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 32,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: CHANNEL_PALETTE.ink,
          }}
        >
          {CONTENT_EN.scenes.s2.badge}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 24,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 188,
              fontWeight: 800,
              lineHeight: 0.9,
              color: CHANNEL_PALETTE.ink,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatINR(F.couponDiscount)}
          </span>
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 78,
              fontWeight: 800,
              color: CHANNEL_PALETTE.red,
            }}
          >
            {CONTENT_EN.scenes.s2.discountLabel}
          </span>
        </div>
      </CardBox>
    </div>
  );

  const conditionGate = (
    <div
      style={{
        opacity: frame < Math.max(0, subBeatLocal - 8) ? 0 : 1,
        transform: `translateY(${interpolate(gateEnter, [0, 1], [60, 0])}px)`,
        position: "relative",
      }}
    >
      <CardBox
        bg={cfg.isTe ? CHANNEL_PALETTE.navy : CHANNEL_PALETTE.white}
        style={{
          width: 660,
          padding: "48px 54px",
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 32,
            fontWeight: 800,
            letterSpacing: "0.14em",
            color: cfg.isTe ? CHANNEL_PALETTE.yellow : CHANNEL_PALETTE.red,
          }}
        >
          {CONTENT_EN.scenes.s2.conditionLabel}
        </div>
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 148,
            fontWeight: 800,
            lineHeight: 0.95,
            color: cfg.isTe ? CHANNEL_PALETTE.white : CHANNEL_PALETTE.ink,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          +{formatINR(F.extraSpendRequired)}
        </div>
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 40,
            fontWeight: 700,
            color: cfg.isTe ? CHANNEL_PALETTE.paper : CHANNEL_PALETTE.inkSoft,
          }}
        >
          {CONTENT_EN.scenes.s2.conditionText}
        </div>
      </CardBox>

      <InkStamp
        label={CONTENT_EN.scenes.s2.stamp}
        cue={subBeatLocal + 16}
        color={CHANNEL_PALETTE.red}
        fontSize={62}
        rotateDeg={cfg.isTe ? -8 : 8}
        style={{ position: "absolute", top: -44, right: -22 }}
      />
    </div>
  );

  return (
    <CameraRig
      durationInFrames={durationInFrames}
      zoomFrom={1.0}
      zoomTo={1.055}
      shakeAt={[subBeatLocal + 16]}
      shakeMaxPx={7}
    >
      <SceneShell
        theme={cfg.baseTheme}
        chapterTag={CONTENT_EN.chapters.s2}
        ghostText="CONDITION"
        rightRedTear={!cfg.isTe}
      >
        <DashedArrow
          d={
            cfg.isTe
              ? "M 1140 540 C 1020 420, 890 420, 770 540"
              : "M 770 540 C 890 420, 1020 420, 1140 540"
          }
          cue={Math.max(0, subBeatLocal - 10)}
          duration={22}
          length={480}
          color={CHANNEL_PALETTE.red}
          strokeWidth={6}
        />

        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "130px 96px 128px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {cfg.isTe ? (
            <>
              {conditionGate}
              {couponTicket}
            </>
          ) : (
            <>
              {couponTicket}
              {conditionGate}
            </>
          )}
        </div>
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 3 — IMPULSE ADD (Progress bar filling +₹100 -> unlocking ₹20)
 */
export const Scene3ImpulseAdd: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const progress = interpolate(frame, [18, subBeatLocal], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const countExtra = Math.round(progress * F.extraSpendRequired);
  const unlockPop = spring({
    frame: frame - subBeatLocal,
    fps,
    config: SPRINGS.pop,
  });

  return (
    <CameraRig durationInFrames={durationInFrames} zoomFrom={1.0} zoomTo={1.05}>
      <SceneShell
        theme={cfg.baseTheme}
        chapterTag={CONTENT_EN.chapters.s3}
        ghostText="UNLOCK"
        leftNavyWedge
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "140px 96px 132px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <MaskHeadline cue={2} fontSize={100} color={cfg.baseTheme.ink}>
              {CONTENT_EN.scenes.s3.headline}
            </MaskHeadline>
          </div>

          <CardBox
            bg={CHANNEL_PALETTE.white}
            style={{
              padding: "48px 56px",
              display: "flex",
              flexDirection: "column",
              gap: 34,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 34,
                  fontWeight: 800,
                  color: CHANNEL_PALETTE.red,
                  letterSpacing: "0.1em",
                }}
              >
                {CONTENT_EN.scenes.s3.addedLabel}
              </span>
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 96,
                  fontWeight: 800,
                  color: CHANNEL_PALETTE.ink,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                +{formatINR(countExtra)}
              </span>
            </div>

            {/* Crisp bar fill */}
            <div
              style={{
                width: "100%",
                height: 68,
                backgroundColor: CHANNEL_PALETTE.paper2,
                border: `3px solid ${CHANNEL_PALETTE.ink}`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progress * 100}%`,
                  height: "100%",
                  backgroundColor: cfg.isTe
                    ? CHANNEL_PALETTE.red
                    : CHANNEL_PALETTE.navy,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  padding: "16px 32px",
                  backgroundColor: CHANNEL_PALETTE.yellow,
                  border: `3px solid ${CHANNEL_PALETTE.ink}`,
                  boxShadow: `6px 6px 0px ${CHANNEL_PALETTE.ink}`,
                  fontFamily: FONTS.display,
                  fontSize: 42,
                  fontWeight: 800,
                  color: CHANNEL_PALETTE.ink,
                  transform: `scale(${interpolate(unlockPop, [0, 1], [0.85, 1])})`,
                  opacity: frame < subBeatLocal - 6 ? 0.3 : 1,
                }}
              >
                {CONTENT_EN.scenes.s3.savedLabel}: {formatINR(F.couponDiscount)}
              </div>

              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 36,
                  fontWeight: 800,
                  color: CHANNEL_PALETTE.red,
                  letterSpacing: "0.1em",
                  opacity: frame < subBeatLocal + 8 ? 0 : 1,
                }}
              >
                {CONTENT_EN.scenes.s3.status}
              </div>
            </div>
          </CardBox>
        </div>
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 4 — CHECKOUT TIP PROMPT (Receipt + ₹5–₹50 tip pills)
 * KN: Receipt left / Tip pills right
 * TE: Mirrored — Tip pills left / Receipt right
 */
export const Scene4CheckoutTip: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const tips = [5, 10, 20, 50];

  const receiptBlock = (
    <CardBox
      bg={CHANNEL_PALETTE.white}
      style={{
        width: 720,
        padding: "46px 52px",
        display: "flex",
        flexDirection: "column",
        gap: 28,
        transform: `rotate(${cfg.isTe ? 1.5 : -1.5}deg)`,
      }}
    >
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 32,
          fontWeight: 800,
          color: CHANNEL_PALETTE.navy,
          letterSpacing: "0.12em",
        }}
      >
        {CONTENT_EN.scenes.s4.headline.toUpperCase()}
      </div>
      <div
        style={{
          borderTop: `3px dashed ${CHANNEL_PALETTE.ink}`,
          paddingTop: 22,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONTS.display,
          fontSize: 42,
          fontWeight: 700,
          color: CHANNEL_PALETTE.ink,
        }}
      >
        <span>Extra Item</span>
        <span>+{formatINR(F.extraSpendRequired)}</span>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONTS.display,
          fontSize: 42,
          fontWeight: 700,
          color: CHANNEL_PALETTE.green,
        }}
      >
        <span>Coupon Off</span>
        <span>-{formatINR(F.couponDiscount)}</span>
      </div>
    </CardBox>
  );

  const tipBlock = (
    <div style={{ width: 840, display: "flex", flexDirection: "column", gap: 36 }}>
      <MaskHeadline cue={8} fontSize={86} color={cfg.baseTheme.ink}>
        {CONTENT_EN.scenes.s4.subhead}
      </MaskHeadline>

      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 36,
          fontWeight: 800,
          color: CHANNEL_PALETTE.red,
          letterSpacing: "0.1em",
        }}
      >
        {CONTENT_EN.scenes.s4.rangeLabel}: {formatINR(F.tipMin)} –{" "}
        {formatINR(F.tipMax)}
      </div>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {tips.map((amount, idx) => {
          const pillPop = spring({
            frame: frame - (subBeatLocal + idx * 5),
            fps,
            config: SPRINGS.pop,
          });
          const isTen = amount === F.tipSelected;
          return (
            <div
              key={amount}
              style={{
                padding: "26px 42px",
                backgroundColor: isTen
                  ? CHANNEL_PALETTE.yellow
                  : CHANNEL_PALETTE.white,
                border: `3px solid ${CHANNEL_PALETTE.ink}`,
                boxShadow: `8px 8px 0px ${CHANNEL_PALETTE.ink}`,
                fontFamily: FONTS.display,
                fontSize: 56,
                fontWeight: 800,
                color: CHANNEL_PALETTE.ink,
                fontVariantNumeric: "tabular-nums",
                transform: `scale(${interpolate(pillPop, [0, 1], [0.75, 1])})`,
                opacity: frame < subBeatLocal + idx * 5 - 3 ? 0 : 1,
              }}
            >
              {formatINR(amount)}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <CameraRig durationInFrames={durationInFrames} zoomFrom={1.0} zoomTo={1.05}>
      <SceneShell
        theme={cfg.baseTheme}
        chapterTag={CONTENT_EN.chapters.s4}
        ghostText="TIP"
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "130px 96px 128px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 60,
          }}
        >
          {cfg.isTe ? (
            <>
              {tipBlock}
              {receiptBlock}
            </>
          ) : (
            <>
              {receiptBlock}
              {tipBlock}
            </>
          )}
        </div>
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 5 — EMPATHY TAP (Delivery rider photo + ₹10 checkbox tick)
 */
export const Scene5EmpathyTap: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const photoEnter = spring({ frame, fps, config: SPRINGS.pop });
  const tickEnter = spring({
    frame: frame - subBeatLocal,
    fps,
    config: SPRINGS.snap,
  });

  return (
    <CameraRig
      durationInFrames={durationInFrames}
      zoomFrom={1.0}
      zoomTo={1.055}
      shakeAt={[subBeatLocal + 6]}
      shakeMaxPx={6}
    >
      <SceneShell
        theme={cfg.baseTheme}
        chapterTag={CONTENT_EN.chapters.s5}
        ghostText="EMPATHY"
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "126px 96px 128px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 64,
          }}
        >
          <div
            style={{
              transform: `translateY(${interpolate(photoEnter, [0, 1], [40, 0])}px)`,
            }}
          >
            <PhotoFrame
              src={ASSETS.riderPhoto}
              alt="Delivery partner riding scooter in light drizzle"
              width={780}
              height={585}
              tiltDeg={cfg.isTe ? -1.8 : 1.8}
              tape
              tapeColor={cfg.baseTheme.tape}
              labelTag={CONTENT_EN.scenes.s5.tag}
              treatment="broll"
            />
          </div>

          <div
            style={{
              width: 740,
              display: "flex",
              flexDirection: "column",
              gap: 44,
              position: "relative",
            }}
          >
            <MaskHeadline cue={6} fontSize={98} color={cfg.baseTheme.ink}>
              {CONTENT_EN.scenes.s5.headline}
            </MaskHeadline>

            <div
              style={{
                opacity: frame < subBeatLocal - 6 ? 0.2 : 1,
                transform: `scale(${interpolate(tickEnter, [0, 1], [0.85, 1])})`,
              }}
            >
              <CardBox
                bg={CHANNEL_PALETTE.yellow}
                style={{
                  padding: "36px 46px",
                  display: "flex",
                  alignItems: "center",
                  gap: 32,
                }}
              >
                <div
                  style={{
                    width: 88,
                    height: 88,
                    backgroundColor: CHANNEL_PALETTE.ink,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: CHANNEL_PALETTE.yellow,
                    fontFamily: FONTS.display,
                    fontSize: 64,
                    fontWeight: 800,
                  }}
                >
                  ✓
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 32,
                      fontWeight: 800,
                      color: CHANNEL_PALETTE.ink,
                      letterSpacing: "0.1em",
                    }}
                  >
                    {CONTENT_EN.scenes.s5.action}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 88,
                      fontWeight: 800,
                      lineHeight: 0.95,
                      color: CHANNEL_PALETTE.ink,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    +{formatINR(F.tipSelected)}
                  </div>
                </div>
              </CardBox>
            </div>
          </div>
        </div>
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 6 — REALITY CHECK MATH
 * KN: Vertical comparison bars (left) + Net Extra Paid hero box (right)
 * TE: Alternate horizontal ledger waterfall rows + Net Extra Paid stamp
 */
export const Scene6RealMath: React.FC<{
  lang: LangId;
  durationInFrames: number;
  subBeatLocal: number;
}> = ({ lang, durationInFrames, subBeatLocal }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = useLangConfig(lang);
  const barExtra = interpolate(frame, [16, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barTip = interpolate(frame, [subBeatLocal - 24, subBeatLocal], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const netPop = spring({
    frame: frame - subBeatLocal,
    fps,
    config: SPRINGS.snap,
  });

  const netHeroCard = (
    <div
      style={{
        position: "relative",
        transform: `scale(${interpolate(netPop, [0, 1], [0.85, 1])})`,
      }}
    >
      <CardBox
        bg={CHANNEL_PALETTE.navy}
        borderColor={CHANNEL_PALETTE.ink}
        style={{
          width: 680,
          padding: "48px 52px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 32,
            fontWeight: 800,
            color: CHANNEL_PALETTE.yellow,
            letterSpacing: "0.12em",
          }}
        >
          {CONTENT_EN.scenes.s6.netLabel}
        </div>
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: 184,
            fontWeight: 800,
            lineHeight: 0.92,
            color: CHANNEL_PALETTE.white,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatINR(F.netExtraOutflow)}
        </div>
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 32,
            fontWeight: 700,
            color: CHANNEL_PALETTE.paper,
          }}
        >
          ₹100 + ₹10 − ₹20 = ₹90
        </div>
      </CardBox>
      <InkStamp
        label={CONTENT_EN.scenes.s6.stamp}
        cue={subBeatLocal + 14}
        color={CHANNEL_PALETTE.red}
        fontSize={64}
        rotateDeg={-10}
        style={{ position: "absolute", top: -40, right: -24 }}
      />
    </div>
  );

  const mathVisual = cfg.isTe ? (
    /* TE: Horizontal Ledger Waterfall Rows */
    <div style={{ width: 880, display: "flex", flexDirection: "column", gap: 28 }}>
      <CardBox bg={CHANNEL_PALETTE.white} style={{ padding: "28px 36px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: FONTS.display, fontSize: 44, fontWeight: 800, color: CHANNEL_PALETTE.ink }}>{CONTENT_EN.scenes.s6.extraLabel}</span>
        <span style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: CHANNEL_PALETTE.red, fontVariantNumeric: "tabular-nums" }}>+{formatINR(Math.round(barExtra * F.extraSpendRequired))}</span>
      </CardBox>
      <CardBox bg={CHANNEL_PALETTE.white} style={{ padding: "28px 36px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: FONTS.display, fontSize: 44, fontWeight: 800, color: CHANNEL_PALETTE.ink }}>{CONTENT_EN.scenes.s6.tipLabel}</span>
        <span style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: CHANNEL_PALETTE.red, fontVariantNumeric: "tabular-nums" }}>+{formatINR(Math.round(barTip * F.tipSelected))}</span>
      </CardBox>
      <CardBox bg={CHANNEL_PALETTE.yellow} style={{ padding: "28px 36px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: FONTS.display, fontSize: 44, fontWeight: 800, color: CHANNEL_PALETTE.ink }}>{CONTENT_EN.scenes.s6.savedLabel}</span>
        <span style={{ fontFamily: FONTS.display, fontSize: 64, fontWeight: 800, color: CHANNEL_PALETTE.ink, fontVariantNumeric: "tabular-nums" }}>-{formatINR(F.couponDiscount)}</span>
      </CardBox>
    </div>
  ) : (
    /* KN: Vertical Bar Comparison Chart */
    <div
      style={{
        width: 840,
        height: 460,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-around",
        borderBottom: `5px solid ${CHANNEL_PALETTE.ink}`,
        paddingBottom: 16,
      }}
    >
      {[
        { label: "EXTRA", value: F.extraSpendRequired, h: 360 * barExtra, color: CHANNEL_PALETTE.red },
        { label: "TIP", value: F.tipSelected, h: Math.max(48, 70 * barTip), color: CHANNEL_PALETTE.navy },
        { label: "SAVED", value: F.couponDiscount, h: 100 * barExtra, color: CHANNEL_PALETTE.green },
      ].map((b) => (
        <div key={b.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: FONTS.display, fontSize: 48, fontWeight: 800, color: CHANNEL_PALETTE.ink, fontVariantNumeric: "tabular-nums" }}>
            {formatINR(b.value)}
          </div>
          <div
            style={{
              width: 170,
              height: b.h,
              backgroundColor: b.color,
              border: `3px solid ${CHANNEL_PALETTE.ink}`,
              boxShadow: `8px 8px 0px ${CHANNEL_PALETTE.ink}`,
            }}
          />
          <div style={{ fontFamily: FONTS.mono, fontSize: 32, fontWeight: 800, color: CHANNEL_PALETTE.ink }}>
            {b.label}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <CameraRig
      durationInFrames={durationInFrames}
      zoomFrom={1.0}
      zoomTo={1.055}
      shakeAt={[subBeatLocal + 14]}
      shakeMaxPx={8}
    >
      <SceneShell
        theme={cfg.baseTheme}
        chapterTag={CONTENT_EN.chapters.s6}
        ghostText="MATH"
        rightRedTear={!cfg.isTe}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "112px 96px 168px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <MaskHeadline cue={2} fontSize={94} color={cfg.baseTheme.ink}>
            {CONTENT_EN.scenes.s6.headline}
          </MaskHeadline>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 64,
            }}
          >
            {mathVisual}
            {netHeroCard}
          </div>
        </div>

        <SourceBadge
          text="Illustrative scenario · Mental accounting"
          fromFrame={20}
          toFrame={durationInFrames - 15}
        />
      </SceneShell>
    </CameraRig>
  );
};

/**
 * SCENE 7 — PUNCHLINE / CLIFFHANGER END CARD
 */
export const Scene7Punchline: React.FC<{
  lang: LangId;
  durationInFrames: number;
}> = ({ lang, durationInFrames }) => {
  const frame = useCurrentFrame();
  const cfg = useLangConfig(lang);

  return (
    <CameraRig
      durationInFrames={durationInFrames}
      zoomFrom={1.0}
      zoomTo={1.06}
      shakeAt={[10]}
      shakeMaxPx={7}
    >
      <SceneShell
        theme={cfg.darkTheme}
        chapterTag={CONTENT_EN.chapters.s7}
        ghostText="₹90"
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "120px 96px 128px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 44,
          }}
        >
          <div style={{ position: "relative", paddingBottom: 18 }}>
            <MaskHeadline
              cue={0}
              fontSize={128}
              color={CHANNEL_PALETTE.white}
              align="center"
              style={{ paddingBottom: 18 }}
            >
              {CONTENT_EN.scenes.s7.headline}
            </MaskHeadline>
            <HighlightUnderline
              cue={8}
              duration={14}
              color={CHANNEL_PALETTE.yellow}
              height={14}
              bottom={-4}
            />
          </div>

          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 54,
              fontWeight: 700,
              color: CHANNEL_PALETTE.yellow,
              opacity: interpolate(frame, [6, 18], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {CONTENT_EN.scenes.s7.subhead}
          </div>

          <div
            style={{
              padding: "18px 42px",
              border: `3px solid ${CHANNEL_PALETTE.yellow}`,
              fontFamily: FONTS.mono,
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: "0.14em",
              color: CHANNEL_PALETTE.white,
            }}
          >
            {CONTENT_EN.scenes.s7.cta}
          </div>
        </div>
      </SceneShell>
    </CameraRig>
  );
};
