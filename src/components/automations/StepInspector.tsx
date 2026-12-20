import {
  AUTOMATION_STEP_META,
  type AutomationStep,
  type AutomationStepType,
} from "../../core/workspaceStore";
import { isStepConfigured } from "../../data/automationTemplates";
import { useLanguage } from "../../locales/LanguageContext";

const STEP_TYPES = Object.keys(AUTOMATION_STEP_META) as AutomationStepType[];

const KNOWN_FOLDERS: readonly { labelPt: string; labelEn: string; value: string }[] = [
  { labelPt: "Documentos", labelEn: "Documents", value: "%USERPROFILE%\\Documents" },
  { labelPt: "Downloads", labelEn: "Downloads", value: "%USERPROFILE%\\Downloads" },
  { labelPt: "Área de Trabalho", labelEn: "Desktop", value: "%USERPROFILE%\\Desktop" },
  { labelPt: "Imagens", labelEn: "Pictures", value: "%USERPROFILE%\\Pictures" },
];

interface StepInspectorProps {
  step: AutomationStep;
  stepIndex: number;
  onChange: (updated: AutomationStep) => void;
  onClose: () => void;
}

export function StepInspector({ step, stepIndex, onChange, onClose }: StepInspectorProps) {
  const { language, l } = useLanguage();
  const meta = AUTOMATION_STEP_META[step.type];
  const configured = isStepConfigured(step);

  const targetFieldLabel = (() => {
    switch (step.type) {
      case "open-app":
        return l("Aplicativo (executável ou caminho)", "Application (executable or path)");
      case "open-folder":
        return l("Pasta de destino", "Target folder");
      case "open-file":
        return l("Arquivo de destino", "Target file");
      case "open-url":
        return l("Endereço URL (HTTP/HTTPS)", "URL address (HTTP/HTTPS)");
      case "run-shortcut":
        return l("Atalho de teclado", "Keyboard shortcut");
      default:
        return l("Destino / Valor", "Target / Value");
    }
  })();

  return (
    <aside
      className="panel form-stack auto-inspector-panel"
      aria-label={l(`Inspetor da etapa ${stepIndex + 1}`, `Step ${stepIndex + 1} inspector`)}
    >
      <div className="panel-header" style={{ marginBottom: 4 }}>
        <div>
          <h2 className="panel-title">
            {l(`Etapa ${stepIndex + 1}`, `Step ${stepIndex + 1}`)}
          </h2>
          <p className="panel-desc">
            {configured
              ? l("Pronta para simulação e execução.", "Ready for simulation and execution.")
              : l("Configuração necessária antes de executar.", "Configuration required before running.")}
          </p>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onClose}
          aria-label={l("Fechar inspetor da etapa", "Close step inspector")}
        >
          ✕
        </button>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="step-insp-type">
          {l("Tipo de etapa", "Step type")}
        </label>
        <select
          id="step-insp-type"
          className="select"
          value={step.type}
          onChange={(e) => {
            const nextType = e.target.value as AutomationStepType;
            const nextMeta = AUTOMATION_STEP_META[nextType];
            onChange({
              ...step,
              type: nextType,
              label: language === "en-US" ? nextMeta.labelEn : nextMeta.label,
            });
          }}
        >
          {STEP_TYPES.map((st) => (
            <option key={st} value={st}>
              {language === "en-US" ? AUTOMATION_STEP_META[st].labelEn : AUTOMATION_STEP_META[st].label}
            </option>
          ))}
        </select>
        <span className="field-hint">
          {language === "en-US" ? meta.safeNoteEn : meta.safeNote}
        </span>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="step-insp-name">
          {l("Nome da etapa", "Step name")}
        </label>
        <input
          id="step-insp-name"
          className="input"
          value={step.label}
          onChange={(e) => onChange({ ...step, label: e.target.value })}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="step-insp-target">
          {targetFieldLabel}
        </label>
        <input
          id="step-insp-target"
          className="input input--mono"
          placeholder={language === "en-US" ? meta.placeholderEn : meta.placeholder}
          value={step.target}
          onChange={(e) => onChange({ ...step, target: e.target.value })}
        />
        {step.type === "open-folder" && (
          <div className="ring-reorder-group" style={{ marginTop: 6 }}>
            {KNOWN_FOLDERS.map((folder) => (
              <button
                key={folder.value}
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onChange({ ...step, target: folder.value })}
              >
                {language === "en-US" ? folder.labelEn : folder.labelPt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="step-insp-params">
          {l("Parâmetros opcionais", "Optional parameters")}
        </label>
        <input
          id="step-insp-params"
          className="input input--mono"
          placeholder={l("Argumentos seguros (sem operadores de shell)", "Safe arguments (no shell operators)")}
          value={step.parameters}
          onChange={(e) => onChange({ ...step, parameters: e.target.value })}
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="step-insp-cond">
          {l("Condição (opcional)", "Condition (optional)")}
        </label>
        <input
          id="step-insp-cond"
          className="input"
          placeholder={l("Ex.: somente se janela não estiver aberta", "e.g., only if window is not already open")}
          value={step.condition ?? ""}
          onChange={(e) => onChange({ ...step, condition: e.target.value })}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="step-insp-timeout">
            {l("Tempo máximo (ms)", "Timeout (ms)")}
          </label>
          <input
            id="step-insp-timeout"
            type="number"
            min={500}
            max={30000}
            step={500}
            className="input input--mono"
            value={step.timeoutMs}
            onChange={(e) =>
              onChange({
                ...step,
                timeoutMs: Math.max(500, Math.min(30000, Number(e.target.value) || 3000)),
              })
            }
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="step-insp-fail">
            {l("Em caso de falha", "On failure")}
          </label>
          <select
            id="step-insp-fail"
            className="select"
            value={step.onFailure ?? "stop"}
            onChange={(e) =>
              onChange({
                ...step,
                onFailure: e.target.value as "stop" | "continue" | "ask",
              })
            }
          >
            <option value="stop">{l("Interromper fluxo", "Stop flow")}</option>
            <option value="continue">{l("Continuar", "Continue")}</option>
            <option value="ask">{l("Perguntar ao usuário", "Ask user")}</option>
          </select>
        </div>
      </div>

      <div className="toggle-row" style={{ paddingBottom: 0 }}>
        <div className="toggle-copy">
          <span className="toggle-title" id="step-inspector-toggle-1">
            {l("Pedir confirmação antes desta etapa", "Ask confirmation before this step")}
          </span>
        </div>
        <button
          type="button"
          role="switch"
            aria-labelledby="step-inspector-toggle-1"
          className="switch"
          aria-checked={Boolean(step.requireConfirmation)}
          onClick={() =>
            onChange({ ...step, requireConfirmation: !step.requireConfirmation })
          }
        >
          <span className="switch-thumb" />
        </button>
      </div>
    </aside>
  );
}
