import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type PhoneMessage = {
  id: string;
  sender: "them" | "me";
  text: string;
  time?: string;
  appearFrame: number;
};

export type PhoneMockupProps = {
  title: string;
  subtitle?: string;
  messages: PhoneMessage[];
  width?: number;
  height?: number;
  accentColor?: string;
  style?: React.CSSProperties;
};

/**
 * Reusable smartphone UI/chat mockup for Indian finance, scam, app, and tech explainers.
 * Each message pops in smoothly at its exact `appearFrame`.
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  title,
  subtitle = "online",
  messages,
  width = 400,
  height = 760,
  accentColor = "#1E9E5A",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 42,
        backgroundColor: "#0F172A",
        border: "10px solid #1E293B",
        boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "20px 22px 16px",
          backgroundColor: "#1E293B",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            backgroundColor: accentColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#FFFFFF",
            fontWeight: 800,
            fontSize: 20,
          }}
        >
          {title.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div style={{ color: "#FFFFFF", fontWeight: 700, fontSize: 20, lineHeight: 1.15 }}>
            {title}
          </div>
          <div style={{ color: "#94A3B8", fontWeight: 500, fontSize: 14 }}>{subtitle}</div>
        </div>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          padding: 18,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          overflow: "hidden",
        }}
      >
        {messages.map((msg) => {
          if (frame < msg.appearFrame) return null;
          const p = spring({
            frame: frame - msg.appearFrame,
            fps,
            config: { damping: 14, stiffness: 200, mass: 0.75 },
          });
          const y = interpolate(p, [0, 1], [24, 0]);
          const opacity = interpolate(p, [0, 1], [0, 1]);
          const isMe = msg.sender === "me";

          return (
            <div
              key={msg.id}
              style={{
                alignSelf: isMe ? "flex-end" : "flex-start",
                maxWidth: "84%",
                backgroundColor: isMe ? accentColor : "#1E293B",
                color: "#FFFFFF",
                padding: "12px 16px",
                borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                fontSize: 19,
                lineHeight: 1.32,
                fontWeight: 600,
                transform: `translateY(${y}px) scale(${interpolate(p, [0, 1], [0.92, 1])})`,
                opacity,
                boxShadow: "0 4px 12px rgba(0,0,0,0.28)",
              }}
            >
              <div>{msg.text}</div>
              {msg.time && (
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.7)",
                    textAlign: "right",
                    marginTop: 4,
                  }}
                >
                  {msg.time}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
