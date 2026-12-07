import {
  describeArc,
  describeRegularPolygon,
  describeSectorWedge,
  polarToCartesian,
} from "../core/radialGeometry";
import type { OrbitTheme, RingSlotCount } from "../core/types";

interface OrbitArcFeedbackProps {
  size: number;
  orbitRadius: number;
  arcRadius: number;
  safeCenterRadius: number;
  angles: number[];
  slotCount: RingSlotCount;
  activeAngleDeg: number | null;
  confirmed: boolean;
  hasError: boolean;
  pulseKey: number;
  silent: boolean;
  theme?: OrbitTheme;
}

/**
 * OrbitArcFeedback — Directional orbital geometry, sector wedge, highlight arc,
 * subtle Alchemy geometric octagon, and brief Orbit Pulse confirmation ring.
 * Strictly decorative (`pointer-events: none`, `aria-hidden="true"`).
 */
export function OrbitArcFeedback({
  size,
  orbitRadius,
  arcRadius,
  safeCenterRadius,
  angles,
  slotCount,
  activeAngleDeg,
  confirmed,
  hasError,
  pulseKey,
  silent,
  theme = "lunar",
}: OrbitArcFeedbackProps) {
  const center = size / 2;
  const sectorHalfDeg = 360 / slotCount / 2;
  const arcHalfDeg = Math.max(14, sectorHalfDeg - 2.5);
  const wedgeInner = safeCenterRadius + 2;
  const wedgeOuter = arcRadius - 2;

  const activeColor = hasError
    ? "var(--orbit-error)"
    : confirmed
      ? "var(--orbit-success)"
      : "var(--orbit-primary)";

  return (
    <svg
      className="orbit-geometry"
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Outer perimeter ring */}
      <circle
        cx={center}
        cy={center}
        r={arcRadius}
        stroke="var(--orbit-border)"
        strokeWidth="1"
        strokeOpacity={silent ? 0.45 : 0.78}
      />

      {/* Orbital guide markings (suppressed in Silent mode) */}
      {!silent && (
        <>
          <circle
            cx={center}
            cy={center}
            r={orbitRadius}
            stroke="var(--orbit-ornament)"
            strokeWidth="1"
            strokeDasharray="3 6"
            strokeOpacity="0.58"
          />

          {theme === "alchemy" && (
            <path
              d={describeRegularPolygon(center, center, arcRadius - 10, 8, -90 + 22.5)}
              stroke="var(--orbit-ornament)"
              strokeWidth="0.9"
              strokeOpacity="0.42"
            />
          )}

          {angles.map((angleDeg, idx) => {
            const inner = polarToCartesian(center, center, safeCenterRadius + 4, angleDeg);
            const outer = polarToCartesian(center, center, safeCenterRadius + 18, angleDeg);
            return (
              <line
                key={idx}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--orbit-ornament)"
                strokeWidth="1"
                strokeOpacity="0.55"
              />
            );
          })}
        </>
      )}

      {/* Directional sector wedge & highlighted perimeter arc */}
      {activeAngleDeg !== null && (
        <>
          <path
            d={describeSectorWedge(
              center,
              center,
              wedgeInner,
              wedgeOuter,
              activeAngleDeg - sectorHalfDeg,
              activeAngleDeg + sectorHalfDeg,
            )}
            fill={activeColor}
            fillOpacity={confirmed ? 0.22 : hasError ? 0.16 : 0.12}
          />
          <path
            d={describeArc(
              center,
              center,
              arcRadius,
              activeAngleDeg - arcHalfDeg,
              activeAngleDeg + arcHalfDeg,
            )}
            stroke={activeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* Brief Orbit Pulse on confirmation (disabled under reduced motion via CSS) */}
      {pulseKey > 0 && confirmed && (
        <circle
          key={pulseKey}
          className="orbit-pulse-ring"
          cx={center}
          cy={center}
          r={arcRadius - 4}
          stroke="var(--orbit-success)"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
