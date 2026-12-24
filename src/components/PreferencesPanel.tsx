import { useEffect, useState } from "react";
import { clampRadialOpacity } from "../core/configStore";
import {
  getAutostartStatusFromTauri,
  setAutostartWithTauri,
  type AutostartSyncResult,
} from "../core/platformAdapter";
import { clampOverlayPosition } from "../core/radialGeometry";
import type { OrbitConfigV1, OrbitTheme, PlatformCapabilities } from "../core/types";
import { RadialMenu } from "./RadialMenu";

interface PreferencesPanelProps {
  config: OrbitConfigV1;
  capabilities: PlatformCapabilities;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onOpenOnboarding: () => void;
  onResetDemoData: () => void;
}

const POSITION_PRESETS: readonly {
  id: string;
  label: string;
  cursorX: number;
  cursorY: number;
}[] = [
  { id: "center", label: "Centro", cursorX: 960, cursorY: 540 },
  { id: "top-left", label: "Canto sup. esq.", cursorX: 36, cursorY: 36 },
  { id: "top-right", label: "Canto sup. dir.", cursorX: 1884, cursorY: 36 },
  { id: "bottom-left", label: "Canto inf. esq.", cursorX: 36, cursorY: 1044 },
  { id: "bottom-right", label: "Canto inf. dir.", cursorX: 1884, cursorY: 1044 },
  { id: "right-edge", label: "Borda direita", cursorX: 1900, cursorY: 540 },
];

const SIM_MONITOR = { x: 0, y: 0, width: 1920, height: 1080 };

export function PreferencesPanel({
  config,
  capabilities,
  onUpdateConfig,
  onOpenOnboarding,
  onResetDemoData,
}: PreferencesPanelProps) {
  const { appearance, preferences } = config;
  const [simPresetId, setSimPresetId] = useState("top-right");
  const [isSyncingAutostart, setIsSyncingAutostart] = useState(false);
  const [autostartResult, setAutostartResult] = useState<AutostartSyncResult | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  // Sync Windows auto-start state on mount when running inside native Tauri host
  useEffect(() => {
    if (capabilities.runtime !== "tauri") return;
    let cancelled = false;
    setIsSyncingAutostart(true);
    void getAutostartStatusFromTauri(preferences.startWithWindows).then((result) => {
      if (cancelled) return;
      setAutostartResult(result);
      setIsSyncingAutostart(false);
      if (result.ok && result.enabled !== preferences.startWithWindows) {
        onUpdateConfig({
          ...config,
          preferences: { ...preferences, startWithWindows: result.enabled },
        });
      }
    });
    return () => {
      cancelled = true;
    };
    // Sync once when mounting in native Tauri runtime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capabilities.runtime]);

  const updateAppearance = (patch: Partial<OrbitConfigV1["appearance"]>, notice?: string) => {
    onUpdateConfig(
      {
        ...config,
        appearance: { ...appearance, ...patch },
      },
      notice,
    );
  };

  const updatePreferences = (patch: Partial<OrbitConfigV1["preferences"]>, notice?: string) => {
    onUpdateConfig(
      {
        ...config,
        preferences: { ...preferences, ...patch },
      },
      notice,
    );
  };

  const handleToggleAutostart = async () => {
    if (isSyncingAutostart) return;
    const nextEnabled = !preferences.startWithWindows;
    setIsSyncingAutostart(true);
    try {
      const result = await setAutostartWithTauri(nextEnabled);
      setAutostartResult(result);
      updatePreferences(
        { startWithWindows: nextEnabled },
        result.ok
          ? nextEnabled
            ? "Inicialização automática com o Windows habilitada."
            : "Inicialização automática com o Windows desabilitada."
          : result.message,
      );
    } finally {
      setIsSyncingAutostart(false);
    }
  };

  const setTheme = (theme: OrbitTheme) => {
    updateAppearance(
      { theme },
      `Tema ${theme === "lunar" ? "Lunar" : "Alchemy"} aplicado.`,
    );
  };

  const activePreset =
    POSITION_PRESETS.find((p) => p.id === simPresetId) ?? POSITION_PRESETS[0];

  const clamped = clampOverlayPosition(
    activePreset.cursorX,
    activePreset.cursorY,
    380,
    SIM_MONITOR,
    appearance.previewScale,
    8,
  );

  const dialLeftPct = (clamped.originX / SIM_MONITOR.width) * 100;
  const dialTopPct = (clamped.originY / SIM_MONITOR.height) * 100;
  const dialWidthPct = (clamped.effectiveOverlaySize / SIM_MONITOR.width) * 100;
  const dialHeightPct = (clamped.effectiveOverlaySize / SIM_MONITOR.height) * 100;
  const cursorLeftPct = (activePreset.cursorX / SIM_MONITOR.width) * 100;
  const cursorTopPct = (activePreset.cursorY / SIM_MONITOR.height) * 100;

  return (
    <div className="settings-two-col preferences-layout">
      <div className="form-stack">
        {/* Theme & Silent Mode */}
        <section className="panel" aria-label="Aparência e tema">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Tema visual</h2>
              <p className="panel-desc">
                Lunar e Alchemy compartilham a mesma estrutura funcional e o modo Silent atua de
                forma independente em ambos.
              </p>
            </div>
          </div>

          <div className="theme-cards" role="group" aria-label="Selecionar tema">
            <button
              type="button"
              className="theme-card"
              aria-pressed={appearance.theme === "lunar"}
              onClick={() => setTheme("lunar")}
            >
              <div className="theme-swatch-row" aria-hidden="true">
                <span className="theme-swatch" style={{ background: "#000000" }} />
                <span className="theme-swatch" style={{ background: "#121212" }} />
                <span className="theme-swatch" style={{ background: "#A78BFA" }} />
                <span className="theme-swatch" style={{ background: "#C4B5FD" }} />
              </div>
              <span className="toggle-title">Lunar (padrão)</span>
              <span className="toggle-desc">
                Preto, superfícies neutras e detalhes em violeta.
              </span>
            </button>

            <button
              type="button"
              className="theme-card"
              aria-pressed={appearance.theme === "alchemy"}
              onClick={() => setTheme("alchemy")}
            >
              <div className="theme-swatch-row" aria-hidden="true">
                <span className="theme-swatch" style={{ background: "#0D0E11" }} />
                <span className="theme-swatch" style={{ background: "#1B1C21" }} />
                <span className="theme-swatch" style={{ background: "#C5AA75" }} />
                <span className="theme-swatch" style={{ background: "#EEE6D7" }} />
              </div>
              <span className="toggle-title">Alchemy</span>
              <span className="toggle-desc">
                Obsidiana, dourado envelhecido e octógono geométrico discreto.
              </span>
            </button>
          </div>

          <hr className="hairline-divider" />

          <div>
            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Silent (reduzir ornamentação)</span>
                <span className="toggle-desc">
                  Remove marcações orbitais dispensáveis e simplifica Saturno mantendo contraste e
                  todas as funções.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appearance.silent}
                aria-label="Ativar modo Silent"
                className="switch"
                onClick={() =>
                  updateAppearance(
                    { silent: !appearance.silent },
                    !appearance.silent ? "Modo Silent ativado." : "Modo Silent desativado.",
                  )
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Reduzir movimento</span>
                <span className="toggle-desc">
                  Desativa expansões orbitais e pulsos de confirmação, mantendo foco e contraste
                  instantâneos.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appearance.reducedMotion}
                aria-label="Reduzir movimento"
                className="switch"
                onClick={() =>
                  updateAppearance(
                    { reducedMotion: !appearance.reducedMotion },
                    !appearance.reducedMotion
                      ? "Redução de movimento ativada."
                      : "Animações curtas reativadas.",
                  )
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Exibir rótulos nos slots do anel</span>
                <span className="toggle-desc">
                  Mostra o nome curto abaixo do ícone em cada posição radial.
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appearance.showLabels}
                aria-label="Exibir rótulos nos slots do anel"
                className="switch"
                onClick={() => updateAppearance({ showLabels: !appearance.showLabels })}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </div>

          <hr className="hairline-divider" />

          <div className="field">
            <div className="ring-stage-actions">
              <label className="field-label" htmlFor="radial-opacity-range">
                Opacidade do menu radial (0.1 a 1.0)
              </label>
              {appearance.opacity < 1 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    updateAppearance({ opacity: 1 }, "Opacidade restaurada para 1.00 (100%).")
                  }
                >
                  Restaurar 1.0
                </button>
              )}
            </div>
            <div className="range-row">
              <input
                id="radial-opacity-range"
                type="range"
                className="range-input"
                min={0.1}
                max={1}
                step={0.05}
                value={appearance.opacity}
                onChange={(e) => {
                  const nextOpacity = clampRadialOpacity(Number(e.target.value), 1);
                  updateAppearance(
                    { opacity: nextOpacity },
                    `Opacidade do menu radial ajustada para ${Math.round(nextOpacity * 100)}%.`,
                  );
                }}
              />
              <span className="range-value mono-tabular" data-testid="radial-opacity-value">
                {appearance.opacity.toFixed(2)} ({Math.round(appearance.opacity * 100)}%)
              </span>
            </div>
            <span className="field-hint">
              {appearance.opacity <= 0.35
                ? "Opacidade muito baixa pode reduzir a legibilidade dos rótulos sobre janelas claras."
                : "Ajusta a transparência do menu radial mantendo superfícies foscas sem desfoque pesado."}
            </span>
          </div>
        </section>

        {/* System, Onboarding & Language */}
        <section className="panel" aria-label="Sistema, guia inicial e idioma">
          <h2 className="panel-title">Sistema e experiência</h2>
          <p className="panel-desc" style={{ marginBottom: 10 }}>
            Funcionamento local-first e offline. Preferências nativas dependem do host Tauri no
            Windows.
          </p>

          <div>
            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Iniciar com o Windows</span>
                <span className="toggle-desc">
                  Inicia o Saturnus Actio silenciosamente na bandeja do sistema ao entrar no Windows
                  via API de auto-start do Tauri (<span className="mono-tabular">--autostart</span>).
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.startWithWindows}
                aria-label="Iniciar com o Windows"
                className="switch"
                disabled={isSyncingAutostart}
                onClick={() => void handleToggleAutostart()}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="autostart-meta">
              <div className="meta-inline">
                <span>API Tauri:</span>
                <span className="mono-tabular" data-testid="autostart-api-command">
                  {autostartResult?.source === "rust-command" ||
                  (capabilities.runtime === "tauri" && autostartResult?.source !== "tauri-plugin")
                    ? `set_autostart_enabled(${preferences.startWithWindows})`
                    : preferences.startWithWindows
                      ? "plugin:autostart|enable"
                      : "plugin:autostart|disable"}
                </span>
                <span aria-hidden="true">·</span>
                <span data-testid="autostart-state-label">
                  {isSyncingAutostart
                    ? "Sincronizando..."
                    : preferences.startWithWindows
                      ? "Habilitado"
                      : "Desabilitado"}
                </span>
              </div>

              {autostartResult && (
                <div
                  className={`notice ${
                    autostartResult.status === "synced"
                      ? "notice--success"
                      : autostartResult.status === "permission-pending" ||
                          autostartResult.status === "capability-pending"
                        ? "notice--warning"
                        : autostartResult.status === "error"
                          ? "notice--error"
                          : ""
                  }`}
                  role="status"
                  aria-live="polite"
                  data-testid="autostart-status"
                >
                  <span className="notice-title">
                    {autostartResult.status === "synced"
                      ? "Sincronizado com o Windows"
                      : autostartResult.status === "preview-saved"
                        ? "Preferência salva na prévia web"
                        : autostartResult.status === "permission-pending"
                          ? "Permissão Tauri pendente"
                          : "Integração de auto-start pronta"}
                  </span>
                  <span>{autostartResult.message}</span>
                </div>
              )}
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Guia inicial (Onboarding)</span>
                <span className="toggle-desc">
                  Apresentação opcional em 4 etapas sem cadastro ou coleta de dados.
                </span>
              </div>
              <button type="button" className="btn btn--sm" onClick={onOpenOnboarding}>
                Exibir onboarding
              </button>
            </div>

            <div className="toggle-row">
              <div className="toggle-copy">
                <span className="toggle-title">Idioma da interface</span>
                <span className="toggle-desc">
                  A interface permanece em português; a página Desenvolvedor também oferece inglês.
                </span>
              </div>
              <select
                id="preferences-panel-field-1"
                aria-label="Idioma da interface"
                className="select"
                style={{ width: 190 }}
                value={preferences.language}
                onChange={() => undefined}
              >
                <option value="pt-BR">Português (Brasil)</option>
              </select>
            </div>
          </div>

          <hr className="hairline-divider" />
          <div className="ring-stage-actions">
            <span className="field-hint">
              {capabilities.nativeConfigPersistence
                ? "Configurações salvas localmente em %APPDATA%\\OrbitActions\\config.json."
                : "Persistência demonstrativa ativa apenas neste navegador."}
            </span>
            {confirmingReset ? (
              <div className="ring-reorder-group">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setConfirmingReset(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={() => {
                    setConfirmingReset(false);
                    onResetDemoData();
                  }}
                >
                  Confirmar restauração
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConfirmingReset(true)}
              >
                {capabilities.nativeConfigPersistence ? "Restaurar padrões" : "Limpar dados da prévia"}
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Right Column: Instant Appearance Preview + Adaptive Positioning Simulator */}
      <div className="form-stack">
        <section className="panel" aria-label="Prévia instantânea da aparência">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Prévia instantânea</h2>
              <div className="meta-inline">
                <span>{appearance.theme === "lunar" ? "Lunar" : "Alchemy"}</span>
                <span aria-hidden="true">·</span>
                <span>{appearance.silent ? "Silent ativo" : "Ornamentação padrão"}</span>
                <span aria-hidden="true">·</span>
                <span className="mono-tabular">
                  Opacidade {Math.round(appearance.opacity * 100)}%
                </span>
              </div>
            </div>
          </div>

          <div className="ring-canvas-well" style={{ padding: "12px" }}>
            <RadialMenu
              variant="editor"
              silent={appearance.silent}
              theme={appearance.theme}
              showLabels={appearance.showLabels}
              opacity={appearance.opacity}
              openToken={0}
              slots={config.slots}
              slotCount={config.slotCount}
              onCancel={() => undefined}
            />
          </div>
        </section>

        <section className="panel" aria-label="Prévia visual de posicionamento adaptativo">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Posicionamento adaptativo</h2>
              <p className="panel-desc">
                Simula o ajuste automático próximo a bordas e cantos sem inverter a ordem das ações.
              </p>
            </div>
          </div>

          <div className="form-stack" style={{ gap: 12 }}>
            <div className="field">
              <span className="field-label">Escala da interface Windows (DPI)</span>
              <div className="segmented" role="group" aria-label="Escala de interface">
                {([100, 125, 150] as const).map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={appearance.previewScale === scale}
                    onClick={() => updateAppearance({ previewScale: scale })}
                  >
                    {scale}%
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Posição simulada do cursor (1920 × 1080)</span>
              <div className="ring-reorder-group">
                {POSITION_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`btn btn--sm ${simPresetId === preset.id ? "btn--primary" : ""}`}
                    onClick={() => setSimPresetId(preset.id)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="screen-sim-stage" aria-label="Simulador de monitor 16 por 9">
              <div className="screen-sim-grid" />
              <div
                className="screen-sim-dial"
                style={{
                  left: `${dialLeftPct}%`,
                  top: `${dialTopPct}%`,
                  width: `${dialWidthPct}%`,
                  height: `${dialHeightPct}%`,
                }}
              >
                12h↑
              </div>
              <div
                className="screen-sim-cursor"
                style={{ left: `${cursorLeftPct}%`, top: `${cursorTopPct}%` }}
                title="Cursor"
              />
            </div>

            <div className="meta-inline">
              <span className="mono-tabular">
                Origem: ({clamped.originX}, {clamped.originY}) px
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {clamped.clampedX || clamped.clampedY
                  ? "Ajustado dentro das bordas (ordem horária mantida)"
                  : "Centralizado exatamente no cursor"}
              </span>
            </div>

            <span className="field-hint">
              Coordenadas reais, DPI por monitor e múltiplos monitores são validados pelo módulo
              nativo <span className="mono-tabular">src-tauri/src/positioning.rs</span> no Windows.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
