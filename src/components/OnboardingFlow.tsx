import { useState } from "react";
import { formatShortcutForDisplay } from "../core/actionValidation";
import type { OrbitConfigV1, RingActionConfig, SettingsSection } from "../core/types";
import { OrbitSigil } from "./OrbitSigil";
import { RadialMenu } from "./RadialMenu";

interface OnboardingFlowProps {
  config: OrbitConfigV1;
  onClose: (completed: boolean) => void;
  onNavigateSection: (section: SettingsSection) => void;
}

const TOTAL_STEPS = 4;

export function OnboardingFlow({
  config,
  onClose,
  onNavigateSection,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [sandboxIndex, setSandboxIndex] = useState<number | null>(null);
  const [sandboxLog, setSandboxLog] = useState<string | null>(null);

  const handleSandboxExecute = (index: number, action?: RingActionConfig) => {
    setSandboxIndex(index);
    setSandboxLog(
      `Ação "${action?.label ?? "Selecionada"}" testada em ambiente seguro. Nenhum comando real foi disparado.`,
    );
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <div className="onboarding-steps-bar" aria-label={`Etapa ${step} de ${TOTAL_STEPS}`}>
          {[1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className="onboarding-step-line"
              data-done={index <= step}
            />
          ))}
        </div>

        <div className="meta-inline">
          <span className="mono-tabular">
            Etapa {step} de {TOTAL_STEPS}
          </span>
          <span aria-hidden="true">·</span>
          <span>100% offline · sem conta ou cadastro</span>
        </div>

        {step === 1 && (
          <div className="form-stack">
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <OrbitSigil size={60} simplified={config.appearance.silent} />
              <div>
                <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                  Conheça o Orbit Actions
                </h2>
                <p className="panel-desc">
                  Suas ações ao alcance imediato em um menu radial sólido que respeita sua memória
                  muscular.
                </p>
              </div>
            </div>

            <div className="notice">
              <span className="notice-title">Gratuito, local-first e privado</span>
              <span>
                O Orbit Actions funciona completamente offline no Windows, sem telemetria, sem
                assinaturas e sem monitorar suas teclas digitadas.
              </span>
            </div>

            <p className="panel-desc">
              As 8 posições padrão seguem uma organização horária fixa a partir de 12h (Copiar no
              topo, Colar na base, Desfazer à esquerda e Capturar à direita) para que você execute
              ações sem interromper o foco.
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                Aprenda a ativar o menu
              </h2>
              <p className="panel-desc">
                Duas formas rápidas de abrir o menu radial diretamente sob o cursor, mantendo seus
                gestos normais do Windows intactos.
              </p>
            </div>

            <div className="notice">
              <span className="notice-title">
                1. Segurar o botão direito por {config.activation.holdThresholdMs} ms
              </span>
              <span>
                Clique direito rápido abre o menu normal do Windows. Arrastar com o botão direito
                continua funcionando normalmente. Apenas segurar parado por{" "}
                {config.activation.holdThresholdMs} ms abre o anel.
              </span>
            </div>

            <div className="notice">
              <span className="notice-title">
                2. Atalho global{" "}
                <span className="mono-tabular">
                  {formatShortcutForDisplay(config.activation.globalShortcut)}
                </span>
              </span>
              <span>
                Também funciona pela bandeja do sistema. Para cancelar sem disparar nada, clique no
                centro seguro com Saturno ou pressione Esc.
              </span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                Experimente uma ação em ambiente seguro
              </h2>
              <p className="panel-desc">
                Passe o cursor ou use as setas do teclado para destacar um setor e clique para
                sentir o retorno visual.
              </p>
            </div>

            <div className="ring-canvas-well" style={{ padding: 12 }}>
              <RadialMenu
                variant="editor"
                silent={config.appearance.silent}
                theme={config.appearance.theme}
                showLabels={config.appearance.showLabels}
                opacity={config.appearance.opacity}
                openToken={0}
                slots={config.slots}
                slotCount={config.slotCount}
                selectedSlotIndex={sandboxIndex}
                onSelectSlot={(idx) => {
                  const slot = config.slots[idx];
                  if (slot) handleSandboxExecute(idx, slot);
                }}
                onCancel={() => {
                  setSandboxIndex(null);
                  setSandboxLog("Cancelado pelo centro seguro — nenhuma ação disparada.");
                }}
              />
            </div>

            {sandboxLog ? (
              <div className="notice notice--success" role="status" aria-live="polite">
                <span className="notice-title">Teste concluído</span>
                <span>{sandboxLog}</span>
              </div>
            ) : (
              <span className="field-hint">
                Clique em qualquer ação no anel acima ou no centro seguro para testar o feedback.
              </span>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                Personalize seu anel
              </h2>
              <p className="panel-desc">
                Tudo está pronto. Você pode ajustar ações, atalhos e aparência quando quiser — sem
                etapas obrigatórias.
              </p>
            </div>

            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  onNavigateSection("ring");
                  onClose(true);
                }}
              >
                Abrir Meu anel
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  onNavigateSection("activation");
                  onClose(true);
                }}
              >
                Ajustar Ativação
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  onNavigateSection("preferences");
                  onClose(true);
                }}
              >
                Explorar Lunar / Alchemy / Silent
              </button>
            </div>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn--ghost" onClick={() => onClose(false)}>
            Pular
          </button>

          <div className="ring-reorder-group">
            {step > 1 && (
              <button type="button" className="btn" onClick={() => setStep((s) => s - 1)}>
                Voltar
              </button>
            )}

            {step < TOTAL_STEPS ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setStep((s) => s + 1)}
              >
                Próximo
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onClose(true)}
              >
                Concluir
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
