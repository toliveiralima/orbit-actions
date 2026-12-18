import { ActionLibrary } from "./ActionLibrary";
import { getActionTypeLabel, validateActionConfig } from "../core/actionValidation";
import { createDefaultSlots } from "../core/configStore";
import { isNativeSupportedActionId } from "../core/platformAdapter";
import { getSlotClockLabel } from "../core/radialGeometry";
import type { ActionType, RingActionConfig, RingSlotCount } from "../core/types";
import { IconPicker } from "./IconPicker";

interface ActionInspectorProps {
  slot: RingActionConfig;
  slotIndex: number;
  slotCount: RingSlotCount;
  onChange: (updated: RingActionConfig) => void;
  onClearSlot: () => void;
  onRestoreSlotDefault: () => void;
}

const ACTION_TYPES: readonly ActionType[] = [
  "open-url",
  "keyboard-shortcut",
  "system-tool",
  "open-directory",
  "custom-command",
  "global-search",
  "empty",
];

const SYSTEM_TOOLS: readonly { value: string; label: string; hint: string }[] = [
  { value: "notepad", label: "Bloco de Notas (notepad.exe)", hint: "Abre uma nova nota rápida" },
  { value: "snipping-tool", label: "Ferramenta de Captura (ms-screenclip:)", hint: "Recorte de tela nativo" },
  { value: "file-explorer", label: "Explorador de Arquivos (explorer.exe)", hint: "Abre o gerenciador de arquivos" },
  { value: "calculator", label: "Calculadora (calc.exe)", hint: "Abre a calculadora do Windows" },
  { value: "task-manager", label: "Gerenciador de Tarefas (taskmgr.exe)", hint: "Acesso rápido a processos" },
];

function getDefaultTargetForType(type: ActionType): { target: string; hint: string } {
  switch (type) {
    case "open-url":
      return { target: "https://github.com/toliveiralima/orbit-actions", hint: "Abrir endereço no navegador" };
    case "keyboard-shortcut":
      return { target: "Ctrl+C", hint: "Enviar combinação de teclas" };
    case "system-tool":
      return { target: "notepad", hint: "Abrir utilitário do Windows" };
    case "open-directory":
      return { target: "%USERPROFILE%\\Downloads", hint: "Abrir pasta no Explorador" };
    case "custom-command":
      return { target: "", hint: "Executar aplicativo configurado" };
    case "global-search":
      return { target: "Janela ativa (Ctrl+F) ou Pesquisa do Windows", hint: "Localizar rapidamente" };
    case "empty":
      return { target: "", hint: "Clique para configurar" };
  }
}

export function ActionInspector({
  slot,
  slotIndex,
  slotCount,
  onChange,
  onClearSlot,
  onRestoreSlotDefault,
}: ActionInspectorProps) {
  const clockLabel = getSlotClockLabel(slotIndex, slotCount);
  const validation = validateActionConfig(slot);
  const defaults = createDefaultSlots();
  const hasBuiltInDefault = slotIndex < defaults.length;
  const isNativeAction = isNativeSupportedActionId(slot.nativeActionId);

  const labelIssue = validation.issues.find((i) => i.field === "label");
  const targetIssue = validation.issues.find((i) => i.field === "target");
  const parametersIssue = validation.issues.find((i) => i.field === "parameters");

  const handleTypeChange = (nextType: ActionType) => {
    if (nextType === "empty") {
      onClearSlot();
      return;
    }

    const template = getDefaultTargetForType(nextType);
    const wasEmpty = slot.type === "empty";
    onChange({
      ...slot,
      nativeActionId: undefined,
      type: nextType,
      label: wasEmpty ? getActionTypeLabel(nextType) : slot.label,
      hint: wasEmpty ? template.hint : slot.hint,
      icon: wasEmpty
        ? nextType === "open-url"
          ? "globe"
          : nextType === "custom-command"
            ? "terminal"
            : "bolt"
        : slot.icon,
      target: wasEmpty || !slot.target ? template.target : slot.target,
      parameters: "",
      restoreFocus: nextType === "keyboard-shortcut" || nextType === "global-search",
      enabled: true,
    });
  };

  return (
    <section className="panel" aria-label={`Editor da posição ${clockLabel}`}>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">
            Posição {slotIndex + 1} · {clockLabel}
          </h2>
          <p className="panel-desc">
            {isNativeAction
              ? "Ação padrão suportada nativamente pelo backend Rust."
              : slot.type === "empty"
                ? "Posição livre — escolha um tipo abaixo para atribuir uma ação."
                : "Configuração personalizada integrada à persistência e execução nativas no Windows."}
          </p>
        </div>

        <div className="ring-reorder-group">
          {hasBuiltInDefault && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onRestoreSlotDefault}
            >
              Padrão
            </button>
          )}
          {slot.type !== "empty" && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onClearSlot}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {!validation.valid && (
        <div className="notice notice--error" role="alert" style={{ marginBottom: 16 }}>
          <span className="notice-title">Ajuste necessário nesta ação</span>
          <span>
            {validation.issues[0]?.message} {validation.issues[0]?.suggestion}
          </span>
        </div>
      )}

      <div className="form-stack">
        <div className="field">
          <ActionLibrary slot={slot} position={slotIndex + 1} apply={onChange} />
          <label className="field-label" htmlFor="action-type-select">
            Tipo de ação
          </label>
          <select
            id="action-type-select"
            className="select"
            value={slot.type}
            onChange={(e) => handleTypeChange(e.target.value as ActionType)}
          >
            {ACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {getActionTypeLabel(type)}
              </option>
            ))}
          </select>
        </div>

        {slot.type !== "empty" && (
          <>
            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="action-label-input">
                  Nome exibido no anel
                </label>
                <input
                  id="action-label-input"
                  type="text"
                  className="input"
                  value={slot.label}
                  maxLength={32}
                  aria-invalid={Boolean(labelIssue)}
                  placeholder="Ex.: Copiar, Documentos"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      label: e.target.value,
                    })
                  }
                />
                {labelIssue ? (
                  <span className="field-error">{labelIssue.message}</span>
                ) : (
                  <span className="field-hint">Curto e claro (até 22 caracteres).</span>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="action-hint-input">
                  Contexto no centro
                </label>
                <input
                  id="action-hint-input"
                  type="text"
                  className="input"
                  value={slot.hint}
                  maxLength={44}
                  placeholder="Ex.: Ctrl + C na seleção"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      hint: e.target.value,
                    })
                  }
                />
                <span className="field-hint">Exibido abaixo do título ao destacar.</span>
              </div>
            </div>

            {/* Type-specific Target & Parameter fields */}
            {slot.type === "open-url" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  Endereço URL (ou "clipboard")
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input input--mono"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="https://github.com/toliveiralima/orbit-actions"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      nativeActionId: e.target.value.trim() === "clipboard" ? slot.nativeActionId : undefined,
                      target: e.target.value,
                    })
                  }
                />
                {targetIssue ? (
                  <span className="field-error">
                    {targetIssue.message} {targetIssue.suggestion}
                  </span>
                ) : (
                  <span className="field-hint">
                    Somente http://, https://, www. ou "clipboard" (valida esquema no backend).
                  </span>
                )}
              </div>
            )}

            {slot.type === "keyboard-shortcut" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  Combinação de teclas
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input input--mono"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="Ctrl+C"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      target: e.target.value,
                    })
                  }
                />
                {targetIssue ? (
                  <span className="field-error">{targetIssue.message}</span>
                ) : (
                  <span className="field-hint">
                    Enviada via Win32 SendInput após restaurar o foco da janela anterior.
                  </span>
                )}
              </div>
            )}

            {slot.type === "system-tool" && (
              <div className="field">
                <label className="field-label" htmlFor="action-tool-select">
                  Ferramenta do Windows
                </label>
                <select
                  id="action-tool-select"
                  className="select"
                  value={slot.target}
                  onChange={(e) => {
                    const tool = SYSTEM_TOOLS.find((t) => t.value === e.target.value);
                    onChange({
                      ...slot,
                      target: e.target.value,
                      hint: tool?.hint ?? slot.hint,
                    });
                  }}
                >
                  {SYSTEM_TOOLS.map((tool) => (
                    <option key={tool.value} value={tool.value}>
                      {tool.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {slot.type === "open-directory" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  Caminho da pasta
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input input--mono"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="%USERPROFILE%\\Downloads"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      target: e.target.value,
                    })
                  }
                />
                {targetIssue ? (
                  <span className="field-error">
                    {targetIssue.message} {targetIssue.suggestion}
                  </span>
                ) : (
                  <span className="field-hint">
                    Aceita variáveis de ambiente do usuário (ex.: %USERPROFILE%\Documentos).
                  </span>
                )}
              </div>
            )}

            {slot.type === "custom-command" && (
              <>
                <div className="notice notice--warning">
                  <span className="notice-title">Execução isolada no backend nativo</span>
                  <span>
                    Comandos personalizados são iniciados diretamente no Windows sem passar por
                    shell (cmd, powershell, pwsh, wscript, cscript e mshta são bloqueados); na
                    prévia web nunca são executados.
                  </span>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="action-target-input">
                    Executável (sem encadeamento de shell)
                  </label>
                  <input
                    id="action-target-input"
                    type="text"
                    className="input input--mono"
                    value={slot.target}
                    aria-invalid={Boolean(targetIssue)}
                    placeholder="C:\\Program Files\\Exemplo\\app.exe"
                    onChange={(e) =>
                      onChange({
                        ...slot,
                        nativeActionId: undefined,
                        target: e.target.value,
                      })
                    }
                  />
                  {targetIssue && (
                    <span className="field-error">
                      {targetIssue.message} {targetIssue.suggestion}
                    </span>
                  )}
                </div>
              </>
            )}

            {slot.type === "global-search" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  Escopo da pesquisa
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="Janela ativa (Ctrl+F) ou Pesquisa do Windows"
                  onChange={(e) =>
                    onChange({
                      ...slot,
                      target: e.target.value,
                    })
                  }
                />
                {targetIssue && <span className="field-error">{targetIssue.message}</span>}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="action-params-input">
                Parâmetros adicionais (opcional)
              </label>
              <input
                id="action-params-input"
                type="text"
                className="input input--mono"
                value={slot.parameters}
                aria-invalid={Boolean(parametersIssue)}
                placeholder={
                  slot.type === "open-url"
                    ? "fallback:https://www.google.com"
                    : "Argumentos separados ou metadado auxiliar"
                }
                onChange={(e) =>
                  onChange({
                    ...slot,
                    parameters: e.target.value,
                  })
                }
              />
              {parametersIssue && (
                <span className="field-error">
                  {parametersIssue.message} {parametersIssue.suggestion}
                </span>
              )}
            </div>

            {/* Searchable Local Icon Library + Custom Image Upload */}
            <IconPicker
              selectedIcon={slot.icon}
              customIconDataUrl={slot.customIconDataUrl}
              customIconName={slot.customIconName}
              onSelectBuiltIn={(iconId) =>
                onChange({
                  ...slot,
                  icon: iconId,
                  customIconDataUrl: undefined,
                  customIconName: undefined,
                })
              }
              onUploadCustomIcon={(dataUrl, fileName) =>
                onChange({
                  ...slot,
                  customIconDataUrl: dataUrl,
                  customIconName: fileName,
                })
              }
              onClearCustomIcon={() =>
                onChange({
                  ...slot,
                  customIconDataUrl: undefined,
                  customIconName: undefined,
                })
              }
            />

            <hr className="hairline-divider" />

            {/* Behavior Toggles */}
            <div>
              {(slot.type === "keyboard-shortcut" || slot.type === "global-search") && (
                <div className="toggle-row">
                  <div className="toggle-copy">
                    <span className="toggle-title">Restaurar foco da janela ativa</span>
                    <span className="toggle-desc">
                      Devolve o foco à janela anterior antes de enviar o atalho.
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={slot.restoreFocus}
                    aria-label="Restaurar foco da janela ativa"
                    className="switch"
                    onClick={() => onChange({ ...slot, restoreFocus: !slot.restoreFocus })}
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>
              )}

              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Confirmar antes de executar</span>
                  <span className="toggle-desc">
                    Solicita um segundo clique ou confirmação antes de disparar a ação.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slot.requireConfirmation}
                  aria-label="Confirmar antes de executar"
                  className="switch"
                  onClick={() =>
                    onChange({ ...slot, requireConfirmation: !slot.requireConfirmation })
                  }
                >
                  <span className="switch-thumb" />
                </button>
              </div>

              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Ação habilitada</span>
                  <span className="toggle-desc">
                    Quando desativada, a posição aparece como indisponível no anel.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slot.enabled}
                  aria-label="Ação habilitada"
                  className="switch"
                  onClick={() => onChange({ ...slot, enabled: !slot.enabled })}
                >
                  <span className="switch-thumb" />
                </button>
              </div>

              <div className="toggle-row">
                <div className="toggle-copy">
                  <span className="toggle-title">Bloquear posição contra acidentes</span>
                  <span className="toggle-desc">
                    Sinaliza a posição como protegida com borda e indicador visual dedicado.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(slot.locked)}
                  aria-label="Bloquear posição contra acidentes"
                  className="switch"
                  onClick={() => onChange({ ...slot, locked: !slot.locked })}
                >
                  <span className="switch-thumb" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
