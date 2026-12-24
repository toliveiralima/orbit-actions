import { useState } from "react";
import { formatShortcutForDisplay } from "../core/actionValidation";
import type {
  ActivationMethod,
  OrbitConfigV1,
  RingActionConfig,
  SettingsSection,
} from "../core/types";
import { useLanguage } from "../locales/LanguageContext";
import { SaturnusMark } from "./SaturnusLogo";
import { RadialMenu } from "./RadialMenu";

interface OnboardingFlowProps {
  config: OrbitConfigV1;
  activeProfileId?: string;
  onSelectInitialProfile?: (profileId: string) => void;
  onSelectActivationMethod?: (method: ActivationMethod) => void;
  onClose: (completed: boolean) => void;
  onNavigateSection: (section: SettingsSection) => void;
}

const TOTAL_STEPS = 4;

const STARTER_USE_CASES: readonly {
  id: string;
  titlePt: string;
  titleEn: string;
  descPt: string;
  descEn: string;
  slots: number;
}[] = [
  {
    id: "global",
    titlePt: "Uso geral",
    titleEn: "General use",
    descPt: "Copiar, colar, capturar, busca e atalhos essenciais.",
    descEn: "Copy, paste, screenshot, search, and core shortcuts.",
    slots: 8,
  },
  {
    id: "dev",
    titlePt: "Desenvolvimento",
    titleEn: "Development",
    descPt: "Paleta de comandos, terminal, busca global e salvar.",
    descEn: "Command palette, terminal, workspace search, and save.",
    slots: 8,
  },
  {
    id: "browsers",
    titlePt: "Navegadores",
    titleEn: "Browsers",
    descPt: "Nova aba, reabrir aba fechada, favoritos e navegação.",
    descEn: "New tab, reopen closed tab, bookmarks, and navigation.",
    slots: 6,
  },
  {
    id: "studies",
    titlePt: "Estudos",
    titleEn: "Studies",
    descPt: "Notas rápidas, resumos no Assistente e captura de trechos.",
    descEn: "Quick notes, Assistant summaries, and screen clipping.",
    slots: 6,
  },
  {
    id: "design",
    titlePt: "Design",
    titleEn: "Design",
    descPt: "Captura de região, desfazer, duplicar e referências.",
    descEn: "Region capture, undo, duplicate, and reference links.",
    slots: 8,
  },
  {
    id: "meetings",
    titlePt: "Reuniões",
    titleEn: "Meetings",
    descPt: "Ata rápida, captura e controle de áudio em 4 posições.",
    descEn: "Quick minutes, capture, and audio control in 4 slots.",
    slots: 4,
  },
];

export function OnboardingFlow({
  config,
  activeProfileId,
  onSelectInitialProfile,
  onSelectActivationMethod,
  onClose,
  onNavigateSection,
}: OnboardingFlowProps) {
  const { l } = useLanguage();
  const [step, setStep] = useState(1);
  const [chosenUse, setChosenUse] = useState(activeProfileId || "global");
  const [chosenMethod, setChosenMethod] = useState<ActivationMethod>(config.activation.method);
  const [sandboxIndex, setSandboxIndex] = useState<number | null>(null);
  const [sandboxLog, setSandboxLog] = useState<string | null>(null);

  const handleSandboxExecute = (index: number, action?: RingActionConfig) => {
    setSandboxIndex(index);
    setSandboxLog(
      l(
        `Ação "${action?.label ?? "Selecionada"}" testada em ambiente seguro. Nenhum comando real foi disparado.`,
        `Action "${action?.label ?? "Selected"}" tested safely. No real system command was triggered.`,
      ),
    );
  };

  const chosenItem = STARTER_USE_CASES.find((item) => item.id === chosenUse) ?? STARTER_USE_CASES[0];

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <div
          className="onboarding-steps-bar"
          aria-label={l(`Etapa ${step} de ${TOTAL_STEPS}`, `Step ${step} of ${TOTAL_STEPS}`)}
        >
          {[1, 2, 3, 4].map((index) => (
            <div key={index} className="onboarding-step-line" data-done={index <= step} />
          ))}
        </div>

        <div className="meta-inline">
          <span className="mono-tabular">
            {l(`Etapa ${step} de ${TOTAL_STEPS}`, `Step ${step} of ${TOTAL_STEPS}`)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {l(
              "100% offline · gratuito · sem conta",
              "100% offline · free · no account required",
            )}
          </span>
        </div>

        {step === 1 && (
          <div className="form-stack" style={{ alignItems: "center", textAlign: "center" }}>
            <SaturnusMark size={68} decorative />
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 22 }}>
                {l("Experimente o Saturnus Actio", "Try Saturnus Actio")}
              </h2>
              <p className="panel-desc">
                {l(
                  "Suas ações. Ao seu alcance. Acesse ações, atalhos, prompts e automações em qualquer lugar do Windows sem tirar a mão do fluxo.",
                  "Your actions. Within reach. Access actions, shortcuts, prompts, and automations anywhere on Windows without breaking focus.",
                )}
              </p>
            </div>

            <div className="ring-reorder-group" style={{ justifyContent: "center" }}>
              <span className="orbit-kbd">Ctrl</span>
              <span>+</span>
              <span className="orbit-kbd">Alt</span>
              <span>+</span>
              <span className="orbit-kbd">{l("Espaço", "Space")}</span>
            </div>

            <div className="notice" style={{ width: "100%", textAlign: "left" }}>
              <span className="notice-title">
                {l("Privacidade e leveza de verdade", "Real privacy and lightweight design")}
              </span>
              <span>
                {l(
                  "Open source (Apache-2.0), sem telemetria, sem assinatura e sem keylogger. Tudo fica salvo localmente no seu computador.",
                  "Open source (Apache-2.0), zero telemetry, zero subscriptions, and zero keylogging. Everything stays local on your computer.",
                )}
              </span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                {l("Escolha seu uso principal", "Choose your primary workflow")}
              </h2>
              <p className="panel-desc">
                {l(
                  "Aplicamos esse perfil imediatamente no seu anel — você pode trocar ou personalizar depois em Meus anéis.",
                  "This profile is applied immediately to your active ring — you can switch or customize it anytime in My Rings.",
                )}
              </p>
            </div>

            <div className="ai-dest-grid">
              {STARTER_USE_CASES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ai-dest-card"
                  aria-pressed={chosenUse === item.id}
                  onClick={() => {
                    setChosenUse(item.id);
                    onSelectInitialProfile?.(item.id);
                  }}
                >
                  <span className="item-row-title">
                    {l(item.titlePt, item.titleEn)} · {item.slots}
                  </span>
                  <span className="item-row-sub" style={{ whiteSpace: "normal" }}>
                    {l(item.descPt, item.descEn)}
                  </span>
                </button>
              ))}
            </div>

            <div className="notice notice--success" role="status">
              <span className="notice-title">
                {l("Perfil aplicado ao anel ativo", "Profile applied to active ring")}
              </span>
              <span>
                {l(
                  `${chosenItem.titlePt} (${config.slotCount} posições prontas para testar na etapa 4).`,
                  `${chosenItem.titleEn} (${config.slotCount} slots ready to test in step 4).`,
                )}
              </span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                {l("Escolha como abrir o menu radial", "Choose how to open the radial menu")}
              </h2>
              <p className="panel-desc">
                {l(
                  "Mantenha seus cliques normais do Windows intactos e abra o anel apenas quando quiser.",
                  "Keep normal Windows clicks intact and summon the ring only when you want it.",
                )}
              </p>
            </div>

            <div className="item-list">
              {(
                [
                  [
                    "both",
                    l("Mouse + Teclado (Recomendado)", "Mouse + Keyboard (Recommended)"),
                    l(
                      `Segurar botão direito por ${config.activation.holdThresholdMs} ms ou pressionar ${formatShortcutForDisplay(config.activation.globalShortcut)}.`,
                      `Hold right button for ${config.activation.holdThresholdMs} ms or press ${formatShortcutForDisplay(config.activation.globalShortcut)}.`,
                    ),
                  ],
                  [
                    "mouse",
                    l("Somente mouse", "Mouse only"),
                    l(
                      `Segurar botão direito parado por ${config.activation.holdThresholdMs} ms (tolerância de ${config.activation.dragTolerancePx} px).`,
                      `Hold right button steady for ${config.activation.holdThresholdMs} ms (${config.activation.dragTolerancePx} px tolerance).`,
                    ),
                  ],
                  [
                    "keyboard",
                    l("Somente atalho de teclado", "Keyboard shortcut only"),
                    l(
                      `Abre sob o cursor com ${formatShortcutForDisplay(config.activation.globalShortcut)} sem interceptar mouse.`,
                      `Opens at cursor with ${formatShortcutForDisplay(config.activation.globalShortcut)} without mouse interception.`,
                    ),
                  ],
                ] as readonly [ActivationMethod, string, string][]
              ).map(([method, title, desc]) => (
                <button
                  key={method}
                  type="button"
                  className="item-row"
                  data-active={chosenMethod === method}
                  style={{ cursor: "pointer", textAlign: "left" }}
                  onClick={() => {
                    setChosenMethod(method);
                    onSelectActivationMethod?.(method);
                  }}
                >
                  <div className="item-row-copy">
                    <span className="item-row-title">{title}</span>
                    <span className="item-row-sub" style={{ whiteSpace: "normal" }}>
                      {desc}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="form-stack">
            <div>
              <h2 className="panel-title" id="onboarding-title" style={{ fontSize: 20 }}>
                {l("Teste o menu radial em ambiente seguro", "Test the radial menu in a safe sandbox")}
              </h2>
              <p className="panel-desc">
                {l(
                  "Clique em qualquer setor ou no centro seguro (Saturno) para sentir a resposta imediata.",
                  "Click any sector or the Saturn safe center to feel the immediate response.",
                )}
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
                  setSandboxLog(
                    l(
                      "Cancelado pelo centro seguro — nenhuma ação disparada.",
                      "Cancelled via safe center — no action triggered.",
                    ),
                  );
                }}
              />
            </div>

            {sandboxLog && (
              <div className="notice notice--success" role="status" aria-live="polite">
                <span className="notice-title">{l("Teste concluído", "Test completed")}</span>
                <span>{sandboxLog}</span>
              </div>
            )}

            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  onNavigateSection("ring");
                  onClose(true);
                }}
              >
                {l("Ir para Meus anéis", "Go to My Rings")}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  onNavigateSection("assistant");
                  onClose(true);
                }}
              >
                {l("Explorar Assistente", "Explore Assistant")}
              </button>
            </div>
          </div>
        )}

        <div className="modal-footer">
          <button type="button" className="btn btn--ghost" onClick={() => onClose(false)}>
            {l("Pular", "Skip")}
          </button>

          <div className="ring-reorder-group">
            {step > 1 && (
              <button type="button" className="btn" onClick={() => setStep((s) => s - 1)}>
                {l("Voltar", "Back")}
              </button>
            )}
            {step < TOTAL_STEPS ? (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setStep((s) => s + 1)}
              >
                {step === 1 ? l("Testar agora", "Try now") : l("Próximo", "Next")}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onClose(true)}
              >
                {l("Concluir", "Finish")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
