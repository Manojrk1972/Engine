import React, { useMemo } from "react";
import { geoMercator, geoPath } from "d3";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { evolvePath } from "@remotion/paths";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import worldAtlas from "world-atlas/countries-110m.json";

export type MapPin = {
  label: string;
  /** [longitude, latitude] */
  coords: [number, number];
  color?: string;
};

export type AnimatedMapProps = {
  /** Center [lon, lat] (default India center [78.96, 20.59]). */
  center?: [number, number];
  /** Initial zoom scale. */
  scaleFrom?: number;
  /** Ending zoom scale. */
  scaleTo?: number;
  /** Highlight ISO numeric country code (India = "356"). */
  highlightId?: string;
  /** Optional pins plotted on the map. */
  pins?: MapPin[];
  /** Optional route connecting pin indices in order. */
  drawRoute?: boolean;
  backgroundColor?: string;
  landColor?: string;
  highlightColor?: string;
  borderColor?: string;
  routeColor?: string;
};

/**
 * Johnny Harris-style animated vector map powered by d3-geo + topojson-client + world-atlas.
 * Lightweight, zero VRAM overhead, renders crisp at any resolution.
 */
export const AnimatedMap: React.FC<AnimatedMapProps> = ({
  center = [78.96, 20.59],
  scaleFrom = 520,
  scaleTo = 1150,
  highlightId = "356",
  pins = [],
  drawRoute = true,
  backgroundColor = "#0D1729",
  landColor = "#1E2D45",
  highlightColor = "#FFD93D",
  borderColor = "#334A6E",
  routeColor = "#E5254D",
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const countries = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    return feature(topo, topo.objects.countries).features;
  }, []);

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const currentScale = interpolate(progress, [0, 1], [scaleFrom, scaleTo]);

  const projection = geoMercator()
    .center(center)
    .scale(currentScale)
    .translate([width / 2, height / 2]);

  const pathGenerator = geoPath().projection(projection);

  const projectedPins = pins
    .map((p) => {
      const xy = projection(p.coords);
      return xy ? { ...p, x: xy[0], y: xy[1] } : null;
    })
    .filter((p): p is MapPin & { x: number; y: number } => p !== null);

  let routeD = "";
  if (drawRoute && projectedPins.length >= 2) {
    routeD = projectedPins
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
  }
  const routeEvolved = routeD ? evolvePath(progress, routeD) : null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ backgroundColor, display: "block" }}
    >
      <g>
        {countries.map((c, idx) => {
          const isHighlighted = String(c.id) === String(highlightId);
          return (
            <path
              key={c.id ?? idx}
              d={pathGenerator(c) ?? ""}
              fill={isHighlighted ? highlightColor : landColor}
              fillOpacity={isHighlighted ? 0.32 : 1}
              stroke={isHighlighted ? highlightColor : borderColor}
              strokeWidth={isHighlighted ? 2.4 : 0.9}
            />
          );
        })}
      </g>

      {routeEvolved && (
        <path
          d={routeD}
          fill="none"
          stroke={routeColor}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={routeEvolved.strokeDasharray}
          strokeDashoffset={routeEvolved.strokeDashoffset}
        />
      )}

      {projectedPins.map((p, i) => (
        <g key={`${p.label}-${i}`}>
          <circle cx={p.x} cy={p.y} r={10} fill={p.color ?? routeColor} />
          <circle cx={p.x} cy={p.y} r={18} fill="none" stroke={p.color ?? routeColor} strokeWidth={2.5} opacity={0.65} />
          <text
            x={p.x + 18}
            y={p.y + 6}
            fill="#FFFFFF"
            fontSize={24}
            fontWeight={800}
            style={{ textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}
          >
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
