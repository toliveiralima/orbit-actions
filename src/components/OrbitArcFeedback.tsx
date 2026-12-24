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
  activeSlotIndex?: number | null;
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
  activeSlotIndex = null,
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
            strokeOpacity="0.54"
          />
          <circle
            cx={center}
            cy={center}
            r={safeCenterRadius + 6}
            stroke="var(--orbit-border-subtle)"
            strokeWidth="1"
            strokeOpacity="0.65"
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
            const isSpokeActive = activeSlotIndex === idx;
            const inner = polarToCartesian(center, center, safeCenterRadius + 4, angleDeg);
            const outer = polarToCartesian(
              center,
              center,
              safeCenterRadius + (isSpokeActive ? 22 : 18),
              angleDeg,
            );
            return (
              <line
                key={idx}
                className="orbit-spoke"
                data-active={isSpokeActive ? "true" : undefined}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={isSpokeActive ? activeColor : "var(--orbit-ornament)"}
                strokeWidth={isSpokeActive ? "1.6" : "1"}
                strokeOpacity={isSpokeActive ? "0.92" : "0.52"}
              />
            );
          })}
        </>
      )}

      {/* Directional sector wedge & highlighted perimeter arc (smooth compositor-only rotation) */}
      {activeAngleDeg !== null && (
        <g
          className="orbit-active-arc-group"
          style={{
            transformOrigin: `${center}px ${center}px`,
            transform: `rotate(${activeAngleDeg}deg)`,
          }}
        >
          <path
            className="orbit-active-wedge"
            d={describeSectorWedge(
              center,
              center,
              wedgeInner,
              wedgeOuter,
              -sectorHalfDeg,
              sectorHalfDeg,
            )}
            fill={activeColor}
            fillOpacity={confirmed ? 0.2 : hasError ? 0.14 : 0.11}
          />
          <path
            className="orbit-active-arc"
            d={describeArc(center, center, arcRadius, -arcHalfDeg, arcHalfDeg)}
            stroke={activeColor}
            strokeWidth="3.25"
            strokeLinecap="round"
          />
        </g>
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
