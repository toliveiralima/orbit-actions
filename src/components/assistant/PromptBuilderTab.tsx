import { useState } from "react";
import type {
  PromptBuilderMode,
  PromptBuilderState,
  PromptDiagnosticReport,
  PromptOutputFormat,
  PromptStyleTone,
  SensitiveDataWarning,
} from "../../core/promptEngine";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { PROMPT_CATEGORIES, type PromptCategory } from "../../data/promptTemplates";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptBuilderTabProps {
  workspace: OrbitWorkspaceState;
  builder: PromptBuilderState;
  activePromptText: string;
  promptStats: { chars: number; words: number; estimatedTokens: number };
  diagnostic: PromptDiagnosticReport;
  sensitiveWarnings: SensitiveDataWarning[];
  compareBefore: string | null;
  selectedDestinationName: string;
  onUpdateBuilder: (updater: (prev: PromptBuilderState) => PromptBuilderState) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onSetEditedOutput: (text: string) => void;
  onClearCompare: () => void;
  onCopyText: (text: string, label?: string) => void;
  onImproveStructure: () => void;
  onOpenInAiBrowser: (text: string) => void;
  onOpenDiagnostic: () => void;
  onNavigateAutomations?: () => void;
}

interface QuickIntent {
  id: string;
  labelPt: string;
  labelEn: string;
  patch: Partial<PromptBuilderState>;
  action?: "improve" | "automation";
}

const QUICK_INTENTS: readonly QuickIntent[] = [
  {
    id: "create-prompt",
    labelPt: "Criar prompt",
    labelEn: "Create prompt",
    patch: { mode: "guided", format: "passo-a-passo", tone: "direto" },
  },
  {
    id: "improve-structure",
    labelPt: "Melhorar estrutura",
    labelEn: "Improve structure",
    patch: { mode: "guided" },
    action: "improve",
  },
  {
    id: "rewrite",
    labelPt: "Reescrever",
    labelEn: "Rewrite",
    patch: {
      mode: "quick",
      objective: "Reescrever o texto a seguir com mais clareza e fluidez, preservando o sentido original",
      format: "texto",
      tone: "direto",
    },
  },
  {
    id: "translate",
    labelPt: "Traduzir",
    labelEn: "Translate",
    patch: {
      mode: "quick",
      objective: "Traduzir o texto a seguir com naturalidade preservando termos técnicos",
      format: "texto",
      outputInEnglish: true,
    },
  },
  {
    id: "summarize",
    labelPt: "Resumir",
    labelEn: "Summarize",
    patch: {
      mode: "quick",
      objective: "Resumir os pontos principais e ações pendentes do conteúdo fornecido",
      format: "lista",
      tone: "executivo",
    },
  },
  {
    id: "explain",
    labelPt: "Explicar",
    labelEn: "Explain",
    patch: {
      mode: "guided",
      objective: "Explicar o tema de forma clara, com analogia prática e resumo final",
      format: "passo-a-passo",
      tone: "didatico",
    },
  },
  {
    id: "code",
    labelPt: "Programar",
    labelEn: "Code",
    patch: {
      mode: "advanced",
      role: "Engenheiro de software",
      objective: "Implementar e revisar uma solução limpa, testável e sem dependências desnecessárias",
      format: "codigo",
      tone: "tecnico",
    },
  },
  {
    id: "email",
    labelPt: "Preparar e-mail",
    labelEn: "Draft e-mail",
    patch: {
      mode: "guided",
      objective: "Redigir um e-mail objetivo com assunto, contexto curto e próximo passo claro",
      format: "texto",
      tone: "executivo",
    },
  },
  {
    id: "report",
    labelPt: "Criar relatório",
    labelEn: "Create report",
    patch: {
      mode: "guided",
      objective: "Estruturar um relatório claro com resumo, indicadores principais e recomendações",
      format: "markdown",
      tone: "executivo",
    },
  },
  {
    id: "image-prompt",
    labelPt: "Criar imagem por prompt",
    labelEn: "Image prompt",
    patch: {
      mode: "guided",
      objective: "Descrever uma cena visual com sujeito principal, iluminação, composição e estilo",
      format: "texto",
      tone: "criativo",
    },
  },
  {
    id: "create-automation",
    labelPt: "Criar automação",
    labelEn: "Create automation",
    patch: {},
    action: "automation",
  },
];

export function PromptBuilderTab({
  workspace,
  builder,
  activePromptText,
  promptStats,
  diagnostic,
  sensitiveWarnings,
  compareBefore,
  selectedDestinationName,
  onUpdateBuilder,
  onUpdateWorkspace,
  onSetEditedOutput,
  onClearCompare,
  onCopyText,
  onImproveStructure,
  onOpenInAiBrowser,
  onOpenDiagnostic,
  onNavigateAutomations,
}: PromptBuilderTabProps) {
  const { l } = useLanguage();
  const [newTplName, setNewTplName] = useState("");
  const [newTplCategory, setNewTplCategory] = useState<PromptCategory>("Produtividade");
  const [activeIntentId, setActiveIntentId] = useState<string | null>(null);

  const quickFormats: readonly { id: PromptOutputFormat; label: string }[] = [
    { id: "lista", label: l("Lista", "List") },
    { id: "tabela", label: l("Tabela", "Table") },
    { id: "texto", label: l("Texto", "Text") },
    { id: "passo-a-passo", label: l("Passo a passo", "Step-by-step") },
    { id: "codigo", label: l("Código", "Code") },
    { id: "markdown", label: "Markdown" },
    { id: "json", label: "JSON" },
  ];

  const handleSaveAsTemplate = () => {
    const content = activePromptText.trim();
    if (!content) return;
    const title = (newTplName.trim() || builder.objective.slice(0, 38) || l("Meu modelo", "My template")).trim();
    const nextCustom = [
      {
        id: `custom-tpl-${Date.now()}`,
        name: title,
        category: newTplCategory,
        description: l(
          "Modelo salvo a partir do Saturnus Assistant.",
          "Template saved from Saturnus Assistant.",
        ),
        template: content,
      },
      ...workspace.customPromptTemplates,
    ];
    setNewTplName("");
    onUpdateWorkspace(
      { ...workspace, customPromptTemplates: nextCustom },
      l(`Modelo "${title}" salvo localmente.`, `Template "${title}" saved locally.`),
    );
  };

  const handleIntentClick = (intent: QuickIntent) => {
    if (intent.action === "automation") {
      onNavigateAutomations?.();
      return;
    }
    setActiveIntentId(intent.id);
    if (intent.action === "improve") {
      if (activePromptText.trim()) {
        onImproveStructure();
      }
      return;
    }
    onUpdateBuilder((prev) => ({
      ...prev,
      ...intent.patch,
      objective:
        intent.id === "create-prompt"
          ? prev.objective
          : intent.patch.objective ?? prev.objective,
    }));
    onSetEditedOutput("");
  };

  return (
    <div className="form-stack">
      <section className="panel form-stack" aria-label={l("Ações rápidas do assistente", "Assistant quick starts")}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="panel-title">{l("O que você quer fazer hoje?", "What do you want to do today?")}</h2>
            <p className="panel-desc">
              {l(
                "Escolha um ponto de partida ou descreva seu objetivo diretamente abaixo. Tudo funciona offline e sem enviar dados automaticamente.",
                "Pick a starting point or describe your goal below. Everything works offline without sending data automatically.",
              )}
            </p>
          </div>
          <div className="segmented" role="group" aria-label={l("Modo de criação", "Creation mode")}>
            {(
              [
                ["quick", l("Rápido", "Quick")],
                ["guided", l("Guiado", "Guided")],
                ["advanced", l("Avançado", "Advanced")],
              ] as readonly [PromptBuilderMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                className="segmented-btn"
                aria-pressed={builder.mode === m}
                onClick={() => {
                  onUpdateBuilder((prev) => ({ ...prev, mode: m }));
                  onSetEditedOutput("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="quick-intent-grid" role="group" aria-label={l("Intenções rápidas", "Quick intents")}>
          {QUICK_INTENTS.map((intent) => (
            <button
              key={intent.id}
              type="button"
              className="btn btn--sm"
              aria-pressed={activeIntentId === intent.id}
              onClick={() => handleIntentClick(intent)}
            >
              {l(intent.labelPt, intent.labelEn)}
            </button>
          ))}
        </div>
      </section>

      <div className="split-grid">
        <section className="panel form-stack" aria-label={l("Configuração do prompt", "Prompt configuration")}>
          <div className="field">
            <label className="field-label" htmlFor="pb-objective">
              {l("Objetivo principal", "Main objective")}
            </label>
            <textarea
              id="pb-objective"
              className="textarea"
              placeholder={l(
                "Descreva o que você precisa preparar, revisar, resumir ou estruturar...",
                "Describe what you need to prepare, review, summarize, or structure...",
              )}
              value={builder.objective}
              onChange={(e) => {
                const val = e.target.value;
                onUpdateBuilder((prev) => ({ ...prev, objective: val }));
                onSetEditedOutput("");
              }}
            />
          </div>

          {builder.mode !== "quick" && (
            <>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="pb-audience">
                    {l("Público-alvo", "Target audience")}
                  </label>
                  <input
                    id="pb-audience"
                    className="input"
                    placeholder={l("Ex.: Equipe, clientes, iniciantes", "e.g., Team, customers, beginners")}
                    value={builder.audience}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateBuilder((prev) => ({ ...prev, audience: val }));
                      onSetEditedOutput("");
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pb-format">
                    {l("Formato esperado", "Expected format")}
                  </label>
                  <select
                    id="pb-format"
                    className="select"
                    value={builder.format}
                    onChange={(e) => {
                      const val = e.target.value as PromptOutputFormat | "";
                      onUpdateBuilder((prev) => ({ ...prev, format: val }));
                      onSetEditedOutput("");
                    }}
                  >
                    <option value="">{l("Selecionar formato...", "Select format...")}</option>
                    {quickFormats.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="pb-role">
                    {l("Papel / Especialidade", "Role / Expertise")}
                  </label>
                  <input
                    id="pb-role"
                    className="input"
                    placeholder={l("Ex.: Editor técnico, tutor, analista", "e.g., Technical editor, tutor, analyst")}
                    value={builder.role}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateBuilder((prev) => ({ ...prev, role: val }));
                      onSetEditedOutput("");
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pb-tone">
                    {l("Tom da resposta", "Response tone")}
                  </label>
                  <select
                    id="pb-tone"
                    className="select"
                    value={builder.tone}
                    onChange={(e) => {
                      const val = e.target.value as PromptStyleTone;
                      onUpdateBuilder((prev) => ({ ...prev, tone: val }));
                      onSetEditedOutput("");
                    }}
                  >
                    <option value="direto">{l("Direto ao ponto", "Direct & concise")}</option>
                    <option value="tecnico">{l("Técnico e preciso", "Technical & precise")}</option>
                    <option value="didatico">{l("Didático", "Didactic")}</option>
                    <option value="executivo">{l("Executivo", "Executive")}</option>
                    <option value="criativo">{l("Criativo", "Creative")}</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="pb-context">
                  {l("Contexto adicional", "Additional context")}
                </label>
                <input
                  id="pb-context"
                  className="input"
                  placeholder={l(
                    "Informações extras, prazo ou cenário da tarefa...",
                    "Extra details, deadline, or task scenario...",
                  )}
                  value={builder.context}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateBuilder((prev) => ({ ...prev, context: val }));
                    onSetEditedOutput("");
                  }}
                />
              </div>
            </>
          )}

          {builder.mode === "advanced" && (
            <>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="pb-constraints">
                    {l("Restrições / limites", "Constraints / limits")}
                  </label>
                  <input
                    id="pb-constraints"
                    className="input"
                    placeholder={l("Ex.: Máximo 300 palavras, sem jargões", "e.g., Max 300 words, no jargon")}
                    value={builder.constraints}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateBuilder((prev) => ({ ...prev, constraints: val }));
                      onSetEditedOutput("");
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pb-negative">
                    {l("O que evitar", "What to avoid")}
                  </label>
                  <input
                    id="pb-negative"
                    className="input"
                    placeholder={l("Ex.: Evitar clichês ou código não testado", "e.g., Avoid clichés or untested code")}
                    value={builder.negativeInstructions}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateBuilder((prev) => ({ ...prev, negativeInstructions: val }));
                      onSetEditedOutput("");
                    }}
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="pb-criteria">
                    {l("Critérios de sucesso", "Success criteria")}
                  </label>
                  <input
                    id="pb-criteria"
                    className="input"
                    placeholder={l("Ex.: Passos acionáveis prontos para usar", "e.g., Actionable ready-to-use steps")}
                    value={builder.successCriteria}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateBuilder((prev) => ({ ...prev, successCriteria: val }));
                      onSetEditedOutput("");
                    }}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="pb-creativity">
                    {l("Criatividade", "Creativity")}
                  </label>
                  <select
                    id="pb-creativity"
                    className="select"
                    value={builder.creativity}
                    onChange={(e) => {
                      const val = e.target.value as PromptBuilderState["creativity"];
                      onUpdateBuilder((prev) => ({ ...prev, creativity: val }));
                      onSetEditedOutput("");
                    }}
                  >
                    <option value="baixa">{l("Baixa (factual)", "Low (factual)")}</option>
                    <option value="equilibrada">{l("Equilibrada", "Balanced")}</option>
                    <option value="alta">{l("Alta (exploratória)", "High (exploratory)")}</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="pb-personal">
                  {l("Preferências salvas localmente", "Locally saved preferences")}
                </label>
                <input
                  id="pb-personal"
                  className="input"
                  placeholder={l(
                    "Ex.: Prefiro respostas diretas com exemplos práticos.",
                    "e.g., I prefer direct answers with practical examples.",
                  )}
                  value={builder.personalInstructions}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateBuilder((prev) => ({ ...prev, personalInstructions: val }));
                    onUpdateWorkspace({ ...workspace, personalPromptInstructions: val });
                  }}
                />
              </div>
            </>
          )}

          <div className="toggle-row" style={{ paddingBottom: 0 }}>
            <div className="toggle-copy">
              <span className="toggle-title" id="prompt-builder-tab-toggle-1">
                {l("Solicitar resposta em inglês (PT → EN)", "Request response in English")}
              </span>
              <span className="toggle-desc">
                {l(
                  "Adiciona diretriz explícita para receber resposta em inglês.",
                  "Adds an explicit directive to receive the answer in English.",
                )}
              </span>
            </div>
            <button
              type="button"
              role="switch"
            aria-labelledby="prompt-builder-tab-toggle-1"
              className="switch"
              aria-checked={builder.outputInEnglish}
              onClick={() => {
                onUpdateBuilder((prev) => ({ ...prev, outputInEnglish: !prev.outputInEnglish }));
                onSetEditedOutput("");
              }}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          {diagnostic.clarifyingQuestions.length > 0 && builder.objective.trim().length > 0 && (
            <div className="notice">
              <span className="notice-title">
                {l("Sugestões para enriquecer o prompt", "Suggestions to enrich this prompt")}
              </span>
              <span>{diagnostic.clarifyingQuestions.slice(0, 2).join(" · ")}</span>
            </div>
          )}
        </section>

        <section className="panel form-stack" aria-label={l("Prévia e ações do prompt", "Prompt preview & actions")}>
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">{l("Prévia do prompt", "Prompt preview")}</h2>
              <div className="meta-inline mono-tabular">
                <span>{promptStats.chars} {l("chars", "chars")}</span>
                <span aria-hidden="true">·</span>
                <span>{promptStats.words} {l("palavras", "words")}</span>
                <span aria-hidden="true">·</span>
                <span>~{promptStats.estimatedTokens} tokens</span>
                <span aria-hidden="true">·</span>
                <span>
                  {l("Estrutura", "Structure")} {diagnostic.completenessPercent}%
                </span>
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={onOpenDiagnostic}>
              {l("Revisar estrutura", "Review structure")}
            </button>
          </div>

          {workspace.privacy.privateMode && (
            <div className="notice notice--warning" role="status">
              <span className="notice-title">{l("Modo privado ativo", "Private mode active")}</span>
              <span>
                {l(
                  "O histórico de prompts e a abertura externa estão pausados até você sair do Modo privado.",
                  "Prompt history and external handoff are paused until you exit Private Mode.",
                )}
              </span>
            </div>
          )}

          {sensitiveWarnings.length > 0 && (
            <div className="notice notice--warning" role="alert">
              <span className="notice-title">
                {l(
                  "Aviso de privacidade: possíveis dados sensíveis detectados",
                  "Privacy alert: possible sensitive data detected",
                )}
              </span>
              <span>
                {sensitiveWarnings.map((w) => `${w.label} (${w.sample})`).join(" · ")}.{" "}
                {l(
                  "Remova antes de colar em serviços externos.",
                  "Remove before pasting into external services.",
                )}
              </span>
            </div>
          )}

          <textarea
            id="prompt-builder-tab-field-1"
            aria-label={l("Prompt gerado editável", "Editable generated prompt")}
            className="prompt-output-box"
            placeholder={l(
              "Seu prompt montado aparecerá aqui pronto para revisar e copiar...",
              "Your assembled prompt will appear here ready to review and copy...",
            )}
            value={activePromptText}
            onChange={(e) => onSetEditedOutput(e.target.value)}
          />

          {compareBefore && (
            <div className="notice">
              <span className="notice-title">
                {l("Comparação de versão (antes da melhoria)", "Version comparison (before improvement)")}
              </span>
              <span style={{ whiteSpace: "pre-wrap" }}>{compareBefore}</span>
              <div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    onSetEditedOutput(compareBefore);
                    onClearCompare();
                  }}
                >
                  {l("Restaurar versão anterior", "Restore previous version")}
                </button>
              </div>
            </div>
          )}

          <div className="ring-reorder-group">
            <button
              type="button"
              className="btn btn--primary"
              disabled={!activePromptText.trim()}
              onClick={() => onCopyText(activePromptText)}
            >
              {l("Copiar prompt", "Copy prompt")}
            </button>
            <button
              type="button"
              className="btn"
              disabled={!activePromptText.trim()}
              onClick={onImproveStructure}
            >
              {l("Melhorar estrutura", "Improve structure")}
            </button>
            <button
              type="button"
              className="btn"
              disabled={!activePromptText.trim() || workspace.privacy.privateMode}
              onClick={() => onOpenInAiBrowser(activePromptText)}
            >
              {l(`Abrir em ${selectedDestinationName}`, `Open in ${selectedDestinationName}`)}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                onSetEditedOutput("");
                onClearCompare();
              }}
            >
              {l("Limpar edição", "Reset draft")}
            </button>
          </div>

          <hr className="hairline-divider" style={{ margin: "4px 0" }} />

          <div className="form-stack" style={{ gap: 10 }}>
            <input
              id="prompt-builder-tab-field-2"
              className="input"
              aria-label={l("Nome do novo modelo local", "New local template name")}
              placeholder={l("Nome para salvar como modelo local...", "Name to save as local template...")}
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <select
                id="prompt-builder-tab-field-3"
                className="select"
                aria-label={l("Categoria do novo modelo", "New template category")}
                style={{ flex: 1 }}
                value={newTplCategory}
                onChange={(e) => setNewTplCategory(e.target.value as PromptCategory)}
              >
                {PROMPT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn--sm"
                disabled={!activePromptText.trim()}
                onClick={handleSaveAsTemplate}
              >
                {l("Salvar modelo", "Save template")}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
