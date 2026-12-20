import { useEffect, useRef, useState } from "react";
import type {
  ActivationMethod,
  MouseTriggerButton,
  OrbitConfigV1,
  PlatformCapabilities,
} from "../../core/types";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";
import { ShortcutRecorder } from "../ShortcutRecorder";

interface MouseKeyboardTabProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onOpenPrivacy: () => void;
}

export function MouseKeyboardTab({
  config,
  workspace,
  capabilities,
  onUpdateConfig,
  onUpdateWorkspace,
  onOpenPrivacy,
}: MouseKeyboardTabProps) {
  const { l } = useLanguage();
  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdFeedback, setHoldFeedback] = useState<string | null>(null);
  const holdStartRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);

  const mouseButtonOptions: readonly { id: MouseTriggerButton; label: string }[] = [
    { id: "right-hold", label: l("Botão direito (segurar)", "Right click (hold)") },
    { id: "middle-click", label: l("Botão do meio", "Middle click") },
    { id: "xbutton1", label: l("Lateral 1 (XButton1)", "Side 1 (XButton1)") },
    { id: "xbutton2", label: l("Lateral 2 (XButton2)", "Side 2 (XButton2)") },
  ];

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const updateActivation = (patch: Partial<OrbitConfigV1["activation"]>, notice?: string) => {
    onUpdateConfig(
      { ...config, activation: { ...config.activation, ...patch } },
      notice ?? l("Configuração de ativação salva.", "Activation settings saved."),
    );
  };

  const stopHoldLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdStartRef.current = null;
    setHolding(false);
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    holdStartRef.current = { time: performance.now(), x: e.clientX, y: e.clientY };
    setHolding(true);
    setHoldProgress(0);
    setHoldFeedback(
      l(
        `Mantendo pressionado... aguarde ${config.activation.holdThresholdMs} ms.`,
        `Holding... wait ${config.activation.holdThresholdMs} ms.`,
      ),
    );

    const tick = () => {
      if (!holdStartRef.current) return;
      const elapsed = performance.now() - holdStartRef.current.time;
      const pct = Math.min(100, (elapsed / config.activation.holdThresholdMs) * 100);
      setHoldProgress(pct);
      if (elapsed >= config.activation.holdThresholdMs) {
        stopHoldLoop();
        setHoldProgress(100);
        setHoldFeedback(
          l(
            `Menu radial ativado em ${config.activation.holdThresholdMs} ms (dentro da tolerância de ${config.activation.dragTolerancePx} px).`,
            `Radial menu triggered in ${config.activation.holdThresholdMs} ms (within ${config.activation.dragTolerancePx} px tolerance).`,
          ),
        );
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!holdStartRef.current) return;
    const dist = Math.hypot(
      e.clientX - holdStartRef.current.x,
      e.clientY - holdStartRef.current.y,
    );
    if (dist > config.activation.dragTolerancePx) {
      stopHoldLoop();
      setHoldProgress(0);
      setHoldFeedback(
        l(
          `Movimento de ${Math.round(dist)} px excedeu a tolerância (${config.activation.dragTolerancePx} px) — gesto normal preservado.`,
          `Movement of ${Math.round(dist)} px exceeded tolerance (${config.activation.dragTolerancePx} px) — normal drag preserved.`,
        ),
      );
    }
  };

  const handlePadPointerUp = () => {
    if (!holdStartRef.current) return;
    const elapsed = Math.round(performance.now() - holdStartRef.current.time);
    stopHoldLoop();
    setHoldProgress(0);
    setHoldFeedback(
      l(
        `Solto após ${elapsed} ms (abaixo de ${config.activation.holdThresholdMs} ms) — clique normal preservado.`,
        `Released after ${elapsed} ms (below ${config.activation.holdThresholdMs} ms) — normal click preserved.`,
      ),
    );
  };

  const defaultFeedback = l(
    "Segure o botão selecionado nesta área para calibrar o atraso e a tolerância de movimento.",
    "Hold the selected button here to calibrate activation delay and movement tolerance.",
  );

  return (
    <div className="settings-two-col">
      <section className="panel form-stack" aria-label={l("Configurações de ativação", "Activation settings")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">{l("Ativação e tolerância", "Activation & tolerance")}</h2>
            <p className="panel-desc">
              {l(
                "Ajuste o botão do mouse, atraso de ativação, tolerância de movimento e atalho global.",
                "Adjust mouse trigger button, hold delay, movement tolerance, and global shortcut.",
              )}
            </p>
          </div>
          <div className="segmented" role="group" aria-label={l("Método de ativação", "Activation method")}>
            {(
              [
                ["both", l("Ambos", "Both")],
                ["mouse", l("Mouse", "Mouse")],
                ["keyboard", l("Teclado", "Keyboard")],
              ] as readonly [ActivationMethod, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                className="segmented-btn"
                aria-pressed={config.activation.method === m}
                onClick={() => updateActivation({ method: m })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="panel-header" style={{ marginBottom: 2 }}>
            <label className="field-label" htmlFor="ctrl-hold-ms">
              {l("Atraso de ativação", "Activation delay")}
            </label>
            <span className="range-value">{config.activation.holdThresholdMs} ms</span>
          </div>
          <div className="range-row">
            <input
              id="ctrl-hold-ms"
              type="range"
              className="range-input"
              min={140}
              max={600}
              step={10}
              value={config.activation.holdThresholdMs}
              onChange={(e) => updateActivation({ holdThresholdMs: Number(e.target.value) })}
            />
          </div>
          <span className="field-hint">
            {l(
              "Padrão recomendado: 240 ms. Preserva cliques direitos rápidos do Windows.",
              "Recommended default: 240 ms. Preserves fast Windows right-clicks.",
            )}
          </span>
        </div>

        <div className="field">
          <div className="panel-header" style={{ marginBottom: 2 }}>
            <label className="field-label" htmlFor="ctrl-move-tol">
              {l("Tolerância de movimento", "Movement tolerance")}
            </label>
            <span className="range-value">{config.activation.dragTolerancePx} px</span>
          </div>
          <div className="range-row">
            <input
              id="ctrl-move-tol"
              type="range"
              className="range-input"
              min={4}
              max={28}
              step={1}
              value={config.activation.dragTolerancePx}
              onChange={(e) => updateActivation({ dragTolerancePx: Number(e.target.value) })}
            />
          </div>
          <span className="field-hint">
            {l(
              "Padrão: 10 px. Se o cursor mover além dessa tolerância durante o atraso, o arraste normal continua.",
              "Default: 10 px. If the cursor moves beyond this tolerance during hold, normal dragging continues.",
            )}
          </span>
        </div>

        <div className="field">
          <span className="field-label">{l("Botão do mouse", "Mouse button")}</span>
          <div
            className="segmented mouse-button-seg"
            role="group"
            aria-label={l("Botão do mouse para ativação", "Activation mouse button")}
          >
            {mouseButtonOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="segmented-btn"
                aria-pressed={config.activation.mouseButton === opt.id}
                onClick={() => updateActivation({ mouseButton: opt.id })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <ShortcutRecorder
          value={config.activation.globalShortcut}
          onChange={(shortcut) => updateActivation({ globalShortcut: shortcut })}
        />

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="mouse-keyboard-tab-toggle-1">
              {l("Suspensão temporária da ativação", "Temporarily suspend activation")}
            </span>
            <span className="toggle-desc">
              {l(
                "Pausa a abertura do menu radial sem fechar o aplicativo (útil em jogos ou apresentações).",
                "Pauses radial menu opening without closing the app (useful for games or presentations).",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="mouse-keyboard-tab-toggle-1"
            className="switch"
            aria-checked={workspace.suspended}
            onClick={() =>
              onUpdateWorkspace(
                { ...workspace, suspended: !workspace.suspended },
                workspace.suspended
                  ? l("Ativação retomada.", "Activation resumed.")
                  : l("Ativação suspensa temporariamente.", "Activation temporarily suspended."),
              )
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="ring-stage-actions">
          <span className="field-hint">
            {l("Aplicativos excluídos ativos", "Active excluded apps")}: {workspace.privacy.excludedApps.length} (
            {capabilities.runtime === "tauri"
              ? l("hook nativo", "native hook")
              : l("prévia web", "web preview")}
            ).
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onOpenPrivacy}>
            {l("Gerenciar aplicativos excluídos", "Manage excluded apps")}
          </button>
        </div>
      </section>

      {/* Right: Interactive Mouse SVG + Calibration Pad */}
      <section className="panel form-stack" aria-label={l("Ilustração do mouse e calibração", "Mouse illustration & calibration")}>
        <div className="mouse-stage">
          <svg
            width="148"
            height="210"
            viewBox="0 0 148 210"
            role="img"
            aria-label={l(
              "Ilustração interativa do mouse para selecionar botão de ativação",
              "Interactive mouse illustration to select activation button",
            )}
          >
            <rect
              x="24"
              y="14"
              width="100"
              height="182"
              rx="48"
              fill="var(--orbit-surface)"
              stroke="var(--orbit-border)"
              strokeWidth="2"
            />
            <path
              d="M 73 16 L 73 92 L 26 92 L 26 62 A 46 46 0 0 1 73 16 Z"
              fill="var(--orbit-surface-elevated)"
              stroke="var(--orbit-border)"
              strokeWidth="1.5"
            />
            <path
              d="M 75 16 A 46 46 0 0 1 122 62 L 122 92 L 75 92 Z"
              fill={
                config.activation.mouseButton === "right-hold"
                  ? "var(--orbit-primary)"
                  : "var(--orbit-surface-elevated)"
              }
              stroke="var(--orbit-border)"
              strokeWidth="1.5"
              style={{ cursor: "pointer" }}
              onClick={() => updateActivation({ mouseButton: "right-hold" })}
            />
            <rect
              x="67"
              y="36"
              width="14"
              height="34"
              rx="7"
              fill={
                config.activation.mouseButton === "middle-click"
                  ? "var(--orbit-primary)"
                  : "var(--orbit-bg)"
              }
              stroke="var(--orbit-border)"
              strokeWidth="1.5"
              style={{ cursor: "pointer" }}
              onClick={() => updateActivation({ mouseButton: "middle-click" })}
            />
            <rect
              x="17"
              y="82"
              width="8"
              height="26"
              rx="4"
              fill={
                config.activation.mouseButton === "xbutton1"
                  ? "var(--orbit-primary)"
                  : "var(--orbit-surface-elevated)"
              }
              stroke="var(--orbit-border)"
              style={{ cursor: "pointer" }}
              onClick={() => updateActivation({ mouseButton: "xbutton1" })}
            />
            <rect
              x="17"
              y="114"
              width="8"
              height="26"
              rx="4"
              fill={
                config.activation.mouseButton === "xbutton2"
                  ? "var(--orbit-primary)"
                  : "var(--orbit-surface-elevated)"
              }
              stroke="var(--orbit-border)"
              style={{ cursor: "pointer" }}
              onClick={() => updateActivation({ mouseButton: "xbutton2" })}
            />
          </svg>

          <span className="meta-inline">
            {l(
              "Clique nos botões do mouse acima para escolher o gatilho",
              "Click the mouse buttons above to pick a trigger",
            )}
          </span>
        </div>

        <div
          className="test-pad"
          data-holding={holding}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePadPointerDown}
          onPointerMove={handlePadPointerMove}
          onPointerUp={handlePadPointerUp}
          onPointerCancel={handlePadPointerUp}
        >
          <strong>{l("Área de calibração e teste", "Calibration & test pad")}</strong>
          <span className="field-hint">{holdFeedback ?? defaultFeedback}</span>
          <div className="hold-progress-track" aria-hidden="true">
            <div className="hold-progress-bar" style={{ width: `${holdProgress}%` }} />
          </div>
        </div>
      </section>
    </div>
  );
}
