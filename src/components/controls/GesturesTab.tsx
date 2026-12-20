import { useMemo, useRef, useState } from "react";
import {
  detectInternalShortcutConflicts,
  formatConflictUsages,
} from "../../core/shortcutConflicts";
import type { OrbitConfigV1 } from "../../core/types";
import {
  classifyGestureVector,
  type GestureDirection,
  type GestureMode,
  type OrbitWorkspaceState,
} from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface GesturesTabProps {
  config?: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

const GESTURE_DIRECTIONS: readonly GestureDirection[] = ["N", "S", "W", "E", "NW", "NE", "SW", "SE"];
const DIR_ARROWS: Record<GestureDirection, string> = {
  N: "↑",
  NE: "↗",
  E: "→",
  SE: "↘",
  S: "↓",
  SW: "↙",
  W: "←",
  NW: "↖",
};

export function GesturesTab({ config, workspace, onUpdateWorkspace }: GesturesTabProps) {
  const { language, l } = useLanguage();
  const [gesturePoints, setGesturePoints] = useState<Array<{ x: number; y: number }>>([]);
  const [detectedDir, setDetectedDir] = useState<GestureDirection | null>(null);
  const [dragDistancePx, setDragDistancePx] = useState(0);
  const [gestureStatus, setGestureStatus] = useState<string | null>(null);
  const gestureOriginRef = useRef<{ x: number; y: number } | null>(null);

  const shortcutConflicts = useMemo(
    () => (config ? detectInternalShortcutConflicts(config, workspace.gestures) : []),
    [config, workspace.gestures],
  );

  const handleGestureDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    gestureOriginRef.current = { x, y };
    setGesturePoints([{ x, y }]);
    setDetectedDir(null);
    setDragDistancePx(0);
    setGestureStatus(l("Arrastando...", "Dragging..."));
  };

  const handleGestureMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gestureOriginRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setGesturePoints((prev) => [...prev.slice(-40), { x, y }]);

    const dx = x - gestureOriginRef.current.x;
    const dy = y - gestureOriginRef.current.y;
    setDragDistancePx(Math.round(Math.hypot(dx, dy)));

    const dir = classifyGestureVector(
      dx,
      dy,
      workspace.gestures.minDistancePx,
      workspace.gestures.cancelZonePx,
    );
    setDetectedDir(dir);
  };

  const handleGestureUp = () => {
    if (!gestureOriginRef.current) return;
    gestureOriginRef.current = null;
    if (!detectedDir) {
      setGestureStatus(
        l(
          "Dentro da zona de cancelamento — nenhum gesto disparado.",
          "Inside cancel zone — no gesture triggered.",
        ),
      );
      return;
    }
    const assign = workspace.gestures.assignments[detectedDir];
    setGestureStatus(
      l(
        `Gesto ${DIR_ARROWS[detectedDir]} ${assign.label}: ${assign.actionName} (${assign.shortcut})${assign.requireConfirmation ? " · pede confirmação" : ""}`,
        `Gesture ${DIR_ARROWS[detectedDir]} ${assign.label}: ${assign.actionName} (${assign.shortcut})${assign.requireConfirmation ? " · requires confirmation" : ""}`,
      ),
    );
  };

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Área interativa de treino de gestos", "Interactive gesture training area")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">{l("Treinar gesto direcional", "Train directional gesture")}</h2>
            <p className="panel-desc">
              {l(
                "Clique e arraste em qualquer uma das 8 direções para testar a classificação vetorial.",
                "Click and drag in any of the 8 directions to test vector classification.",
              )}
            </p>
          </div>
          <div className="segmented" role="group" aria-label={l("Modo de gestos", "Gesture mode")}>
            {(
              [
                ["visual", l("Visual", "Visual")],
                ["quick", l("Rápido", "Quick")],
                ["hybrid", l("Híbrido", "Hybrid")],
              ] as readonly [GestureMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                className="segmented-btn"
                aria-pressed={workspace.gestures.mode === m}
                onClick={() =>
                  onUpdateWorkspace({
                    ...workspace,
                    gestures: { ...workspace.gestures, mode: m },
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className="gesture-pad"
          onPointerDown={handleGestureDown}
          onPointerMove={handleGestureMove}
          onPointerUp={handleGestureUp}
          onPointerCancel={handleGestureUp}
          aria-label={l("Área de treino de gestos", "Gesture training pad")}
        >
          <svg
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          >
            <line x1="50%" y1="10%" x2="50%" y2="90%" stroke="var(--orbit-border-subtle)" strokeDasharray="3 5" />
            <line x1="10%" y1="50%" x2="90%" y2="50%" stroke="var(--orbit-border-subtle)" strokeDasharray="3 5" />
            {workspace.gestures.showTrail && gesturePoints.length > 1 && (
              <polyline
                fill="none"
                stroke="var(--orbit-accent)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={gesturePoints.map((p) => `${p.x},${p.y}`).join(" ")}
              />
            )}
            {gesturePoints.length > 0 && (
              <circle
                cx={gesturePoints[0].x}
                cy={gesturePoints[0].y}
                r={workspace.gestures.cancelZonePx}
                fill="none"
                stroke="var(--orbit-border)"
                strokeDasharray="4 4"
              />
            )}
            {gesturePoints.length > 0 && (
              <circle
                cx={gesturePoints[0].x}
                cy={gesturePoints[0].y}
                r={workspace.gestures.minDistancePx}
                fill="none"
                stroke="var(--orbit-primary-border)"
                strokeDasharray="2 4"
              />
            )}
          </svg>
          <div style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 600 }}>
              {detectedDir
                ? `${DIR_ARROWS[detectedDir]} ${workspace.gestures.assignments[detectedDir].actionName}`
                : l("Arraste para testar", "Drag to test")}
            </div>
            <div className="field-hint">
              {gestureStatus ??
                l(
                  "Arraste nesta área para treinar um gesto direcional.",
                  "Drag in this area to train a directional gesture.",
                )}
            </div>
            {gesturePoints.length > 0 && (
              <div className="meta-inline" style={{ justifyContent: "center", marginTop: 6 }}>
                <span className="mono-tabular">
                  {dragDistancePx} px / {workspace.gestures.minDistancePx} px
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className="btn btn--sm"
            disabled={gesturePoints.length === 0 && !gestureStatus}
            onClick={() => {
              setGesturePoints([]);
              setDetectedDir(null);
              setDragDistancePx(0);
              setGestureStatus(null);
            }}
          >
            {l("Limpar trilha", "Clear trail")}
          </button>
        </div>

        {shortcutConflicts.length > 0 && (
          <div className="notice notice--warning" role="status">
            <span className="notice-title">
              {l(
                `Conflitos de atalho detectados (${shortcutConflicts.length})`,
                `Shortcut conflicts detected (${shortcutConflicts.length})`,
              )}
            </span>
            {shortcutConflicts.map((c) => (
              <span key={c.shortcut}>
                <strong className="mono-tabular">{c.shortcut}</strong>: {formatConflictUsages(c, language)}
              </span>
            ))}
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label className="field-label" htmlFor="gest-min-dist">
              {l("Distância mínima", "Minimum distance")} ({workspace.gestures.minDistancePx} px)
            </label>
            <input
              id="gest-min-dist"
              type="range"
              className="range-input"
              min={20}
              max={100}
              value={workspace.gestures.minDistancePx}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  gestures: {
                    ...workspace.gestures,
                    minDistancePx: Number(e.target.value),
                  },
                })
              }
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="gest-cancel">
              {l("Zona de cancelamento", "Cancel zone")} ({workspace.gestures.cancelZonePx} px)
            </label>
            <input
              id="gest-cancel"
              type="range"
              className="range-input"
              min={10}
              max={48}
              value={workspace.gestures.cancelZonePx}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  gestures: {
                    ...workspace.gestures,
                    cancelZonePx: Number(e.target.value),
                  },
                })
              }
            />
          </div>
        </div>

        <div className="toggle-row" style={{ paddingBottom: 0 }}>
          <div className="toggle-copy">
            <span className="toggle-title" id="gestures-tab-toggle-1">
              {l("Exibir trilha visual do gesto", "Show visual gesture trail")}
            </span>
            <span className="toggle-desc">
              {l(
                "Desenha uma linha discreta acompanhando o movimento do ponteiro.",
                "Draws a subtle line following pointer movement.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="gestures-tab-toggle-1"
            className="switch"
            aria-checked={workspace.gestures.showTrail}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                gestures: {
                  ...workspace.gestures,
                  showTrail: !workspace.gestures.showTrail,
                },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </section>

      <section className="panel form-stack" aria-label={l("Atribuições das 8 direções", "8-direction assignments")}>
        <h2 className="panel-title">{l("Atribuições por direção", "Assignments by direction")}</h2>
        <div className="item-list">
          {GESTURE_DIRECTIONS.map((dir) => {
            const item = workspace.gestures.assignments[dir];
            return (
              <div key={dir} className="item-row" data-active={detectedDir === dir}>
                <div className="item-row-main">
                  <span className="step-index-box">{DIR_ARROWS[dir]}</span>
                  <div className="item-row-copy" style={{ flex: 1 }}>
                    <input
                      id={`gesture-action-${dir}`}
                      aria-label={l(`Ação para gesto ${item.label}`, `Action for gesture ${item.label}`)}
                      className="input"
                      style={{ minHeight: 32, padding: "4px 8px", fontSize: 13 }}
                      value={item.actionName}
                      onChange={(e) =>
                        onUpdateWorkspace({
                          ...workspace,
                          gestures: {
                            ...workspace.gestures,
                            assignments: {
                              ...workspace.gestures.assignments,
                              [dir]: { ...item, actionName: e.target.value },
                            },
                          },
                        })
                      }
                    />
                    <span className="item-row-sub">
                      {item.label} · <span className="mono-tabular">{item.shortcut}</span>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    onUpdateWorkspace({
                      ...workspace,
                      gestures: {
                        ...workspace.gestures,
                        assignments: {
                          ...workspace.gestures.assignments,
                          [dir]: {
                            ...item,
                            requireConfirmation: !item.requireConfirmation,
                          },
                        },
                      },
                    })
                  }
                >
                  {item.requireConfirmation
                    ? l("Confirmar: Sim", "Confirm: Yes")
                    : l("Direto", "Direct")}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
