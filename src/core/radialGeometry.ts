import type { RingSlotCount } from "./types";

export interface Point2D {
  x: number;
  y: number;
}

export interface ScreenBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClampedOverlayResult {
  originX: number;
  originY: number;
  centerX: number;
  centerY: number;
  clampedX: boolean;
  clampedY: boolean;
  effectiveOverlaySize: number;
}

export const RADIAL_METRICS = {
  overlayWindowSize: 420,
  overlayRingSize: 380,
  overlaySafeCenter: 148,
  overlaySlotSize: 76,
  overlayOrbitRadius: 136,
  overlayArcRadius: 181,
  editorRingSize: 360,
  editorSafeCenter: 136,
  editorSlotSize: 68,
  editorOrbitRadius: 128,
  editorArcRadius: 171,
} as const;

export interface RadialSlotMetrics {
  width: number;
  height: number;
  orbitRadius: number;
  borderRadius: number;
  labelMaxWidth: number;
  labelFontSize: number;
  iconSize: number;
}

/**
 * Returns balanced slot card dimensions and orbit radii tuned per slot count
 * so 4-slot and 6-slot rings utilize available arc space without clipping or crowding.
 */
export function getRadialSlotMetrics(
  slotCount: RingSlotCount,
  variant: "overlay" | "editor",
): RadialSlotMetrics {
  if (variant === "editor") {
    if (slotCount === 4) {
      return {
        width: 94,
        height: 76,
        orbitRadius: 127,
        borderRadius: 16,
        labelMaxWidth: 82,
        labelFontSize: 11.5,
        iconSize: 22,
      };
    }
    if (slotCount === 6) {
      return {
        width: 78,
        height: 70,
        orbitRadius: 128,
        borderRadius: 16,
        labelMaxWidth: 68,
        labelFontSize: 11,
        iconSize: 20,
      };
    }
    return {
      width: RADIAL_METRICS.editorSlotSize,
      height: RADIAL_METRICS.editorSlotSize,
      orbitRadius: RADIAL_METRICS.editorOrbitRadius,
      borderRadius: 14,
      labelMaxWidth: 58,
      labelFontSize: 10.5,
      iconSize: 18,
    };
  }

  if (slotCount === 4) {
    return {
      width: 100,
      height: 84,
      orbitRadius: 134,
      borderRadius: 18,
      labelMaxWidth: 88,
      labelFontSize: 12,
      iconSize: 24,
    };
  }
  if (slotCount === 6) {
    return {
      width: 86,
      height: 74,
      orbitRadius: 136,
      borderRadius: 18,
      labelMaxWidth: 76,
      labelFontSize: 11.5,
      iconSize: 22,
    };
  }
  return {
    width: RADIAL_METRICS.overlaySlotSize,
    height: RADIAL_METRICS.overlaySlotSize,
    orbitRadius: RADIAL_METRICS.overlayOrbitRadius,
    borderRadius: 16,
    labelMaxWidth: 66,
    labelFontSize: 11,
    iconSize: 20,
  };
}

/**
 * Returns clockwise slot center angles in degrees starting at 12 o'clock (-90°).
 * - 4 positions: 90° step (-90, 0, 90, 180)
 * - 6 positions: 60° step (-90, -30, 30, 90, 150, 210)
 * - 8 positions: 45° step (-90, -45, 0, 45, 90, 135, 180, 225)
 */
export function getSlotAngles(slotCount: RingSlotCount): number[] {
  const step = 360 / slotCount;
  return Array.from({ length: slotCount }, (_, index) => -90 + index * step);
}

/**
 * Returns human-friendly clock labels for each slot position to aid spatial memory.
 */
export function getSlotClockLabel(index: number, slotCount: RingSlotCount): string {
  if (slotCount === 8) {
    const labels = ["12h", "1h30", "3h", "4h30", "6h", "7h30", "9h", "10h30"];
    return labels[index] ?? `${index + 1}`;
  }
  if (slotCount === 6) {
    const labels = ["12h", "2h", "4h", "6h", "8h", "10h"];
    return labels[index] ?? `${index + 1}`;
  }
  const labels = ["12h", "3h", "6h", "9h"];
  return labels[index] ?? `${index + 1}`;
}

export function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): Point2D {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/**
 * Returns a continuous rotation angle choosing the shortest angular delta (-180..+180 deg)
 * relative to `prevContinuousDeg`, avoiding 315-degree reverse spins between 10h30 and 12h.
 */
export function computeContinuousRotationAngle(
  prevContinuousDeg: number | null,
  nextTargetDeg: number | null,
): number | null {
  if (nextTargetDeg === null || !Number.isFinite(nextTargetDeg)) {
    return null;
  }
  if (prevContinuousDeg === null || !Number.isFinite(prevContinuousDeg)) {
    return nextTargetDeg;
  }
  let delta = ((nextTargetDeg - prevContinuousDeg) % 360 + 540) % 360 - 180;
  if (delta === -180) {
    delta = 180;
  }
  return prevContinuousDeg + delta;
}

export function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, endDeg);
  const largeArcFlag = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function describeSectorWedge(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startDeg: number,
  endDeg: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerRadius, startDeg);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endDeg);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endDeg);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startDeg);
  const largeArcFlag = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Generates an 8-vertex regular octagon path used as a subtle geometric accent in Alchemy theme.
 */
export function describeRegularPolygon(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  startAngleDeg = -90,
): string {
  const points: string[] = [];
  const step = 360 / sides;
  for (let i = 0; i < sides; i += 1) {
    const pt = polarToCartesian(cx, cy, radius, startAngleDeg + i * step);
    points.push(`${i === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`);
  }
  points.push("Z");
  return points.join(" ");
}

export type RadialPointZone =
  | { zone: "safe-center" }
  | { zone: "outside-ring" }
  | { zone: "slot"; index: number };

/**
 * Classifies a point `(x, y)` relative to `(cx, cy)` into `safe-center`, `outside-ring`,
 * or an active `slot` sector `[0 .. slotCount - 1]`.
 */
export function classifyRadialPoint(
  x: number,
  y: number,
  cx: number,
  cy: number,
  safeCenterRadius: number,
  maxRadius: number,
  slotCount: RingSlotCount,
): RadialPointZone {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy);

  if (dist <= safeCenterRadius) {
    return { zone: "safe-center" };
  }
  if (dist > maxRadius) {
    return { zone: "outside-ring" };
  }

  const sectorDeg = 360 / slotCount;
  const halfSector = sectorDeg / 2;
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  // Normalize so 12 o'clock (-90 deg) starts at index 0
  deg = (((deg + 90 + halfSector) % 360) + 360) % 360;
  return { zone: "slot", index: Math.floor(deg / sectorDeg) % slotCount };
}

/**
 * Resolves which sector index `[0 .. slotCount - 1]` contains `(x, y)` relative to
 * a center `(cx, cy)`. Returns `null` inside the Safe Center or outside `maxRadius`.
 */
export function resolveSlotIndexAtPoint(
  x: number,
  y: number,
  cx: number,
  cy: number,
  safeCenterRadius: number,
  maxRadius: number,
  slotCount: RingSlotCount,
): number | null {
  const result = classifyRadialPoint(x, y, cx, cy, safeCenterRadius, maxRadius, slotCount);
  return result.zone === "slot" ? result.index : null;
}

/**
 * Computes clamped overlay origin for visual adaptive positioning previews.
 * Mirrors src-tauri/src/positioning.rs (`clamp_overlay_origin`) without ever inverting
 * or reordering radial slots, preserving muscle memory across edges, corners, and DPI scales.
 */
export function clampOverlayPosition(
  cursorX: number,
  cursorY: number,
  logicalOverlaySize: number,
  screen: ScreenBounds,
  scalePercent: number,
  logicalMargin = 8,
): ClampedOverlayResult {
  const scale = scalePercent > 0 ? scalePercent / 100 : 1;
  const effectiveSize = Math.round(logicalOverlaySize * scale);
  const effectiveMargin = Math.round(logicalMargin * scale);

  const idealX = Math.round(cursorX - effectiveSize / 2);
  const idealY = Math.round(cursorY - effectiveSize / 2);

  const minX = screen.x + effectiveMargin;
  const minY = screen.y + effectiveMargin;
  const maxX = Math.max(minX, screen.x + screen.width - effectiveSize - effectiveMargin);
  const maxY = Math.max(minY, screen.y + screen.height - effectiveSize - effectiveMargin);

  const originX = Math.min(Math.max(idealX, minX), maxX);
  const originY = Math.min(Math.max(idealY, minY), maxY);

  return {
    originX,
    originY,
    centerX: originX + effectiveSize / 2,
    centerY: originY + effectiveSize / 2,
    clampedX: originX !== idealX,
    clampedY: originY !== idealY,
    effectiveOverlaySize: effectiveSize,
  };
}

export const DWELL_DELAY_BOUNDS = {
  min: 250,
  max: 2000,
  fallback: 650,
} as const;

/**
 * Clamps the dwell activation delay into a safe, predictable range (`250–2000 ms`).
 */
export function clampDwellDelayMs(ms: number | undefined): number {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return DWELL_DELAY_BOUNDS.fallback;
  return Math.min(DWELL_DELAY_BOUNDS.max, Math.max(DWELL_DELAY_BOUNDS.min, Math.round(ms)));
}

export interface DwellEligibilityInput {
  enabled: boolean;
  isEditor: boolean;
  slotType: string;
  slotEnabled: boolean;
  slotLocked: boolean;
  hasValidationError: boolean;
  alreadyConfirmed: boolean;
  awaitingManualConfirm: boolean;
}

/**
 * Determines whether dwell activation may start a countdown on the focused/hovered slot.
 * Never activates empty, disabled, locked, erroneous, already-confirmed, or confirmation-pending slots.
 */
export function canDwellActivateSlot(input: DwellEligibilityInput): boolean {
  if (!input.enabled || input.isEditor) return false;
  if (input.alreadyConfirmed || input.awaitingManualConfirm) return false;
  if (input.slotType === "empty") return false;
  if (!input.slotEnabled || input.slotLocked) return false;
  if (input.hasValidationError) return false;
  return true;
}

