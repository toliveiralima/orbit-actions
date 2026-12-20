import { useEffect, useRef, useState } from "react";
import {
  formatShortcutForDisplay,
  toTauriGlobalShortcutAccelerator,
} from "../core/actionValidation";
import {
  registerGlobalShortcutWithTauri,
  type GlobalShortcutRegistrationResult,
} from "../core/platformAdapter";
import type {
  ActivationMethod,
  MouseTriggerButton,
  OrbitConfigV1,
  PlatformCapabilities,
} from "../core/types";
import { ShortcutRecorder } from "./ShortcutRecorder";

interface ActivationPanelProps {
  config: OrbitConfigV1;
  capabilities: PlatformCapabilities;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onOpenOverlayTest: () => void;
}

const ACTIVATION_METHODS: readonly { id: ActivationMethod; label: string }[] = [
  { id: "keyboard", label: "Teclado" },
  { id: "mouse", label: "Mouse" },
  { id: "both", label: "Ambos" },
];

const GLOBAL_SHORTCUT_PRESETS: readonly { value: string; label: string }[] = [
  { value: "Ctrl+Alt+Space", label: "Ctrl + Alt + Espaço (padrão)" },
  { value: "Alt+Space", label: "Alt + Espaço" },
  { value: "Ctrl+Menu", label: "Ctrl + Menu" },
  { value: "Ctrl+Shift+Space", label: "Ctrl + Shift + Espaço" },
];

const MOUSE_BUTTONS: readonly { id: MouseTriggerButton; label: string; native: boolean }[] = [
  { id: "right-hold", label: "Botão direito (segurar)", native: true },
  { id: "middle-click", label: "Botão do meio", native: true },
  { id: "xbutton1", label: "Botão lateral 1 (XButton1)", native: true },
  { id: "xbutton2", label: "Botão lateral 2 (XButton2)", native: true },
];

export function ActivationPanel({
  config,
  capabilities,
  onUpdateConfig,
  onOpenOverlayTest,
}: ActivationPanelProps) {
  const { activation } = config;
  const [holding, setHolding] = useState(false);
  const [holdPercent, setHoldPercent] = useState(0);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [shortcutStatus, setShortcutStatus] = useState<GlobalShortcutRegistrationResult | null>(
    null,
  );
  const [registeringShortcut, setRegisteringShortcut] = useState(false);

  const displayTestFeedback =
    testFeedback ??
    `Segure o botão direito aqui por ${activation.holdThresholdMs} ms para sentir o ritmo de abertura.`;

  const holdTimerRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);

  const clearHoldTimers = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (progressIntervalRef.current !== null) {
      window.clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHoldTimers();
  }, []);

  const updateActivation = (patch: Partial<OrbitConfigV1["activation"]>, notice?: string) => {
    onUpdateConfig(
      {
        ...config,
        activation: { ...activation, ...patch },
      },
      notice,
    );
  };

  const applyGlobalShortcut = async (nextShortcut: string) => {
    const previousShortcut = activation.globalShortcut;
    setRegisteringShortcut(true);
    const result = await registerGlobalShortcutWithTauri(nextShortcut, {
      previousShortcut,
      onTriggered: onOpenOverlayTest,
    });
    setRegisteringShortcut(false);
    setShortcutStatus(result);

    if (result.status !== "invalid") {
      updateActivation(
        { globalShortcut: nextShortcut },
        result.status === "registered"
          ? `Atalho global ${formatShortcutForDisplay(nextShortcut)} registrado via Tauri.`
          : `Atalho ${formatShortcutForDisplay(nextShortcut)} salvo na prévia.`,
      );
    }
  };

  const handleTestPointerDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 2) return;
    e.preventDefault();
    clearHoldTimers();

    const threshold = activation.holdThresholdMs;
    const startedAt = Date.now();
    startPointRef.current = { x: e.clientX, y: e.clientY };
    setHolding(true);
    setHoldPercent(8);
    setTestFeedback("Mantendo botão direito...");

    progressIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setHoldPercent(Math.min(100, Math.round((elapsed / threshold) * 100)));
    }, 24);

    holdTimerRef.current = window.setTimeout(() => {
      clearHoldTimers();
      setHolding(false);
      setHoldPercent(100);
      setTestFeedback(`Tempo de ${threshold} ms atingido — abrindo prévia do menu radial.`);
      onOpenOverlayTest();
    }, threshold);
  };

  const handleTestPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!holding || !startPointRef.current) return;
    const dx = Math.abs(e.clientX - startPointRef.current.x);
    const dy = Math.abs(e.clientY - startPointRef.current.y);
    if (dx > activation.dragTolerancePx || dy > activation.dragTolerancePx) {
      clearHoldTimers();
      setHolding(false);
      setHoldPercent(0);
      setTestFeedback(
        `Movimento acima de ${activation.dragTolerancePx} px detectado — arraste nativo do botão direito preservado.`,
      );
    }
  };

  const handleTestPointerUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 2 || !holding) return;
    clearHoldTimers();
    setHolding(false);
    setHoldPercent(0);
    setTestFeedback(
      `Clique rápido (< ${activation.holdThresholdMs} ms) — menu de contexto nativo do Windows preservado.`,
    );
  };

  const keyboardEnabled = activation.method === "keyboard" || activation.method === "both";
  const mouseEnabled = activation.method === "mouse" || activation.method === "both";
  const tauriAccelerator = toTauriGlobalShortcutAccelerator(activation.globalShortcut);

  return (
    <div className="settings-two-col">
      <div className="form-stack">
        {/* Activation Method */}
        <section className="panel" aria-label="Modo de ativação">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Modo de ativação</h2>
              <p className="panel-desc">
                Escolha se o menu radial abre por mouse, teclado ou ambos simultaneamente.
              </p>
            </div>

            <div className="segmented" role="group" aria-label="Método de ativação">
              {ACTIVATION_METHODS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="segmented-btn"
                  aria-pressed={activation.method === item.id}
                  onClick={() =>
                    updateActivation({ method: item.id }, `Ativação definida para ${item.label}.`)
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Dedicated Global Shortcut Section (Tauri global-shortcut) */}
        <section className="panel" aria-label="Atalho global de teclado">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Atalho global (Tauri Global Shortcut)</h2>
              <p className="panel-desc">
                Configure uma combinação global de teclas (como{" "}
                <span className="mono-tabular">Alt + Espaço</span> ou{" "}
                <span className="mono-tabular">Ctrl + Menu</span>) para abrir o menu radial de
                qualquer janela usando <span className="mono-tabular">tauri-plugin-global-shortcut</span>.
              </p>
            </div>
          </div>

          <div className="form-stack">
            <ShortcutRecorder
              value={activation.globalShortcut}
              disabled={!keyboardEnabled || registeringShortcut}
              onChange={(globalShortcut) => {
                void applyGlobalShortcut(globalShortcut);
              }}
            />

            <div className="field">
              <span className="field-label">Combinações rápidas</span>
              <div className="ring-reorder-group">
                {GLOBAL_SHORTCUT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className={`btn btn--sm ${
                      activation.globalShortcut === preset.value ? "btn--primary" : ""
                    }`}
                    disabled={!keyboardEnabled || registeringShortcut}
                    onClick={() => {
                      void applyGlobalShortcut(preset.value);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ring-stage-actions">
              <div className="meta-inline">
                <span>Acelerador Tauri:</span>
                <span className="mono-tabular" data-testid="tauri-shortcut-accelerator">
                  {tauriAccelerator ?? "Inválido"}
                </span>
              </div>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                disabled={!keyboardEnabled || registeringShortcut || !tauriAccelerator}
                onClick={() => {
                  void applyGlobalShortcut(activation.globalShortcut);
                }}
              >
                {registeringShortcut ? "Registrando..." : "Aplicar atalho global"}
              </button>
            </div>

            {shortcutStatus && (
              <div
                className={`notice ${
                  shortcutStatus.status === "registered"
                    ? "notice--success"
                    : shortcutStatus.status === "error" || shortcutStatus.status === "invalid"
                      ? "notice--error"
                      : shortcutStatus.status === "permission-pending"
                        ? "notice--warning"
                        : ""
                }`}
                role="status"
                aria-live="polite"
                data-testid="global-shortcut-status"
              >
                <span className="notice-title">
                  {shortcutStatus.status === "registered"
                    ? "Atalho registrado no Tauri"
                    : shortcutStatus.status === "preview-saved"
                      ? "Atalho ativo na prévia web"
                      : shortcutStatus.status === "permission-pending"
                        ? "Permissão Tauri pendente"
                        : "Aviso de registro"}
                </span>
                <span>{shortcutStatus.message}</span>
              </div>
            )}

            {!capabilities.nativeShortcutRegistration && !shortcutStatus && (
              <p className="field-hint">
                Na prévia web você já pode testar o atalho pressionando-o nesta janela; no desktop
                Windows, o registro global usa{" "}
                <span className="mono-tabular">plugin:global-shortcut</span> do Tauri v2.
              </p>
            )}
          </div>
        </section>

        {/* Mouse Hold Behavior */}
        <section className="panel" aria-label="Configurações de mouse">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Acionamento por mouse</h2>
              <p className="panel-desc">
                Preserva o clique direito rápido e o arraste nativo do Windows por meio do hook
                Win32 em Rust (<span className="mono-tabular">mouse_hold.rs</span>).
              </p>
            </div>
          </div>

          <div className="form-stack">
            <div className="field">
              <label className="field-label" htmlFor="mouse-button-select">
                Botão de acionamento
              </label>
              <select
                id="mouse-button-select"
                className="select"
                disabled={!mouseEnabled}
                value={activation.mouseButton}
                onChange={(e) =>
                  updateActivation(
                    { mouseButton: e.target.value as MouseTriggerButton },
                    "Preferência de botão de mouse atualizada.",
                  )
                }
              >
                {MOUSE_BUTTONS.map((btn) => (
                  <option key={btn.id} value={btn.id}>
                    {btn.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="hold-threshold-range">
                Tempo para abrir ao segurar (padrão: 240 ms)
              </label>
              <div className="range-row">
                <input
                  id="hold-threshold-range"
                  type="range"
                  className="range-input"
                  min={140}
                  max={500}
                  step={10}
                  disabled={!mouseEnabled}
                  value={activation.holdThresholdMs}
                  onChange={(e) => {
                    setTestFeedback(null);
                    updateActivation(
                      { holdThresholdMs: Number(e.target.value) },
                      `Tempo de acionamento ajustado para ${e.target.value} ms.`,
                    );
                  }}
                />
                <span className="range-value">{activation.holdThresholdMs} ms</span>
              </div>
              <span className="field-hint">
                Cliques mais curtos que {activation.holdThresholdMs} ms disparam o clique direito
                normal do Windows.
              </span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="drag-tolerance-range">
                Tolerância de arraste antes de abrir (padrão: 10 px)
              </label>
              <div className="range-row">
                <input
                  id="drag-tolerance-range"
                  type="range"
                  className="range-input"
                  min={4}
                  max={24}
                  step={1}
                  disabled={!mouseEnabled}
                  value={activation.dragTolerancePx}
                  onChange={(e) =>
                    updateActivation({ dragTolerancePx: Number(e.target.value) })
                  }
                />
                <span className="range-value">{activation.dragTolerancePx} px</span>
              </div>
            </div>
          </div>
        </section>

        {/* Cancellation */}
        <section className="panel" aria-label="Regras de cancelamento">
          <h2 className="panel-title">Cancelamento seguro</h2>
          <p className="panel-desc" style={{ marginBottom: 8 }}>
            Defina como fechar o menu sem disparar nenhuma ação.
          </p>

          <div>
            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Centro seguro (148 px)</span>
                <span className="toggle-desc">
                  Soltar ou clicar no centro com Saturno cancela sem executar ações.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={activation.cancelOnSafeCenter}
                aria-label="Cancelar pelo centro seguro"
                className="switch"
                onClick={() =>
                  updateActivation({ cancelOnSafeCenter: !activation.cancelOnSafeCenter })
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Cancelar com a tecla Esc</span>
                <span className="toggle-desc">Fecha o menu radial imediatamente pelo teclado.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={activation.cancelOnEscape}
                aria-label="Cancelar com a tecla Esc"
                className="switch"
                onClick={() => updateActivation({ cancelOnEscape: !activation.cancelOnEscape })}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Cancelar ao clicar fora do anel</span>
                <span className="toggle-desc">
                  Qualquer clique fora do perímetro de 380 px recolhe o menu.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={activation.cancelOnOutsideClick}
                aria-label="Cancelar ao clicar fora do anel"
                className="switch"
                onClick={() =>
                  updateActivation({ cancelOnOutsideClick: !activation.cancelOnOutsideClick })
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Safe Interactive Sandbox Test Area */}
      <aside className="panel" aria-label="Área segura de teste de ativação">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Área de teste segura</h2>
            <p className="panel-desc">
              Experimente o tempo de espera configurado sem instalar hooks no navegador.
            </p>
          </div>
        </div>

        <div
          className="test-pad"
          role="button"
          tabIndex={0}
          aria-label="Área de teste para segurar o botão direito do mouse"
          data-holding={holding}
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={handleTestPointerDown}
          onMouseMove={handleTestPointerMove}
          onMouseUp={handleTestPointerUp}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              setTestFeedback("Ativação por teclado confirmada na área de teste.");
            }
          }}
          onMouseLeave={() => {
            if (holding) {
              clearHoldTimers();
              setHolding(false);
              setHoldPercent(0);
            }
          }}
        >
          <span className="panel-title">
            {holding ? "Segurando botão direito..." : "Segure o botão direito aqui"}
          </span>
          <span className="panel-desc">{displayTestFeedback}</span>
          <div className="hold-progress-track" aria-hidden="true">
            <div className="hold-progress-bar" style={{ width: `${holdPercent}%` }} />
          </div>
        </div>

        <hr className="hairline-divider" />

        <div className="form-stack" style={{ gap: 10 }}>
          <div className="meta-inline">
            <span>Atalho atual:</span>
            <span className="mono-tabular">{formatShortcutForDisplay(activation.globalShortcut)}</span>
          </div>
          <div className="meta-inline">
            <span>Limiar de mouse:</span>
            <span className="mono-tabular">
              {activation.holdThresholdMs} ms · tolerância {activation.dragTolerancePx} px
            </span>
          </div>
          <button type="button" className="btn btn--primary" onClick={onOpenOverlayTest}>
            Abrir prévia do menu radial
          </button>
        </div>
      </aside>
    </div>
  );
}
