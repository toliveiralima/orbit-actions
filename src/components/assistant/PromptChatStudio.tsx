import { useEffect, useRef, useState } from "react";
import {
  COACH_STARTER_IDEAS,
  type CoachMessage,
  type CoachSuggestion,
} from "../../core/promptCoach";
import type {
  PromptDiagnosticReport,
  SensitiveDataWarning,
} from "../../core/promptEngine";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { PROMPT_CATEGORIES, type PromptCategory } from "../../data/promptTemplates";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptChatDestination {
  id: string;
  name: string;
}

interface PromptChatStudioProps {
  workspace: OrbitWorkspaceState;
  messages: CoachMessage[];
  activePromptText: string;
  hasManualEdit: boolean;
  promptVersionNumber: number;
  promptStats: { chars: number; words: number; estimatedTokens: number };
  diagnostic: PromptDiagnosticReport;
  sensitiveWarnings: SensitiveDataWarning[];
  destinations: readonly PromptChatDestination[];
  selectedDestinationId: string;
  selectedDestinationName: string;
  canUndo: boolean;
  canRedo: boolean;
  previousPromptText: string | null;
  outputInEnglish: boolean;
  composerSeed?: { id: number; text: string } | null;
  onSelectDestinationId: (id: string) => void;
  onSendMessage: (message: string, clickedSuggestion?: CoachSuggestion) => void;
  onResetConversation: () => void;
  onUndoLastChange: () => void;
  onRedoLastChange: () => void;
  onSetEditedOutput: (text: string) => void;
  onRestoreGenerated: () => void;
  onCopyText: (text: string, label?: string) => void;
  onOpenInAiBrowser: (text: string) => void;
  onSaveAsTemplate: (name: string, category: PromptCategory) => void;
  onExportPrompt: (format: "md" | "txt") => void;
  onOpenFormMode: () => void;
  onOpenDiagnostic: () => void;
}

export function PromptChatStudio({
  workspace,
  messages,
  activePromptText,
  hasManualEdit,
  promptVersionNumber,
  promptStats,
  diagnostic,
  sensitiveWarnings,
  destinations,
  selectedDestinationId,
  selectedDestinationName,
  canUndo,
  canRedo,
  previousPromptText,
  outputInEnglish,
  composerSeed,
  onSelectDestinationId,
  onSendMessage,
  onResetConversation,
  onUndoLastChange,
  onRedoLastChange,
  onSetEditedOutput,
  onRestoreGenerated,
  onCopyText,
  onOpenInAiBrowser,
  onSaveAsTemplate,
  onExportPrompt,
  onOpenFormMode,
  onOpenDiagnostic,
}: PromptChatStudioProps) {
  const { l } = useLanguage();
  const [draft, setDraft] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [forceEditorOpen, setForceEditorOpen] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState<PromptCategory>("Produtividade");
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  useEffect(() => {
    if (composerSeed && composerSeed.text) {
      setDraft(composerSeed.text);
      window.setTimeout(() => {
        inputRef.current?.focus();
        const len = composerSeed.text.length;
        inputRef.current?.setSelectionRange(len, len);
      }, 40);
    }
  }, [composerSeed]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (messages.length === 0 && !activePromptText.trim()) {
      setShowSaveForm(false);
      setShowCompare(false);
    }
  }, [messages.length, activePromptText]);

  const handleSubmit = () => {
    const clean = draft.trim();
    if (!clean) return;
    setDraft("");
    onSendMessage(clean);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopyPrompt = () => {
    if (!activePromptText.trim()) return;
    onCopyText(activePromptText);
    setJustCopied(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setJustCopied(false), 1800);
  };

  const handleAttachSnippet = async () => {
    try {
      const clip = await navigator.clipboard?.readText();
      if (clip && clip.trim()) {
        setDraft((prev) => (prev.trim() ? `${prev.trim()}\n\n${clip.trim()}` : clip.trim()));
        inputRef.current?.focus();
        return;
      }
    } catch {
      // Clipboard read may require permission; fall back gracefully to focused input
    }
    setDraft((prev) =>
      prev.trim()
        ? prev
        : l("Contexto / trecho de referência:\n", "Reference context / snippet:\n"),
    );
    inputRef.current?.focus();
  };

  const handleOpenManualDraft = () => {
    setForceEditorOpen(true);
    window.setTimeout(() => editorRef.current?.focus(), 40);
  };

  const handleConfirmSaveTemplate = () => {
    if (!activePromptText.trim()) return;
    onSaveAsTemplate(tplName.trim(), tplCategory);
    setTplName("");
    setShowSaveForm(false);
  };

  const latestAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  })();

  const hasPromptContent = activePromptText.trim().length > 0;
  const showEditor = hasPromptContent || forceEditorOpen;

  const quickPolishItems: readonly { id: string; label: string; suggestion: CoachSuggestion }[] = [
    {
      id: "qp-short",
      label: l("Mais curto", "Shorter"),
      suggestion: {
        id: "qp-short",
        label: l("Mais curto", "Shorter"),
        message: l(
          "Deixar o prompt mais curto, direto e sem rodeios",
          "Make the prompt shorter, direct, and free of filler",
        ),
        patch: { tone: "direto" },
        appendConstraint: l(
          "Manter resposta curta, objetiva e sem rodeios",
          "Keep the answer concise, objective, and free of filler",
        ),
      },
    },
    {
      id: "qp-variations",
      label: l("3 variações", "3 variations"),
      suggestion: {
        id: "qp-variations",
        label: l("3 variações", "3 variations"),
        message: l(
          "Pedir 3 variações com abordagens diferentes para comparar",
          "Ask for 3 distinct variations to compare and pick from",
        ),
        appendCriteria: l(
          "Apresentar 3 variações diferentes para comparar e escolher a melhor",
          "Present 3 distinct variations so I can compare and pick the best fit",
        ),
      },
    },
    {
      id: "qp-ask-first",
      label: l("Perguntar antes", "Ask first"),
      suggestion: {
        id: "qp-ask-first",
        label: l("Perguntar antes", "Ask first"),
        message: l(
          "Pedir para a IA fazer até 3 perguntas rápidas antes se faltar algum detalhe",
          "Ask up to 3 quick clarifying questions first if critical details are missing",
        ),
        appendCriteria: l(
          "Se faltar alguma informação crítica, faça até 3 perguntas curtas antes de entregar a resposta final",
          "If critical context is missing, ask up to 3 short clarifying questions before writing the final answer",
        ),
      },
    },
    {
      id: "qp-reasoning",
      label: l("Passo a passo", "Step by step"),
      suggestion: {
        id: "qp-reasoning",
        label: l("Passo a passo", "Step by step"),
        message: l(
          "Pedir raciocínio explicado etapa por etapa antes da conclusão",
          "Ask for step-by-step reasoning before the final answer",
        ),
        appendCriteria: l(
          "Explique o raciocínio etapa por etapa antes da conclusão final",
          "Explain the reasoning step by step before giving the final answer",
        ),
      },
    },
    {
      id: "qp-lang",
      label: outputInEnglish ? l("Em português", "Default language") : l("Em inglês", "In English"),
      suggestion: {
        id: "qp-lang",
        label: outputInEnglish ? l("Em português", "Default language") : l("Em inglês", "In English"),
        message: outputInEnglish
          ? l("Voltar a pedir a resposta em português", "Switch back to requesting the answer in the default language")
          : l("Pedir a resposta final em inglês natural", "Request the final answer in natural English"),
        patch: { outputInEnglish: !outputInEnglish },
      },
    },
  ];

  const engineSubtitle = l(
    "100% local e gratuito · sem chave de API",
    "100% local & free · no API key required",
  );

  const anatomySteps = [
    {
      num: "01",
      title: l("Papel e especialidade", "Role & expertise"),
      desc: l(
        "Define quem a IA deve assumir com base no assunto da sua mensagem.",
        "Assigns the right specialist perspective based on your topic.",
      ),
    },
    {
      num: "02",
      title: l("Objetivo e público-alvo", "Clear goal & audience"),
      desc: l(
        "Transforma uma ideia solta em um pedido claro, sem ambiguidade.",
        "Turns rough thoughts into a crisp, unambiguous request.",
      ),
    },
    {
      num: "03",
      title: l("Boas práticas do tema", "Domain guidelines"),
      desc: l(
        "Inclui critérios práticos (ex.: assunto de e-mail, casos de borda ou prós e contras).",
        "Adds practical quality criteria (subject lines, edge cases, trade-offs).",
      ),
    },
    {
      num: "04",
      title: l("Formato, tom e limites", "Format, tone & guardrails"),
      desc: l(
        "Controla estrutura da resposta, tamanho, idioma e o que evitar.",
        "Controls output structure, length, language, and what to avoid.",
      ),
    },
  ];

  return (
    <div className="assistant-chat-studio">
      {/* Left pane: Editorial local conversational Prompt Architect */}
      <section
        className="panel assistant-chat-pane"
        aria-label={l("Conversa com o Assistente de Prompts", "Conversation with Prompt Assistant")}
      >
        <div className="assistant-pane-header">
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 className="panel-title">{l("Conversar para criar prompt", "Chat to craft your prompt")}</h2>
            <div className="meta-inline">
              <span>{engineSubtitle}</span>
            </div>
          </div>

          <div className="assistant-pane-header-actions">
            {messages.length > 0 && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setForceEditorOpen(false);
                  setShowCompare(false);
                  onResetConversation();
                }}
              >
                {l("Nova conversa", "New chat")}
              </button>
            )}
          </div>
        </div>

        <div className="assistant-chat-thread" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="assistant-chat-welcome">
              <h3 className="assistant-welcome-title">
                {l(
                  "Conte uma ideia solta — eu estruturo um prompt pronto para qualquer IA.",
                  "Share a rough idea — I will craft a ready prompt for any AI.",
                )}
              </h3>
              <p className="panel-desc" style={{ maxWidth: "60ch" }}>
                {l(
                  "Escreva do seu jeito. A cada mensagem eu atualizo o prompt ao lado e sugiro próximos ajustes sem custo e sem sair do seu computador.",
                  "Write naturally. After each message I update the prompt on the right and suggest next refinements locally with zero API keys.",
                )}
              </p>

              <div className="coach-starter-section">
                <span className="field-label">
                  {l("Comece com um exemplo rápido", "Start with a quick example")}
                </span>
                <div className="coach-starter-grid">
                  {COACH_STARTER_IDEAS.map((item) => {
                    const prompt = l(item.promptPt, item.promptEn);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="coach-starter-btn"
                        onClick={() => onSendMessage(prompt)}
                      >
                        <span className="coach-starter-kicker">{l(item.categoryPt, item.categoryEn)}</span>
                        <span className="coach-starter-title">{l(item.labelPt, item.labelEn)}</span>
                        <span className="coach-starter-preview">{prompt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="coach-message-list">
              {messages.map((msg, idx) => {
                const isLatestAssistant = idx === latestAssistantIndex;
                return (
                  <article
                    key={msg.id}
                    className={`coach-msg coach-msg--${msg.role}`}
                  >
                    <div className="coach-msg-meta">
                      <span className="coach-msg-author">
                        {msg.role === "user"
                          ? l("Você", "You")
                          : l("Saturnus Assistant", "Saturnus Assistant")}
                      </span>
                      {msg.timestamp && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="mono-tabular">{msg.timestamp}</span>
                        </>
                      )}
                    </div>

                    <p className="coach-msg-body">{msg.content}</p>

                    {msg.changes && msg.changes.length > 0 && (
                      <div className="coach-msg-changes">
                        <span>{l("Atualizado:", "Updated:")}</span>
                        <span>{msg.changes.join(" · ")}</span>
                      </div>
                    )}

                    {isLatestAssistant && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="coach-suggestions-block">
                        <span className="coach-suggestions-label">
                          {l("Próximos ajustes sugeridos:", "Suggested next refinements:")}
                        </span>
                        <div className="coach-suggestions-row">
                          {msg.suggestions.map((sug) => (
                            <button
                              key={sug.id}
                              type="button"
                              className="coach-suggestion-btn"
                              onClick={() => onSendMessage(sug.message, sug)}
                            >
                              + {sug.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              <div ref={threadEndRef} />
            </div>
          )}
        </div>

        <form
          className="assistant-chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <label className="sr-only-input" htmlFor="orbit-coach-input">
            {l("Digite sua ideia ou peça um ajuste no prompt", "Type your idea or ask to refine the prompt")}
          </label>
          <textarea
            ref={inputRef}
            id="orbit-coach-input"
            className="coach-composer-input"
            rows={2}
            placeholder={
              messages.length === 0
                ? l(
                    "Descreva sua ideia aqui (ex.: 'preciso responder um cliente sobre atraso com educação')...",
                    "Describe your idea here (e.g., 'I need to reply politely to a client about a delay')...",
                  )
                : l(
                    "Peça ajustes ('mais curto', 'em tabela', '3 variações') ou cole um trecho de texto/código...",
                    "Ask for tweaks ('shorter', 'as a table', '3 variations') or paste text/code...",
                  )
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="coach-composer-footer">
            <div className="coach-composer-tools">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => void handleAttachSnippet()}
              >
                {l("Colar trecho", "Paste snippet")}
              </button>
              <span className="coach-composer-hint">
                {l("Enter envia · Shift+Enter quebra linha", "Enter sends · Shift+Enter new line")}
              </span>
            </div>
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={!draft.trim()}
            >
              {l("Enviar", "Send")}
            </button>
          </div>
        </form>
      </section>

      {/* Right pane: Live Ready-to-Use Prompt Companion */}
      <section
        className="panel assistant-preview-pane"
        aria-label={l("Prompt pronto e ações", "Ready prompt and actions")}
      >
        <div
          className="assistant-pane-header"
          style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}
        >
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
            <h2 className="panel-title">{l("Prompt pronto", "Ready prompt")}</h2>
            <div className="meta-inline mono-tabular" style={{ whiteSpace: "nowrap", marginTop: 0 }}>
              {promptVersionNumber > 0 ? (
                <>
                  <span>v{promptVersionNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {promptStats.words} {l("pal.", "w")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>~{promptStats.estimatedTokens} tok</span>
                </>
              ) : (
                <span>{l("Aguardando sua ideia", "Waiting for your idea")}</span>
              )}
            </div>
          </div>

          <div
            className="assistant-pane-header-actions"
            style={{ justifyContent: "flex-start", gap: 4, flexWrap: "wrap" }}
          >
            {canUndo && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ padding: "0 8px", height: 28 }}
                onClick={onUndoLastChange}
              >
                {l("Desfazer", "Undo")}
              </button>
            )}
            {canRedo && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ padding: "0 8px", height: 28 }}
                onClick={onRedoLastChange}
              >
                {l("Refazer", "Redo")}
              </button>
            )}
            {previousPromptText && hasPromptContent && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ padding: "0 8px", height: 28 }}
                aria-pressed={showCompare}
                aria-label={l("Comparar com versão anterior", "Compare with previous version")}
                onClick={() => setShowCompare((prev) => !prev)}
              >
                {showCompare ? l("Fechar diff", "Hide diff") : l("Comparar", "Compare")}
              </button>
            )}
            {hasPromptContent && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ padding: "0 8px", height: 28 }}
                aria-expanded={showSaveForm}
                onClick={() => setShowSaveForm((prev) => !prev)}
              >
                {l("Salvar", "Save")}
              </button>
            )}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ padding: "0 8px", height: 28, marginLeft: "auto" }}
              onClick={onOpenFormMode}
            >
              {l("Campos", "Fields")}
            </button>
          </div>
        </div>

        {workspace.privacy.privateMode && (
          <div className="notice notice--warning" role="status">
            <span className="notice-title">{l("Modo privado ativo", "Private mode active")}</span>
            <span>
              {l(
                "O assistente continua funcionando 100% offline, enquanto histórico local e abertura externa ficam pausados.",
                "The assistant keeps working 100% offline, while local history and external launch stay paused.",
              )}
            </span>
          </div>
        )}

        {sensitiveWarnings.length > 0 && (
          <div className="notice notice--warning" role="alert">
            <span className="notice-title">
              {l("Possíveis dados sensíveis detectados", "Possible sensitive data detected")}
            </span>
            <span>
              {sensitiveWarnings.map((w) => `${w.label} (${w.sample})`).join(" · ")}.{" "}
              {l("Revise antes de colar em serviços externos.", "Review before pasting externally.")}
            </span>
          </div>
        )}

        {/* Structural completeness hairline strip (zero-pill inline status) */}
        {hasPromptContent && (
          <div className="coach-structure-strip">
            <div className="coach-structure-head">
              <div className="coach-structure-items">
                {diagnostic.items.slice(0, 5).map((item, index) => {
                  const shortLabelMap: Record<string, string> = {
                    objective: l("Objetivo", "Goal"),
                    context: l("Contexto", "Context"),
                    audience: l("Público", "Audience"),
                    format: l("Formato", "Format"),
                    constraints: l("Limites", "Limits"),
                  };
                  const shortLabel = shortLabelMap[item.id] ?? item.label;
                  return (
                    <span key={item.id} className="coach-structure-item">
                      {index > 0 && <span aria-hidden="true">·</span>}
                      <span className={`coach-structure-state coach-structure-state--${item.status}`}>
                        {item.status === "present" ? "✓" : item.status === "recommended" ? "!" : "·"}{" "}
                        {shortLabel}
                      </span>
                    </span>
                  );
                })}
              </div>
              <button
                type="button"
                className="coach-structure-link mono-tabular"
                onClick={onOpenDiagnostic}
              >
                {diagnostic.completenessPercent}% · {l("Revisar", "Review")}
              </button>
            </div>
            <div className="coach-structure-track" aria-hidden="true">
              <div
                className="coach-structure-fill"
                style={{ width: `${diagnostic.completenessPercent}%` }}
              />
            </div>
          </div>
        )}

        {showEditor ? (
          <>
            {hasManualEdit && (
              <div className="coach-manual-bar">
                <span>{l("Editado manualmente", "Manually edited")}</span>
                <button
                  type="button"
                  className="coach-structure-link"
                  onClick={onRestoreGenerated}
                >
                  {l("Restaurar versão gerada", "Restore generated version")}
                </button>
              </div>
            )}

            {showCompare && previousPromptText && (
              <div className="notice" role="region" aria-label={l("Comparação com versão anterior", "Previous version comparison")}>
                <span className="notice-title">
                  {l("Versão anterior", "Previous version")} → {l("Atual", "Current")} (v{promptVersionNumber})
                </span>
                <pre
                  style={{
                    margin: "6px 0 0",
                    fontSize: 12,
                    lineHeight: 1.45,
                    whiteSpace: "pre-wrap",
                    maxHeight: 140,
                    overflowY: "auto",
                    color: "var(--orbit-secondary)",
                    fontFamily: "var(--orbit-font-mono)",
                  }}
                >
                  {previousPromptText}
                </pre>
              </div>
            )}

            <textarea
              id="prompt-chat-studio-field-1"
              ref={editorRef}
              aria-label={l("Prompt pronto editável", "Editable ready prompt")}
              className="prompt-output-box prompt-output-box--studio"
              placeholder={l(
                "Cole aqui um prompt existente para revisar ou comece a conversar ao lado...",
                "Paste an existing prompt here to refine or start chatting on the left...",
              )}
              value={activePromptText}
              onChange={(e) => onSetEditedOutput(e.target.value)}
            />
          </>
        ) : (
          <div className="coach-anatomy-empty">
            <div className="coach-anatomy-header">
              <span className="field-label">
                {l("Como seu prompt será estruturado", "How your prompt is structured")}
              </span>
              <p className="panel-desc" style={{ marginTop: 2 }}>
                {l(
                  "Ao enviar uma ideia à esquerda, o Saturnus monta automaticamente estes 4 blocos prontos para editar e copiar:",
                  "When you send an idea on the left, Saturnus automatically builds these 4 ready-to-edit sections:",
                )}
              </p>
            </div>

            <ol className="coach-anatomy-list">
              {anatomySteps.map((step) => (
                <li key={step.num} className="coach-anatomy-item">
                  <span className="coach-anatomy-num mono-tabular">{step.num}</span>
                  <div className="coach-anatomy-copy">
                    <span className="coach-anatomy-title">{step.title}</span>
                    <span className="coach-anatomy-desc">{step.desc}</span>
                  </div>
                </li>
              ))}
            </ol>

            <div className="coach-anatomy-footer">
              <button
                type="button"
                className="btn btn--sm"
                onClick={handleOpenManualDraft}
              >
                {l("Já tenho um rascunho para colar", "I already have a draft to paste")}
              </button>
            </div>
          </div>
        )}

        {hasPromptContent && (
          <div className="coach-polish-row" role="group" aria-label={l("Ajustes rápidos do prompt", "Quick prompt refinements")}>
            {quickPolishItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onSendMessage(item.suggestion.message, item.suggestion)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="assistant-preview-actions">
          <button
            type="button"
            className="btn btn--primary"
            disabled={!hasPromptContent}
            onClick={handleCopyPrompt}
          >
            {justCopied ? l("Copiado ✓", "Copied ✓") : l("Copiar prompt", "Copy prompt")}
          </button>

          <select
            id="prompt-chat-studio-field-2"
            className="select"
            aria-label={l("IA de destino gratuita", "Free AI destination")}
            value={selectedDestinationId}
            onChange={(e) => onSelectDestinationId(e.target.value)}
          >
            {destinations.map((dest) => (
              <option key={dest.id} value={dest.id}>
                {dest.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn"
            disabled={!hasPromptContent || workspace.privacy.privateMode}
            onClick={() => onOpenInAiBrowser(activePromptText)}
          >
            {l(`Abrir em ${selectedDestinationName}`, `Open in ${selectedDestinationName}`)}
          </button>
        </div>

        {showSaveForm && hasPromptContent && (
          <div className="coach-save-box">
            <input
              id="prompt-chat-studio-field-3"
              className="input"
              aria-label={l("Nome do modelo salvo", "Saved template name")}
              placeholder={l("Nome do modelo local...", "Local template name...")}
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
            />
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <select
                id="prompt-chat-studio-field-4"
                className="select"
                aria-label={l("Categoria do modelo", "Template category")}
                style={{ flex: 1 }}
                value={tplCategory}
                onChange={(e) => setTplCategory(e.target.value as PromptCategory)}
              >
                {PROMPT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={handleConfirmSaveTemplate}
              >
                {l("Confirmar", "Save")}
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", paddingTop: 4 }}>
              <span className="field-hint" style={{ marginRight: "auto" }}>
                {l("Exportar arquivo local:", "Export local file:")}
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onExportPrompt("md")}
              >
                .md
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onExportPrompt("txt")}
              >
                .txt
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
