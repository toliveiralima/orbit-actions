import { useCallback, useEffect, useRef, useState } from "react";
import type { ReleaseEvent } from "../App";
import { DEFAULT_ACTIONS, type OrbitAction, type OrbitActionId } from "../data/defaultActions";
import { ActionIcon } from "./ActionIcon";
import { SaturnCore } from "./SaturnCore";

interface RadialMenuProps {
  silent: boolean;
  openToken: number;
  pointerPos: { x: number; y: number } | null;
  releaseEvent: ReleaseEvent | null;
  onExecute: (actionId: OrbitActionId) => Promise<void>;
  onCancel: () => void;
}

const CENTER = 190;
const WINDOW_CENTER = 210;
const SAFE_CENTER_RADIUS = 74;
const MAX_RING_RADIUS = 195;
const ORBIT_RADIUS = 136;
const ARC_RADIUS = 181;
const WEDGE_INNER_RADIUS = 76;
const WEDGE_OUTER_RADIUS = 179;
const SECTOR_HALF_DEG = 22.5;
const ARC_HALF_DEG = 20;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function describeSectorWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
) {
  const outerStart = polarToCartesian(cx, cy, outerR, startDeg);
  const outerEnd = polarToCartesian(cx, cy, outerR, endDeg);
  const innerEnd = polarToCartesian(cx, cy, innerR, endDeg);
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg);
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Resolves which of the 8 fixed 45-degree orbital sectors contains `(overlayX, overlayY)`
 * inside the 420x420 logical overlay window. Returns `null` in the Safe Center or outside.
 */
function resolveActionAtPoint(overlayX: number, overlayY: number): OrbitAction | null {
  const dx = overlayX - WINDOW_CENTER;
  const dy = overlayY - WINDOW_CENTER;
  const dist = Math.hypot(dx, dy);

  if (dist <= SAFE_CENTER_RADIUS || dist > MAX_RING_RADIUS) {
    return null;
  }

  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  // Map angle to [0, 360) starting at -90 deg (12 o'clock)
  deg = (((deg + 90 + 22.5) % 360) + 360) % 360;
  const index = Math.floor(deg / 45) % DEFAULT_ACTIONS.length;
  return DEFAULT_ACTIONS[index] ?? null;
}

export function RadialMenu({
  silent,
  openToken,
  pointerPos,
  releaseEvent,
  onExecute,
  onCancel,
}: RadialMenuProps) {
  const [activeAction, setActiveAction] = useState<OrbitAction | null>(null);
  const [confirmedId, setConfirmedId] = useState<OrbitActionId | null>(null);
  const activeActionRef = useRef<OrbitAction | null>(null);
  const confirmedIdRef = useRef<OrbitActionId | null>(null);
  const timerRef = useRef<number | null>(null);

  activeActionRef.current = activeAction;
  confirmedIdRef.current = confirmedId;

  const resetSelection = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    confirmedIdRef.current = null;
    activeActionRef.current = null;
    setConfirmedId(null);
    setActiveAction(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSelect = useCallback(
    (action: OrbitAction) => {
      if (confirmedIdRef.current !== null) return;
      confirmedIdRef.current = action.id;
      setConfirmedId(action.id);
      setActiveAction(action);
      timerRef.current = window.setTimeout(() => {
        void onExecute(action.id).finally(() => {
          resetSelection();
        });
      }, 150);
    },
    [onExecute, resetSelection],
  );

  const handleCancel = useCallback(() => {
    resetSelection();
    onCancel();
  }, [onCancel, resetSelection]);

  useEffect(() => {
    if (openToken === 0) return;
    resetSelection();
  }, [openToken, resetSelection]);

  useEffect(() => {
    if (pointerPos === null || confirmedIdRef.current !== null) return;
    setActiveAction(resolveActionAtPoint(pointerPos.x, pointerPos.y));
  }, [pointerPos]);

  useEffect(() => {
    if (releaseEvent === null) return;
    const selected =
      resolveActionAtPoint(releaseEvent.x, releaseEvent.y) ?? activeActionRef.current;
    if (selected !== null) {
      handleSelect(selected);
    }
  }, [releaseEvent, handleSelect]);

  const centerTitle = confirmedId
    ? activeAction?.label ?? "Executado"
    : activeAction?.label ?? "Orbit Actions";
  const centerHint = confirmedId
    ? "Confirmado"
    : activeAction?.hint ?? "Solte na ação ou clique";

  return (
    <div
      className="orbit-backdrop"
      onMouseMove={(e) => {
        if (confirmedIdRef.current !== null) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setActiveAction(resolveActionAtPoint(e.clientX - rect.left, e.clientY - rect.top));
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleCancel();
        }
      }}
    >
      <div
        className="orbit-ring"
        role="menu"
        aria-label="Menu radial Orbit Actions"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const rect = e.currentTarget.getBoundingClientRect();
            const overlayX = e.clientX - rect.left + (WINDOW_CENTER - CENTER);
            const overlayY = e.clientY - rect.top + (WINDOW_CENTER - CENTER);
            const sectorAction = resolveActionAtPoint(overlayX, overlayY);
            if (sectorAction) {
              handleSelect(sectorAction);
            }
          }
        }}
      >
        <svg
          className="orbit-geometry"
          viewBox="0 0 380 380"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx={CENTER}
            cy={CENTER}
            r={ARC_RADIUS}
            stroke="var(--orbit-border)"
            strokeWidth="1"
            strokeOpacity={silent ? 0.45 : 0.75}
          />
          {!silent && (
            <>
              <circle
                cx={CENTER}
                cy={CENTER}
                r={ORBIT_RADIUS}
                stroke="var(--orbit-ornament)"
                strokeWidth="1"
                strokeDasharray="3 6"
                strokeOpacity="0.6"
              />
              {DEFAULT_ACTIONS.map((action) => {
                const inner = polarToCartesian(CENTER, CENTER, 78, action.angleDeg);
                const outer = polarToCartesian(CENTER, CENTER, 94, action.angleDeg);
                return (
                  <line
                    key={action.id}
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
          {activeAction && (
            <>
              <path
                d={describeSectorWedge(
                  CENTER,
                  CENTER,
                  WEDGE_INNER_RADIUS,
                  WEDGE_OUTER_RADIUS,
                  activeAction.angleDeg - SECTOR_HALF_DEG,
                  activeAction.angleDeg + SECTOR_HALF_DEG,
                )}
                fill={confirmedId ? "var(--orbit-success)" : "var(--orbit-primary)"}
                fillOpacity={confirmedId ? 0.22 : 0.12}
              />
              <path
                d={describeArc(
                  CENTER,
                  CENTER,
                  ARC_RADIUS,
                  activeAction.angleDeg - ARC_HALF_DEG,
                  activeAction.angleDeg + ARC_HALF_DEG,
                )}
                stroke={confirmedId ? "var(--orbit-success)" : "var(--orbit-primary)"}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>

        {DEFAULT_ACTIONS.map((action) => {
          const pos = polarToCartesian(CENTER, CENTER, ORBIT_RADIUS, action.angleDeg);
          const isActive = activeAction?.id === action.id;
          const isConfirmed = confirmedId === action.id;
          return (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              className="orbit-slot"
              style={{ left: `${pos.x.toFixed(1)}px`, top: `${pos.y.toFixed(1)}px` }}
              data-active={isActive}
              data-confirmed={isConfirmed}
              aria-label={`${action.label} — ${action.hint}`}
              onMouseEnter={() => setActiveAction(action)}
              onFocus={() => setActiveAction(action)}
              onBlur={() => setActiveAction((prev) => (prev?.id === action.id ? null : prev))}
              onClick={() => handleSelect(action)}
            >
              <ActionIcon id={action.id} />
              <span className="orbit-slot-label">{action.label}</span>
            </button>
          );
        })}

        <SaturnCore
          title={centerTitle}
          hint={centerHint}
          silent={silent}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}
