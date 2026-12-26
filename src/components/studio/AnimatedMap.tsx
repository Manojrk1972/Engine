import React, { useMemo } from "react";
import { geoMercator, geoPath } from "d3";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { getLength } from "@remotion/paths";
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

// Decode static world atlas TopoJSON once at module scope (shared across all map mounts).
const WORLD_COUNTRIES = feature(
  worldAtlas as unknown as Topology<{ countries: GeometryCollection }>,
  (worldAtlas as unknown as Topology<{ countries: GeometryCollection }>).objects.countries
).features;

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
  const centerLon = center[0];
  const centerLat = center[1];

  const progress = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const currentScale = interpolate(progress, [0, 1], [scaleFrom, scaleTo]);

  const baseScale = Math.max(1, scaleFrom);
  const zoomRatio = currentScale / baseScale;

  const { basePaths, basePins, baseRouteD, routeLength } = useMemo(() => {
    const proj = geoMercator()
      .center([centerLon, centerLat])
      .scale(baseScale)
      .translate([width / 2, height / 2]);
    const pathGen = geoPath().projection(proj);
    const paths = WORLD_COUNTRIES.map((c, idx) => ({
      key: c.id ?? idx,
      d: pathGen(c) ?? "",
      isHighlighted: String(c.id) === String(highlightId),
    }));
    const projected = pins
      .map((p) => {
        const xy = proj(p.coords);
        if (!xy) return null;
        return { ...p, bx: xy[0], by: xy[1] };
      })
      .filter((p): p is MapPin & { bx: number; by: number } => p !== null);
    const route =
      drawRoute && projected.length >= 2
        ? projected
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.bx.toFixed(1)} ${p.by.toFixed(1)}`)
            .join(" ")
        : "";
    const length = route ? getLength(route) : 0;
    return { basePaths: paths, basePins: projected, baseRouteD: route, routeLength: length };
  }, [centerLon, centerLat, baseScale, width, height, highlightId, pins, drawRoute]);

  const projectedPins = basePins.map((p) => ({
    ...p,
    x: width / 2 + (p.bx - width / 2) * zoomRatio,
    y: height / 2 + (p.by - height / 2) * zoomRatio,
  }));

  const routeDashOffset = routeLength > 0 ? routeLength * (1 - progress) : 0;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ backgroundColor, display: "block" }}
    >
      <g
        style={{
          transformOrigin: `${width / 2}px ${height / 2}px`,
          transform: `scale(${zoomRatio})`,
        }}
      >
        {basePaths.map((bp) => (
          <path
            key={bp.key}
            d={bp.d}
            fill={bp.isHighlighted ? highlightColor : landColor}
            fillOpacity={bp.isHighlighted ? 0.32 : 1}
            stroke={bp.isHighlighted ? highlightColor : borderColor}
            strokeWidth={(bp.isHighlighted ? 2.4 : 0.9) / zoomRatio}
          />
        ))}
        {baseRouteD && routeLength > 0 && (
          <path
            d={baseRouteD}
            fill="none"
            stroke={routeColor}
            strokeWidth={5 / zoomRatio}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={routeLength}
            strokeDashoffset={routeDashOffset}
          />
        )}
      </g>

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
