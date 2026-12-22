import React, { useMemo } from "react";
import Matter from "matter-js";
import { useCurrentFrame, useVideoConfig } from "remotion";

export type PhysicsDropItem = {
  id: string;
  label?: string;
  shape?: "circle" | "rect";
  /** Initial X center position in pixels. */
  x: number;
  /** Initial Y center position in pixels. */
  y: number;
  /** Width for rect, or diameter for circle. */
  width: number;
  /** Height for rect (ignored for circle). */
  height?: number;
  color?: string;
  textColor?: string;
  /** Restitution / bounce (0 - 1). */
  restitution?: number;
  /** Friction (0 - 1). */
  friction?: number;
  /** Optional initial angular velocity. */
  angularVelocity?: number;
  /** Delay before releasing body into simulation (in frames). */
  dropFrame?: number;
};

export type PhysicsDropProps = {
  items: PhysicsDropItem[];
  /** Floor Y coordinate in pixels (default 920). */
  floorY?: number;
  /** Gravity Y multiplier (default 1.35). */
  gravity?: number;
  /** Max frames to pre-simulate (defaults to composition durationInFrames, capped at 300). */
  maxSimFrames?: number;
  style?: React.CSSProperties;
};

type Snapshot = {
  id: string;
  x: number;
  y: number;
  angle: number;
  visible: boolean;
};

/**
 * Deterministic per-frame matter-js physics component so coins/blocks/badges
 * physically drop, bounce, and stack onto charts cleanly regardless of seek order.
 */
export const PhysicsDrop: React.FC<PhysicsDropProps> = ({
  items,
  floorY = 920,
  gravity = 1.35,
  maxSimFrames,
  style,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();

  const simLength = Math.min(maxSimFrames ?? durationInFrames, 360);

  const snapshots = useMemo<Snapshot[][]>(() => {
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: gravity, scale: 0.001 },
    });
    const world = engine.world;

    const floor = Matter.Bodies.rectangle(width / 2, floorY + 40, width * 2, 80, {
      isStatic: true,
      friction: 0.65,
      restitution: 0.25,
    });
    const leftWall = Matter.Bodies.rectangle(-40, height / 2, 80, height * 3, {
      isStatic: true,
    });
    const rightWall = Matter.Bodies.rectangle(width + 40, height / 2, 80, height * 3, {
      isStatic: true,
    });
    Matter.Composite.add(world, [floor, leftWall, rightWall]);

    const bodyMap = items.map((item) => {
      const h = item.shape === "circle" ? item.width : item.height ?? item.width;
      const body =
        item.shape === "circle"
          ? Matter.Bodies.circle(item.x, item.y, item.width / 2, {
              restitution: item.restitution ?? 0.48,
              friction: item.friction ?? 0.35,
              density: 0.002,
            })
          : Matter.Bodies.rectangle(item.x, item.y, item.width, h, {
              restitution: item.restitution ?? 0.3,
              friction: item.friction ?? 0.55,
              chamfer: { radius: 8 },
              density: 0.002,
            });

      if (item.angularVelocity) {
        Matter.Body.setAngularVelocity(body, item.angularVelocity);
      }

      const dropFrame = item.dropFrame ?? 0;
      const added = dropFrame === 0;
      if (added) {
        Matter.Composite.add(world, body);
      }
      return { item, body, dropFrame, added };
    });

    const frames: Snapshot[][] = [];
    const deltaMs = 1000 / Math.max(1, fps);

    for (let f = 0; f < simLength; f++) {
      for (const entry of bodyMap) {
        if (!entry.added && f >= entry.dropFrame) {
          Matter.Composite.add(world, entry.body);
          entry.added = true;
        }
      }
      Matter.Engine.update(engine, deltaMs);
      frames.push(
        bodyMap.map((entry) => ({
          id: entry.item.id,
          x: entry.body.position.x,
          y: entry.body.position.y,
          angle: entry.body.angle,
          visible: entry.added,
        }))
      );
    }

    return frames;
  }, [items, floorY, gravity, width, height, fps, simLength]);

  const idx = Math.min(Math.max(0, Math.floor(frame)), Math.max(0, snapshots.length - 1));
  const current = snapshots[idx] ?? [];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        ...style,
      }}
    >
      {items.map((item, i) => {
        const snap = current[i];
        if (!snap || !snap.visible) return null;
        const isCircle = item.shape === "circle";
        const h = isCircle ? item.width : item.height ?? item.width;
        return (
          <div
            key={item.id}
            style={{
              position: "absolute",
              left: snap.x - item.width / 2,
              top: snap.y - h / 2,
              width: item.width,
              height: h,
              borderRadius: isCircle ? "50%" : 10,
              backgroundColor: item.color ?? "#FFD93D",
              color: item.textColor ?? "#111111",
              border: "3px solid #111111",
              boxShadow: "0 4px 0 rgba(17,17,17,0.85)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: Math.max(16, Math.min(34, Math.round(item.width * 0.28))),
              transform: `rotate(${snap.angle}rad)`,
              willChange: "transform",
            }}
          >
            {item.label}
          </div>
        );
      })}
    </div>
  );
};
