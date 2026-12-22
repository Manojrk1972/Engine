import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export type CameraRigProps = {
  children: React.ReactNode;
  /** Starting camera Z distance. */
  cameraZStart?: number;
  /** Ending camera Z distance (smooth push-in). */
  cameraZEnd?: number;
  /** Gentle horizontal drift amplitude in world units. */
  driftX?: number;
  /** Gentle vertical drift amplitude in world units. */
  driftY?: number;
  /** Camera field of view in degrees. */
  fov?: number;
  /** Frame numbers where heavy stamp-slam micro-shake triggers. */
  shakeAt?: number[];
  /** Micro-shake amplitude in world units. */
  shakeAmplitude?: number;
  /** Duration of each micro-shake in frames. */
  shakeDurationFrames?: number;
  /** Optional explicit background color behind the 3D scene. */
  backgroundColor?: string;
  /** Optional CSS style applied to the outer container. */
  style?: React.CSSProperties;
};

type CameraControllerProps = {
  cameraZStart: number;
  cameraZEnd: number;
  driftX: number;
  driftY: number;
  shakeAt: number[];
  shakeAmplitude: number;
  shakeDurationFrames: number;
};

const CameraController: React.FC<CameraControllerProps> = ({
  cameraZStart,
  cameraZEnd,
  driftX,
  driftY,
  shakeAt,
  shakeAmplitude,
  shakeDurationFrames,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { camera } = useThree();

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const baseZ = interpolate(progress, [0, 1], [cameraZStart, cameraZEnd]);
  const baseX = Math.sin(progress * Math.PI * 2) * driftX;
  const baseY = Math.cos(progress * Math.PI * 2) * driftY * 0.6;

  let sx = 0;
  let sy = 0;
  for (const cue of shakeAt) {
    const dt = frame - cue;
    if (dt >= 0 && dt < shakeDurationFrames) {
      const decay = 1 - dt / shakeDurationFrames;
      sx += (dt % 2 === 0 ? 1 : -1) * shakeAmplitude * decay;
      sy += (dt % 3 === 0 ? -1 : 1) * shakeAmplitude * 0.6 * decay;
    }
  }

  camera.position.set(baseX + sx, baseY + sy, baseZ);
  camera.lookAt(0, 0, -2);
  camera.updateProjectionMatrix();

  return null;
};

export type ZPlaneProps = {
  /** World Z coordinate (e.g. 0, -2, -5). */
  z?: number;
  x?: number;
  y?: number;
  children: React.ReactNode;
  /** Render DOM/HTML card content on the 3D plane. */
  asHtml?: boolean;
  /** Scale factor when using asHtml. */
  distanceFactor?: number;
};

/**
 * Helper to place 3D meshes or HTML cards on discrete Z-axis depth planes (z = 0, -2, -5).
 */
export const ZPlane: React.FC<ZPlaneProps> = ({
  z = 0,
  x = 0,
  y = 0,
  children,
  asHtml = false,
  distanceFactor = 8,
}) => {
  return (
    <group position={[x, y, z]}>
      {asHtml ? (
        <Html center transform distanceFactor={distanceFactor} style={{ pointerEvents: "none" }}>
          {children}
        </Html>
      ) : (
        children
      )}
    </group>
  );
};

/**
 * Studio 3D CameraRig using @remotion/three <ThreeCanvas>:
 * - Places cards/photos/meshes on Z-axis planes (z = 0, -2, -5)
 * - Smooth perspective camera drift
 * - Micro-shake trigger on heavy stamp slam frames
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  cameraZStart = 8.5,
  cameraZEnd = 7.4,
  driftX = 0.25,
  driftY = 0.12,
  fov = 38,
  shakeAt = [],
  shakeAmplitude = 0.18,
  shakeDurationFrames = 8,
  backgroundColor = "transparent",
  style,
}) => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor, ...style }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov, position: [0, 0, cameraZStart], near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: backgroundColor === "transparent" }}
      >
        <ambientLight intensity={1.0} />
        <directionalLight position={[4, 6, 8]} intensity={1.2} />
        <CameraController
          cameraZStart={cameraZStart}
          cameraZEnd={cameraZEnd}
          driftX={driftX}
          driftY={driftY}
          shakeAt={shakeAt}
          shakeAmplitude={shakeAmplitude}
          shakeDurationFrames={shakeDurationFrames}
        />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
