import { useState } from "react";
import { ActionLibrary } from "./ActionLibrary";
import { getActionTypeLabel, validateActionConfig } from "../core/actionValidation";
import { createDefaultSlots } from "../core/configStore";
import { isNativeSupportedActionId } from "../core/platformAdapter";
import { getSlotClockLabel } from "../core/radialGeometry";
import type { ActionType, RingActionConfig, RingSlotCount } from "../core/types";
import { useLanguage } from "../locales/LanguageContext";
import { IconPicker } from "./IconPicker";
import { ShortcutRecorder } from "./ShortcutRecorder";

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

export function ActionInspector({
  slot,
  slotIndex,
  slotCount,
  onChange,
  onClearSlot,
  onRestoreSlotDefault,
}: ActionInspectorProps) {
  const { language, l } = useLanguage();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const clockLabel = getSlotClockLabel(slotIndex, slotCount);
  const validation = validateActionConfig(slot, language);
  const defaults = createDefaultSlots();
  const hasBuiltInDefault = slotIndex < defaults.length;
  const isNativeAction = isNativeSupportedActionId(slot.nativeActionId);

  const labelIssue = validation.issues.find((i) => i.field === "label");
  const targetIssue = validation.issues.find((i) => i.field === "target");
  const parametersIssue = validation.issues.find((i) => i.field === "parameters");

  const activeAdvancedTags = [
    slot.requireConfirmation ? l("Confirmar", "Confirm") : null,
    !slot.enabled ? l("Desativada", "Disabled") : null,
    slot.locked ? l("Bloqueada", "Locked") : null,
    slot.parameters.trim() ? l("Com parâmetros", "Has params") : null,
  ].filter(Boolean) as string[];

  const systemTools: readonly { value: string; label: string; hint: string }[] = [
    { value: "notepad", label: l("Bloco de Notas (notepad.exe)", "Notepad (notepad.exe)"), hint: l("Abre uma nova nota rápida", "Opens a quick note") },
    { value: "snipping-tool", label: l("Ferramenta de Captura (ms-screenclip:)", "Snipping Tool (ms-screenclip:)"), hint: l("Recorte de tela nativo", "Native screen snip") },
    { value: "file-explorer", label: l("Explorador de Arquivos (explorer.exe)", "File Explorer (explorer.exe)"), hint: l("Abre o gerenciador de arquivos", "Opens file manager") },
    { value: "calculator", label: l("Calculadora (calc.exe)", "Calculator (calc.exe)"), hint: l("Abre a calculadora do Windows", "Opens Windows Calculator") },
    { value: "task-manager", label: l("Gerenciador de Tarefas (taskmgr.exe)", "Task Manager (taskmgr.exe)"), hint: l("Acesso rápido a processos", "Quick access to processes") },
  ];

  const getDefaultTargetForType = (type: ActionType): { target: string; hint: string } => {
    switch (type) {
      case "open-url":
        return { target: "https://example.com", hint: l("Abrir endereço no navegador", "Open address in browser") };
      case "keyboard-shortcut":
        return { target: "Ctrl+C", hint: l("Enviar combinação de teclas", "Send key combination") };
      case "system-tool":
        return { target: "notepad", hint: l("Abrir utilitário do Windows", "Open Windows utility") };
      case "open-directory":
        return { target: "%USERPROFILE%\\Downloads", hint: l("Abrir pasta no Explorador", "Open folder in Explorer") };
      case "custom-command":
        return { target: "", hint: l("Executar aplicativo configurado", "Launch configured app") };
      case "global-search":
        return { target: l("Janela ativa (Ctrl+F) ou Pesquisa do Windows", "Active window (Ctrl+F) or Windows Search"), hint: l("Localizar rapidamente", "Find quickly") };
      case "empty":
        return { target: "", hint: l("Clique para configurar", "Click to configure") };
    }
  };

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
    <section className="panel" aria-label={l(`Editor da posição ${clockLabel}`, `Slot ${clockLabel} editor`)}>
      <div className="panel-header panel-header--inspector">
        <div className="inspector-header-copy">
          <h2 className="panel-title">
            {l("Posição", "Slot")} {slotIndex + 1} · {clockLabel}
          </h2>
          <p className="panel-desc">
            {isNativeAction
              ? l("Ação padrão suportada nativamente pelo backend Rust.", "Built-in action natively supported by the Rust backend.")
              : slot.type === "empty"
                ? l("Posição livre — escolha um tipo abaixo para atribuir uma ação.", "Empty slot — choose a type below to assign an action.")
                : l("Configuração personalizada integrada à persistência e execução nativas no Windows.", "Custom action integrated with native Windows persistence and execution.")}
          </p>
        </div>

        <div className="inspector-header-actions">
          {hasBuiltInDefault && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onRestoreSlotDefault}>
              {l("Padrão", "Default")}
            </button>
          )}
          {slot.type !== "empty" && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onClearSlot}>
              {l("Limpar", "Clear")}
            </button>
          )}
        </div>
      </div>

      {!validation.valid && (
        <div className="notice notice--error" role="alert" style={{ marginBottom: 16 }}>
          <span className="notice-title">{l("Ajuste necessário nesta ação", "Adjustment required for this action")}</span>
          <span>
            {validation.issues[0]?.message} {validation.issues[0]?.suggestion}
          </span>
        </div>
      )}

      <div className="form-stack">
        <div className="field">
          <ActionLibrary slot={slot} position={slotIndex + 1} apply={onChange} />
          <label className="field-label" htmlFor="action-type-select">
            {l("Tipo de ação", "Action type")}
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
            <div className="field">
              <label className="field-label" htmlFor="action-label-input">
                {l("Nome exibido no anel", "Ring display name")}
              </label>
              <input
                id="action-label-input"
                type="text"
                className="input"
                value={slot.label}
                maxLength={32}
                aria-invalid={Boolean(labelIssue)}
                placeholder={l("Ex.: Copiar, Documentos", "e.g., Copy, Documents")}
                onChange={(e) => onChange({ ...slot, label: e.target.value })}
              />
              {labelIssue ? (
                <span className="field-error">{labelIssue.message}</span>
              ) : (
                <span className="field-hint">{l("Curto e claro (até 22 caracteres).", "Short and clear (up to 22 characters).")}</span>
              )}
            </div>

            {slot.type === "open-url" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  {l('Endereço URL (ou "clipboard")', 'URL address (or "clipboard")')}
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input input--mono"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="https://example.com"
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
                    {l(
                      'Somente http://, https://, www. ou "clipboard" (valida esquema no backend).',
                      'Only http://, https://, www., or "clipboard" (scheme validated in backend).',
                    )}
                  </span>
                )}
              </div>
            )}

            {slot.type === "keyboard-shortcut" && (
              <div className="field">
                <label className="field-label" htmlFor="action-target-input">
                  {l("Combinação de teclas", "Key combination")}
                </label>
                <div className="inline-input-action">
                  <input
                    id="action-target-input"
                    type="text"
                    className="input input--mono"
                    value={slot.target}
                    aria-invalid={Boolean(targetIssue)}
                    placeholder="Ctrl+C"
                    onChange={(e) => onChange({ ...slot, target: e.target.value })}
                  />
                  <ShortcutRecorder
                    compact
                    value={slot.target}
                    onChange={(chord) => onChange({ ...slot, target: chord })}
                  />
                </div>
                {targetIssue ? (
                  <span className="field-error">{targetIssue.message}</span>
                ) : (
                  <span className="field-hint">
                    {l(
                      "Clique em Gravar e pressione as teclas ou edite diretamente.",
                      "Click Record and press your keys, or edit directly.",
                    )}
                  </span>
                )}
              </div>
            )}

            {slot.type === "system-tool" && (
              <div className="field">
                <label className="field-label" htmlFor="action-tool-select">
                  {l("Ferramenta do Windows", "Windows utility")}
                </label>
                <select
                  id="action-tool-select"
                  className="select"
                  value={slot.target}
                  onChange={(e) => {
                    const tool = systemTools.find((t) => t.value === e.target.value);
                    onChange({
                      ...slot,
                      target: e.target.value,
                      hint: tool?.hint ?? slot.hint,
                    });
                  }}
                >
                  {systemTools.map((tool) => (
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
                  {l("Caminho da pasta", "Folder path")}
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input input--mono"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder="%USERPROFILE%\\Downloads"
                  onChange={(e) => onChange({ ...slot, target: e.target.value })}
                />
                {targetIssue ? (
                  <span className="field-error">
                    {targetIssue.message} {targetIssue.suggestion}
                  </span>
                ) : (
                  <span className="field-hint">
                    {l(
                      "Aceita variáveis de ambiente do usuário (ex.: %USERPROFILE%\\Documentos).",
                      "Supports user environment variables (e.g., %USERPROFILE%\\Documents).",
                    )}
                  </span>
                )}
              </div>
            )}

            {slot.type === "custom-command" && (
              <>
                <div className="notice notice--warning">
                  <span className="notice-title">{l("Execução isolada no backend nativo", "Isolated native execution")}</span>
                  <span>
                    {l(
                      "Comandos personalizados são iniciados diretamente no Windows sem passar por shell (cmd, powershell, pwsh, wscript, cscript e mshta são bloqueados); na prévia web nunca são executados.",
                      "Custom commands launch directly on Windows without a shell (cmd, powershell, pwsh, wscript, cscript, and mshta are blocked); never executed in web preview.",
                    )}
                  </span>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="action-target-input">
                    {l("Executável (sem encadeamento de shell)", "Executable (no shell chaining)")}
                  </label>
                  <input
                    id="action-target-input"
                    type="text"
                    className="input input--mono"
                    value={slot.target}
                    aria-invalid={Boolean(targetIssue)}
                    placeholder="C:\\Program Files\\Example\\app.exe"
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
                  {l("Escopo da pesquisa", "Search scope")}
                </label>
                <input
                  id="action-target-input"
                  type="text"
                  className="input"
                  value={slot.target}
                  aria-invalid={Boolean(targetIssue)}
                  placeholder={l("Janela ativa (Ctrl+F) ou Pesquisa do Windows", "Active window (Ctrl+F) or Windows Search")}
                  onChange={(e) => onChange({ ...slot, target: e.target.value })}
                />
                {targetIssue && <span className="field-error">{targetIssue.message}</span>}
              </div>
            )}

            <IconPicker
              compact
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

            <div className="inspector-disclosure">
              <button
                type="button"
                className="disclosure-trigger"
                aria-expanded={advancedOpen || Boolean(parametersIssue)}
                onClick={() => setAdvancedOpen((open) => !open)}
              >
                <span className="disclosure-title">
                  {l("Opções avançadas", "Advanced options")}
                </span>
                <span className="disclosure-meta">
                  {activeAdvancedTags.length > 0 && (
                    <span>{activeAdvancedTags.join(" · ")}</span>
                  )}
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{
                      transform:
                        advancedOpen || Boolean(parametersIssue)
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                      transition: "transform 160ms var(--ease-orbital)",
                    }}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </span>
              </button>

              {(advancedOpen || Boolean(parametersIssue)) && (
                <div className="disclosure-body">
                  <div className="field">
                    <label className="field-label" htmlFor="action-hint-input">
                      {l("Contexto no centro", "Center hint")}
                    </label>
                    <input
                      id="action-hint-input"
                      type="text"
                      className="input"
                      value={slot.hint}
                      maxLength={44}
                      placeholder={l("Ex.: Ctrl + C na seleção", "e.g., Ctrl + C on selection")}
                      onChange={(e) => onChange({ ...slot, hint: e.target.value })}
                    />
                    <span className="field-hint">
                      {l("Exibido abaixo do título ao destacar.", "Shown below the title when hovered.")}
                    </span>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="action-params-input">
                      {l("Parâmetros adicionais (opcional)", "Additional parameters (optional)")}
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
                          : l("Argumentos separados ou metadado auxiliar", "Separate arguments or helper metadata")
                      }
                      onChange={(e) => onChange({ ...slot, parameters: e.target.value })}
                    />
                    {parametersIssue && (
                      <span className="field-error">
                        {parametersIssue.message} {parametersIssue.suggestion}
                      </span>
                    )}
                  </div>

                  <div>
                    {(slot.type === "keyboard-shortcut" || slot.type === "global-search") && (
                      <div className="toggle-row">
                        <div className="toggle-copy">
                          <span className="toggle-title">
                            {l("Restaurar foco da janela ativa", "Restore active window focus")}
                          </span>
                          <span className="toggle-desc">
                            {l(
                              "Devolve o foco à janela anterior antes de enviar o atalho.",
                              "Returns focus to the previous window before sending the shortcut.",
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={slot.restoreFocus}
                          aria-label={l("Restaurar foco da janela ativa", "Restore active window focus")}
                          className="switch"
                          onClick={() => onChange({ ...slot, restoreFocus: !slot.restoreFocus })}
                        >
                          <span className="switch-thumb" />
                        </button>
                      </div>
                    )}

                    <div className="toggle-row">
                      <div className="toggle-copy">
                        <span className="toggle-title">
                          {l("Confirmar antes de executar", "Confirm before running")}
                        </span>
                        <span className="toggle-desc">
                          {l(
                            "Solicita um segundo clique ou confirmação antes de disparar a ação.",
                            "Requires a second click or confirmation before triggering the action.",
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={slot.requireConfirmation}
                        aria-label={l("Confirmar antes de executar", "Confirm before running")}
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
                        <span className="toggle-title">{l("Ação habilitada", "Action enabled")}</span>
                        <span className="toggle-desc">
                          {l(
                            "Quando desativada, a posição aparece como indisponível no anel.",
                            "When disabled, the slot appears unavailable on the ring.",
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={slot.enabled}
                        aria-label={l("Ação habilitada", "Action enabled")}
                        className="switch"
                        onClick={() => onChange({ ...slot, enabled: !slot.enabled })}
                      >
                        <span className="switch-thumb" />
                      </button>
                    </div>

                    <div className="toggle-row">
                      <div className="toggle-copy">
                        <span className="toggle-title">
                          {l("Bloquear posição contra acidentes", "Lock slot against accidental edits")}
                        </span>
                        <span className="toggle-desc">
                          {l(
                            "Sinaliza a posição como protegida com borda e indicador visual dedicado.",
                            "Marks the slot as protected with a dedicated border and visual badge.",
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(slot.locked)}
                        aria-label={l("Bloquear posição contra acidentes", "Lock slot against accidental edits")}
                        className="switch"
                        onClick={() => onChange({ ...slot, locked: !slot.locked })}
                      >
                        <span className="switch-thumb" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
