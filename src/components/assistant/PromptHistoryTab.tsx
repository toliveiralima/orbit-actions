import { useState } from "react";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptHistoryTabProps {
  workspace: OrbitWorkspaceState;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onReusePrompt: (content: string) => void;
  onCopyText: (content: string, label?: string) => void;
}

export function PromptHistoryTab({
  workspace,
  onUpdateWorkspace,
  onReusePrompt,
  onCopyText,
}: PromptHistoryTabProps) {
  const { l } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const isPrivate = workspace.privacy.privateMode;
  const isEnabled = workspace.privacy.savePromptHistory && !isPrivate;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleHistory = normalizedQuery
    ? workspace.promptHistory.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.content.toLowerCase().includes(normalizedQuery),
      )
    : workspace.promptHistory;

  return (
    <section className="panel form-stack" aria-label={l("Histórico local de prompts", "Local prompt history")}>
      <div className="panel-header" style={{ marginBottom: 4 }}>
        <div>
          <h2 className="panel-title">
            {l(
              `Histórico local (${workspace.promptHistory.length})`,
              `Local history (${workspace.promptHistory.length})`,
            )}
          </h2>
          <p className="panel-desc">
            {l(
              "O histórico começa vazio e só registra prompts quando você ativa explicitamente o salvamento em Privacidade.",
              "History starts empty and only records prompts when you explicitly enable saving in Privacy.",
            )}
          </p>
        </div>
        {workspace.promptHistory.length > 0 && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() =>
              onUpdateWorkspace(
                { ...workspace, promptHistory: [] },
                l("Histórico de prompts limpo.", "Prompt history cleared."),
              )
            }
          >
            {l("Limpar histórico", "Clear history")}
          </button>
        )}
      </div>

      {isPrivate && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">
            {l("Modo privado ativo (Saturnus Private)", "Private mode active (Saturnus Private)")}
          </span>
          <span>
            {l(
              "Nenhum novo prompt é gravado enquanto o Modo privado estiver ligado.",
              "No new prompts are recorded while Private Mode is enabled.",
            )}
          </span>
        </div>
      )}

      {!isPrivate && !workspace.privacy.savePromptHistory && (
        <div className="notice">
          <span className="notice-title">
            {l("Salvamento de histórico desligado (padrão)", "History saving is off (default)")}
          </span>
          <span>
            {l(
              "Você pode ativar o histórico local opcional a qualquer momento em Configurações → Privacidade.",
              "You can enable optional local history anytime in Settings → Privacy.",
            )}
          </span>
          <div style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() =>
                onUpdateWorkspace(
                  {
                    ...workspace,
                    privacy: { ...workspace.privacy, savePromptHistory: true },
                  },
                  l("Histórico local de prompts ativado.", "Local prompt history enabled."),
                )
              }
            >
              {l("Ativar histórico local agora", "Enable local history now")}
            </button>
          </div>
        </div>
      )}

      {workspace.promptHistory.length >= 2 && (
        <input
          id="prompt-history-tab-field-1"
          type="search"
          className="input"
          aria-label={l("Filtrar histórico", "Filter history")}
          placeholder={l("Buscar no histórico...", "Search history...")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      )}

      {workspace.promptHistory.length === 0 ? (
        <div className="notice">
          <span className="notice-title">
            {isEnabled
              ? l("Nenhum prompt copiado nesta sessão", "No prompts copied in this session")
              : l("Histórico vazio", "History is empty")}
          </span>
          <span>
            {l(
              "Quando o histórico estiver ativo, cada prompt copiado aparecerá aqui para reutilização rápida.",
              "When history is active, each copied prompt will appear here for quick reuse.",
            )}
          </span>
        </div>
      ) : visibleHistory.length === 0 ? (
        <div className="notice">
          <span className="notice-title">{l("Nenhum resultado no histórico", "No history matches")}</span>
          <span>{l("Tente outro termo de busca.", "Try a different search term.")}</span>
        </div>
      ) : (
        <div className="item-list">
          {visibleHistory.map((item) => (
            <div key={item.id} className="item-row">
              <div className="item-row-copy" style={{ flex: 1 }}>
                <span className="item-row-title">
                  {item.title}{" "}
                  <span className="mono-tabular" style={{ fontSize: 11, color: "var(--orbit-secondary)" }}>
                    · {item.createdAt}
                  </span>
                </span>
                <span className="item-row-sub">
                  {item.content.slice(0, 120)}
                  {item.content.length > 120 ? "…" : ""}
                </span>
              </div>
              <div className="item-row-actions">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => onReusePrompt(item.content)}
                >
                  {l("Abrir no criador", "Open in builder")}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    onCopyText(item.content, l("Prompt do histórico copiado.", "History prompt copied."))
                  }
                >
                  {l("Copiar", "Copy")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
