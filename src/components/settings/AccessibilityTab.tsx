import type { OrbitConfigV1 } from "../../core/types";
import type {
  AccessibilityConfig,
  OrbitWorkspaceState,
  RingDiameterPx,
} from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface AccessibilityTabProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

const TEXT_SCALES: readonly AccessibilityConfig["textScale"][] = [100, 115, 130];
const RING_SIZES: readonly RingDiameterPx[] = [280, 340, 380, 440, 500];

export function AccessibilityTab({
  config,
  workspace,
  onUpdateConfig,
  onUpdateWorkspace,
}: AccessibilityTabProps) {
  const { l } = useLanguage();
  const a11y = workspace.accessibility;
  const isHighContrast = workspace.appearanceExtras.extendedTheme === "high-contrast";

  const updateA11y = (patch: Partial<OrbitWorkspaceState["accessibility"]>, notice?: string) => {
    onUpdateWorkspace(
      {
        ...workspace,
        accessibility: { ...a11y, ...patch },
      },
      notice ?? l("Preferência de acessibilidade atualizada.", "Accessibility preference updated."),
    );
  };

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Visão e leitura", "Vision and reading")}>
        <div>
          <h2 className="panel-title">{l("Visão, contraste e leitura", "Vision, contrast & reading")}</h2>
          <p className="panel-desc">
            {l(
              "Projetado para WCAG 2.2 AA com foco visível permanente, operação 100% por teclado e escala de texto ajustável.",
              "Designed for WCAG 2.2 AA with permanent visible focus, 100% keyboard operation, and adjustable text scale.",
            )}
          </p>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-1">{l("Tema de alto contraste (WCAG AAA)", "High-contrast theme (WCAG AAA)")}</span>
            <span className="toggle-desc">
              {l(
                "Maximiza contraste entre texto, bordas e foco sem transparências.",
                "Maximizes contrast between text, borders, and focus without transparency.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-1"
            className="switch"
            aria-checked={isHighContrast}
            onClick={() =>
              onUpdateWorkspace(
                {
                  ...workspace,
                  appearanceExtras: {
                    ...workspace.appearanceExtras,
                    extendedTheme: isHighContrast ? "lunar" : "high-contrast",
                  },
                },
                isHighContrast
                  ? l("Tema restaurado para Lunar.", "Theme restored to Lunar.")
                  : l("Tema de alto contraste ativado.", "High-contrast theme enabled."),
              )
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="field">
          <span className="field-label">{l("Escala de texto da interface", "Interface text scale")}</span>
          <div className="segmented" role="group" aria-label={l("Escala de texto", "Text scale")}>
            {TEXT_SCALES.map((scale) => (
              <button
                key={scale}
                type="button"
                className="segmented-btn mono-tabular"
                aria-pressed={a11y.textScale === scale}
                onClick={() =>
                  updateA11y(
                    { textScale: scale },
                    l(`Escala de texto definida para ${scale}%.`, `Text scale set to ${scale}%.`),
                  )
                }
              >
                {scale}%
              </button>
            ))}
          </div>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-2">{l("Movimento reduzido", "Reduced motion")}</span>
            <span className="toggle-desc">
              {l(
                "Desativa animações de abertura, transições de escala e pulsos visuais.",
                "Disables opening animations, scale transitions, and visual pulses.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-2"
            className="switch"
            aria-checked={config.appearance.reducedMotion}
            onClick={() =>
              onUpdateConfig(
                {
                  ...config,
                  appearance: {
                    ...config.appearance,
                    reducedMotion: !config.appearance.reducedMotion,
                  },
                },
                l("Preferência de movimento reduzido atualizada.", "Reduced motion setting updated."),
              )
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-3">{l("Modo Silent (reduzir elementos visuais)", "Silent mode (reduce visual chrome)")}</span>
            <span className="toggle-desc">
              {l(
                "Remove guias decorativas do anel mantendo apenas os setores essenciais.",
                "Removes decorative ring guides and keeps only essential action sectors.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-3"
            className="switch"
            aria-checked={config.appearance.silent}
            onClick={() =>
              onUpdateConfig({
                ...config,
                appearance: { ...config.appearance, silent: !config.appearance.silent },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-4">{l("Dicas contextuais discretas (Saturnus Learn)", "Subtle contextual hints (Saturnus Learn)")}</span>
            <span className="toggle-desc">
              {l(
                "Exibe lembretes curtos de atalhos (1–8, Esc, digitar para buscar) sob o anel sem pop-ups invasivos.",
                "Shows short shortcut reminders (1–8, Esc, type to search) beneath the ring without intrusive pop-ups.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-4"
            className="switch"
            aria-checked={a11y.learningHintsEnabled}
            onClick={() => updateA11y({ learningHintsEnabled: !a11y.learningHintsEnabled })}
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </section>

      <section className="panel form-stack" aria-label={l("Conforto motor e apontamento", "Motor comfort and pointing")}>
        <div>
          <h2 className="panel-title">{l("Conforto motor e ergonomia", "Motor comfort & ergonomics")}</h2>
          <p className="panel-desc">
            {l(
              "Adapte o anel para uso com mão esquerda, maior tolerância a tremores ou ativação sem clique.",
              "Adapt the ring for left-handed use, higher tremor tolerance, or click-free activation.",
            )}
          </p>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-5">{l("Modo canhoto", "Left-handed mode")}</span>
            <span className="toggle-desc">
              {l(
                "Ajusta ergonomia de controles e sinaliza preferência de mão esquerda na interface.",
                "Adjusts control ergonomics and marks left-handed preference across the interface.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-5"
            className="switch"
            aria-checked={a11y.leftHandedMode}
            onClick={() =>
              updateA11y(
                { leftHandedMode: !a11y.leftHandedMode },
                !a11y.leftHandedMode
                  ? l("Modo canhoto ativado.", "Left-handed mode enabled.")
                  : l("Modo canhoto desativado.", "Left-handed mode disabled."),
              )
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="field">
          <span className="field-label">{l("Tamanho confortável do anel", "Comfortable ring size")}</span>
          <div
            className="segmented appearance-size-seg"
            role="group"
            aria-label={l("Tamanho confortável do anel", "Comfortable ring size")}
          >
            {RING_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                className="segmented-btn mono-tabular"
                aria-pressed={workspace.appearanceExtras.ringSizePx === sz}
                onClick={() =>
                  onUpdateWorkspace({
                    ...workspace,
                    appearanceExtras: { ...workspace.appearanceExtras, ringSizePx: sz },
                  })
                }
              >
                {sz} px
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <div className="panel-header" style={{ marginBottom: 2 }}>
            <label className="field-label" htmlFor="a11y-deadzone">
              {l("Tolerância a movimento involuntário", "Involuntary movement tolerance")}
            </label>
            <span className="range-value">{config.activation.dragTolerancePx} px</span>
          </div>
          <input
            id="a11y-deadzone"
            type="range"
            className="range-input"
            min={4}
            max={28}
            step={2}
            value={config.activation.dragTolerancePx}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                activation: {
                  ...config.activation,
                  dragTolerancePx: Number(e.target.value),
                },
              })
            }
          />
          <span className="field-hint">
            {l(
              "Valores maiores (14–24 px) evitam disparos acidentais por pequenos deslocamentos do mouse.",
              "Higher values (14–24 px) prevent accidental triggers from small hand tremors.",
            )}
          </span>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="accessibility-tab-toggle-6">
              {l("Ativação por permanência (Dwell — opcional)", "Dwell activation (optional)")}
            </span>
            <span className="toggle-desc">
              {l(
                "Permite confirmar uma ação mantendo o cursor parado sobre o setor pelo tempo configurado.",
                "Allows confirming an action by resting the cursor over a sector for the configured delay.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="accessibility-tab-toggle-6"
            className="switch"
            aria-checked={a11y.dwellActivation}
            onClick={() => updateA11y({ dwellActivation: !a11y.dwellActivation })}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        {a11y.dwellActivation && (
          <div className="field">
            <div className="panel-header" style={{ marginBottom: 2 }}>
              <label className="field-label" htmlFor="a11y-dwell-delay">
                {l("Tempo de permanência (Dwell)", "Dwell delay")}
              </label>
              <span className="range-value">{a11y.dwellDelayMs} ms</span>
            </div>
            <input
              id="a11y-dwell-delay"
              type="range"
              className="range-input"
              min={300}
              max={1500}
              step={50}
              value={a11y.dwellDelayMs}
              onChange={(e) => updateA11y({ dwellDelayMs: Number(e.target.value) })}
            />
          </div>
        )}

        <div className="notice">
          <span className="notice-title">{l("Operação completa por teclado", "Full keyboard operation")}</span>
          <span>
            {l(
              "Use Tab/Shift+Tab para navegar, Setas ou 1–8 no anel, Ctrl+K para Saturnus Quick e Esc para cancelar sem risco.",
              "Use Tab/Shift+Tab to navigate, Arrows or 1–8 in the ring, Ctrl+K for Saturnus Quick, and Esc to cancel safely.",
            )}
          </span>
        </div>
      </section>
    </div>
  );
}
