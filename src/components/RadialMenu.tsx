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
const WINDOW_CENTER = 200;
const SAFE_CENTER_RADIUS = 74;
const MAX_RING_RADIUS = 210;
const ORBIT_RADIUS = 136;
const ARC_RADIUS = 181;
const SECTOR_HALF_DEG = 20;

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

/**
 * Resolves which of the 8 fixed 45-degree orbital sectors contains `(overlayX, overlayY)`
 * inside the 400x400 logical overlay window. Returns `null` in the Safe Center or outside.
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
  deg = ((deg + 90 + 22.5) % 360 + 360) % 360;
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
          confirmedIdRef.current = null;
          setConfirmedId(null);
        });
      }, 170);
    },
    [onExecute],
  );

  useEffect(() => {
    if (openToken === 0) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    confirmedIdRef.current = null;
    activeActionRef.current = null;
    setConfirmedId(null);
    setActiveAction(null);
  }, [openToken]);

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
          onCancel();
        }
      }}
    >
      <div
        className="orbit-ring"
        role="menu"
        aria-label="Menu radial Orbit Actions"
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
            strokeOpacity={silent ? 0.55 : 0.85}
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
                strokeOpacity="0.65"
              />
              {DEFAULT_ACTIONS.map((action) => {
                const inner = polarToCartesian(CENTER, CENTER, 80, action.angleDeg);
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
                    strokeOpacity="0.6"
                  />
                );
              })}
            </>
          )}
          {activeAction && (
            <path
              d={describeArc(
                CENTER,
                CENTER,
                ARC_RADIUS,
                activeAction.angleDeg - SECTOR_HALF_DEG,
                activeAction.angleDeg + SECTOR_HALF_DEG,
              )}
              stroke={confirmedId ? "var(--orbit-success)" : "var(--orbit-primary)"}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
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
          onCancel={onCancel}
        />
      </div>
    </div>
  );
}
