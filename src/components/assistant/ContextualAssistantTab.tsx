import { useMemo, useState } from "react";
import { evaluateOrbitContext, type ContextContentKind } from "../../core/orbitContext";
import {
  CONTEXTUAL_ASSISTANT_SLOTS,
  buildContextualAssistantInstruction,
  type ContextualAssistantActionId,
} from "../../core/promptEngine";
import { polarToCartesian } from "../../core/radialGeometry";
import { evaluateSafeMath } from "../../core/safeCalc";
import { useLanguage } from "../../locales/LanguageContext";

interface ContextualAssistantTabProps {
  selectedDestinationName: string;
  activeProfileName?: string;
  privateMode?: boolean;
  onCopyText: (text: string, label?: string) => void;
  onOpenInAiBrowser: (text: string) => void;
  onEditInBuilder: (text: string) => void;
  onOpenTemplates: () => void;
}

const CONTENT_KIND_LABELS: Record<ContextContentKind, { pt: string; en: string }> = {
  empty: { pt: "Aguardando conteúdo", en: "Waiting for content" },
  link: { pt: "Link (URL)", en: "Link (URL)" },
  number: { pt: "Número / cálculo", en: "Number / calculation" },
  file: { pt: "Arquivo", en: "File" },
  folder: { pt: "Pasta", en: "Folder" },
  code: { pt: "Código", en: "Code" },
  text: { pt: "Texto", en: "Text" },
};

export function ContextualAssistantTab({
  selectedDestinationName,
  activeProfileName = "Geral",
  privateMode = false,
  onCopyText,
  onOpenInAiBrowser,
  onEditInBuilder,
  onOpenTemplates,
}: ContextualAssistantTabProps) {
  const { l } = useLanguage();
  const [contextualAction, setContextualAction] =
    useState<ContextualAssistantActionId>("improve-prompt");
  const [userSuppliedText, setUserSuppliedText] = useState("");
  const [includeExplicitSelection, setIncludeExplicitSelection] = useState(true);

  const contextEvaluation = useMemo(
    () => evaluateOrbitContext(includeExplicitSelection ? userSuppliedText : ""),
    [includeExplicitSelection, userSuppliedText],
  );

  const contextualInstruction = useMemo(
    () => buildContextualAssistantInstruction(contextualAction, userSuppliedText),
    [contextualAction, userSuppliedText],
  );

  const kindMeta = CONTENT_KIND_LABELS[contextEvaluation.kind];

  return (
    <div className="split-grid">
      <section
        className="panel form-stack"
        aria-label={l("Saturnus Context e anel de 8 ações", "Saturnus Context and 8-action ring")}
      >
        <div>
          <h2 className="panel-title">{l("Saturnus Context (Ações sob demanda)", "Saturnus Context (On-demand actions)")}</h2>
          <p className="panel-desc">
            {l(
              "Reconhece contexto em 4 níveis progressivos sem monitorar sua tela nem ler a área de transferência em segundo plano.",
              "Recognizes context across 4 progressive levels without screen monitoring or background clipboard reading.",
            )}
          </p>
        </div>

        <div className="notice">
          <span className="notice-title">
            {l("Níveis ativos", "Active levels")}:{" "}
            {l("1. App ativo", "1. Active app")} · {l("2. Perfil", "2. Profile")} ({activeProfileName}) ·{" "}
            {l("3. Tipo de conteúdo", "3. Content type")} ({l(kindMeta.pt, kindMeta.en)}) ·{" "}
            {l("4. Seleção explícita", "4. Explicit selection")}
          </span>
          <span>
            {l(
              "Nenhum conteúdo sai do dispositivo automaticamente. Cole abaixo um trecho apenas quando quiser testar sugestões.",
              "No content ever leaves your device automatically. Paste a snippet below only when you want to test suggestions.",
            )}
          </span>
        </div>

        <div className="contextual-ring-wrap" role="group" aria-label={l("Setores do anel contextual", "Contextual ring sectors")}>
          {CONTEXTUAL_ASSISTANT_SLOTS.map((slot) => {
            const pos = polarToCartesian(155, 155, 112, slot.angleDeg);
            return (
              <button
                key={slot.id}
                type="button"
                className="contextual-ring-sector"
                aria-pressed={contextualAction === slot.id}
                style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
                onClick={() => {
                  if (slot.id === "library") {
                    onOpenTemplates();
                  } else {
                    setContextualAction(slot.id);
                  }
                }}
              >
                <span>{slot.label}</span>
              </button>
            );
          })}

          <div className="contextual-ring-center">
            <span>{l("Contexto", "Context")}</span>
            <span className="mono-tabular" style={{ fontSize: 10, color: "var(--orbit-secondary)" }}>
              {l(kindMeta.pt, kindMeta.en)}
            </span>
          </div>
        </div>

        <div className="field">
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <label className="field-label" htmlFor="ctx-selected-text">
              {l("Conteúdo fornecido por você (opcional)", "User-supplied content (optional)")}
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--orbit-secondary)" }}>
              <input
                id="contextual-assistant-tab-field-1"
                type="checkbox"
                checked={includeExplicitSelection}
                onChange={(e) => setIncludeExplicitSelection(e.target.checked)}
              />
              {l("Classificar automaticamente", "Classify automatically")}
            </label>
          </div>
          <textarea
            id="ctx-selected-text"
            className="textarea"
            placeholder={l(
              "Cole texto, código, link (https://example.com), número (240*15%) ou caminho de pasta...",
              "Paste text, code, link (https://example.com), number (240*15%), or folder path...",
            )}
            value={userSuppliedText}
            onChange={(e) => setUserSuppliedText(e.target.value)}
          />
        </div>

        {contextEvaluation.suggestions.length > 0 && (
          <div className="form-stack" style={{ gap: 8 }}>
            <span className="field-label">
              {l("Ações seguras sugeridas pelo Saturnus Context", "Safe actions suggested by Saturnus Context")}
            </span>
            <div className="ring-reorder-group">
              {contextEvaluation.suggestions.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    if (sug.actionKind === "prompt" && (sug.promptPrefixPt || sug.promptPrefixEn)) {
                      const prefix = l(sug.promptPrefixPt ?? "", sug.promptPrefixEn ?? "");
                      onEditInBuilder(`${prefix}\n\n${userSuppliedText.trim()}`);
                    } else if (sug.actionKind === "calculate") {
                      const calc = evaluateSafeMath(userSuppliedText.trim());
                      if (calc.ok) {
                        onCopyText(
                          calc.formatted,
                          l(`Resultado ${calc.formatted} copiado.`, `Result ${calc.formatted} copied.`),
                        );
                      } else {
                        onCopyText(
                          userSuppliedText.trim(),
                          l("Conteúdo copiado.", "Content copied."),
                        );
                      }
                    } else {
                      onCopyText(
                        userSuppliedText.trim(),
                        l(`${sug.labelPt} copiado.`, `${sug.labelEn} copied.`),
                      );
                    }
                  }}
                >
                  {l(sug.labelPt, sug.labelEn)}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section
        className="panel form-stack"
        aria-label={l("Instrução preparada pelo menu contextual", "Prepared contextual instruction")}
      >
        <div>
          <h2 className="panel-title">
            {l("Instrução determinística preparada", "Prepared deterministic instruction")}
          </h2>
          <p className="panel-desc">
            {CONTEXTUAL_ASSISTANT_SLOTS.find((s) => s.id === contextualAction)?.description}{" "}
            {l(
              "Montagem local sem API paga: revise antes de colar no destino desejado.",
              "Local assembly without paid APIs: review before pasting into your destination.",
            )}
          </p>
        </div>

        <div className="prompt-output-box" role="region" aria-label={l("Prévia da instrução", "Instruction preview")}>
          {userSuppliedText.trim()
            ? contextualInstruction
            : l(
                "Cole um trecho no campo ao lado para gerar a instrução contextual pronta para copiar.",
                "Paste a snippet on the left to generate a ready-to-copy contextual instruction.",
              )}
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className="btn btn--primary"
            disabled={!userSuppliedText.trim()}
            onClick={() =>
              onCopyText(
                contextualInstruction,
                l("Instrução contextual copiada.", "Contextual instruction copied."),
              )
            }
          >
            {l("Copiar instrução", "Copy instruction")}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!userSuppliedText.trim() || privateMode}
            onClick={() => onOpenInAiBrowser(contextualInstruction)}
          >
            {l(`Copiar e abrir ${selectedDestinationName}`, `Copy & open ${selectedDestinationName}`)}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={!userSuppliedText.trim()}
            onClick={() => onEditInBuilder(contextualInstruction)}
          >
            {l("Refinar na Conversa", "Refine in Chat")}
          </button>
        </div>
      </section>
    </div>
  );
}
