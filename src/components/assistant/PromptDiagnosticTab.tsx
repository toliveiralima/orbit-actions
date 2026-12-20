import { useState } from "react";
import type {
  PromptBuilderState,
  PromptDiagnosticReport,
  PromptOutputFormat,
} from "../../core/promptEngine";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptDiagnosticTabProps {
  diagnostic: PromptDiagnosticReport;
  activePromptText: string;
  onApplyQuickFormat: (format: PromptOutputFormat) => void;
  onCopyText: (text: string, label?: string) => void;
  onFixItemInChat?: (field: keyof PromptBuilderState, label: string) => void;
  onBackToBuilder: () => void;
}

export function PromptDiagnosticTab({
  diagnostic,
  activePromptText,
  onApplyQuickFormat,
  onCopyText,
  onFixItemInChat,
  onBackToBuilder,
}: PromptDiagnosticTabProps) {
  const { l } = useLanguage();
  const [diagQuickFormat, setDiagQuickFormat] = useState<PromptOutputFormat>("lista");
  const [justCopied, setJustCopied] = useState(false);

  const quickFormats: readonly { id: PromptOutputFormat; label: string }[] = [
    { id: "lista", label: l("Lista", "List") },
    { id: "tabela", label: l("Tabela", "Table") },
    { id: "texto", label: l("Texto", "Text") },
    { id: "passo-a-passo", label: l("Passo a passo", "Step-by-step") },
    { id: "codigo", label: l("Código", "Code") },
  ];

  const handleCopy = () => {
    if (!activePromptText.trim()) return;
    onCopyText(activePromptText);
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), 1800);
  };

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Checklist estrutural do prompt", "Prompt structural checklist")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">{l("Revisar prompt", "Review prompt")}</h2>
            <p className="panel-desc">
              {l(
                "Verificação estrutural local baseada em boas práticas. Clique em qualquer item pendente para ajustar direto na conversa.",
                "Local rule-based structural check. Click any missing item to address it directly in chat.",
              )}
            </p>
          </div>
          <span
            className="mono-tabular"
            style={{ fontSize: 22, fontWeight: 700, color: "var(--orbit-accent)" }}
          >
            {diagnostic.completenessPercent}%
          </span>
        </div>

        <div className="sim-progress-track" aria-hidden="true">
          <div
            className="sim-progress-fill"
            style={{ width: `${diagnostic.completenessPercent}%` }}
          />
        </div>

        <div className="item-list">
          {diagnostic.items.map((item) => (
            <div key={item.id} className="diag-item">
              <span className={`diag-dot diag-dot--${item.status}`} aria-hidden="true">
                {item.status === "present" ? "✓" : item.status === "recommended" ? "!" : "·"}
              </span>
              <div className="item-row-copy" style={{ flex: 1 }}>
                <span className="item-row-title">{item.label}</span>
                <span className="item-row-sub" style={{ whiteSpace: "normal" }}>
                  {item.detail}
                </span>
              </div>
              {item.status !== "present" && item.quickFixField && onFixItemInChat && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ flexShrink: 0 }}
                  onClick={() => onFixItemInChat(item.quickFixField!, item.label)}
                >
                  {l("Corrigir na conversa", "Fix in chat")}
                </button>
              )}
            </div>
          ))}
        </div>

        <hr className="hairline-divider" style={{ margin: "6px 0" }} />

        <div className="field">
          <span className="field-label">
            {l("Como quer receber a resposta? (Ajuste rápido)", "How should the answer be formatted? (Quick fix)")}
          </span>
          <div className="segmented" role="group" aria-label={l("Escolher formato rápido", "Pick quick format")}>
            {quickFormats.map((f) => (
              <button
                key={f.id}
                type="button"
                className="segmented-btn"
                aria-pressed={diagQuickFormat === f.id}
                onClick={() => setDiagQuickFormat(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onApplyQuickFormat(diagQuickFormat)}
            >
              {l("Aplicar formato ao prompt", "Apply format to prompt")}
            </button>
          </div>
        </div>
      </section>

      <section className="panel form-stack" aria-label={l("Verificação de privacidade e prévia", "Privacy check & preview")}>
        <h2 className="panel-title">{l("Prévia revisada antes do envio", "Reviewed preview before sending")}</h2>
        {diagnostic.sensitiveWarnings.length > 0 ? (
          <div className="notice notice--warning">
            <span className="notice-title">
              {l("Dados potencialmente sensíveis encontrados", "Potentially sensitive data found")}
            </span>
            <span>
              {diagnostic.sensitiveWarnings
                .map((w) => `${w.label} (${w.sample})`)
                .join(" · ")}
            </span>
          </div>
        ) : (
          <div className="notice notice--success">
            <span className="notice-title">
              {l("Nenhum padrão sensível óbvio detectado", "No obvious sensitive patterns detected")}
            </span>
            <span>
              {l(
                "Ainda assim, revise o conteúdo antes de colar em ferramentas externas.",
                "Even so, review the content before pasting into external tools.",
              )}
            </span>
          </div>
        )}

        <div className="prompt-output-box">
          {activePromptText.trim()
            ? activePromptText
            : l(
                "Nenhum prompt montado ainda. Volte à Conversa e conte uma ideia solta para começar.",
                "No prompt assembled yet. Return to Chat and share a rough idea to start.",
              )}
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className="btn btn--primary"
            disabled={!activePromptText.trim()}
            onClick={handleCopy}
          >
            {justCopied
              ? l("Copiado ✓", "Copied ✓")
              : l("Copiar prompt revisado", "Copy reviewed prompt")}
          </button>
          <button type="button" className="btn" onClick={onBackToBuilder}>
            {l("Voltar à Conversa", "Back to Chat")}
          </button>
        </div>
      </section>
    </div>
  );
}
