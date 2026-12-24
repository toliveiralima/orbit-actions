import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import {
  buildCraftedPrompt,
  createInitialCoachSession,
  processCoachTurn,
  type CoachSessionState,
  type CoachSuggestion,
} from "../core/promptCoach";
import {
  createInitialPromptBuilderState,
  detectSensitiveData,
  diagnosePromptStructure,
  improvePromptStructure,
  type PromptBuilderState,
  type PromptOutputFormat,
} from "../core/promptEngine";
import { countTextStats } from "../core/safeCalc";
import type { OrbitWorkspaceState, PromptProjectProfile } from "../core/workspaceStore";
import {
  AI_BROWSER_DESTINATIONS,
  INITIAL_PROMPT_FLOWS,
  INITIAL_PROMPT_TEMPLATES,
  PROMPT_CATEGORIES,
  type PromptCategory,
  type PromptFlowDefinition,
  type PromptTemplateItem,
} from "../data/promptTemplates";
import { useLanguage } from "../locales/LanguageContext";
import { OrbitTabs } from "./OrbitTabs";

const ContextualAssistantTab = lazy(() =>
  import("./assistant/ContextualAssistantTab").then((m) => ({
    default: m.ContextualAssistantTab,
  })),
);
const PromptBuilderTab = lazy(() =>
  import("./assistant/PromptBuilderTab").then((m) => ({ default: m.PromptBuilderTab })),
);
const PromptChatStudio = lazy(() =>
  import("./assistant/PromptChatStudio").then((m) => ({ default: m.PromptChatStudio })),
);
const PromptDiagnosticTab = lazy(() =>
  import("./assistant/PromptDiagnosticTab").then((m) => ({ default: m.PromptDiagnosticTab })),
);
const PromptFlowsTab = lazy(() =>
  import("./assistant/PromptFlowsTab").then((m) => ({ default: m.PromptFlowsTab })),
);
const PromptHistoryTab = lazy(() =>
  import("./assistant/PromptHistoryTab").then((m) => ({ default: m.PromptHistoryTab })),
);
const PromptProjectsTab = lazy(() =>
  import("./assistant/PromptProjectsTab").then((m) => ({ default: m.PromptProjectsTab })),
);
const PromptTemplatesTab = lazy(() =>
  import("./assistant/PromptTemplatesTab").then((m) => ({ default: m.PromptTemplatesTab })),
);

type AssistantTab = "create" | "templates" | "flows" | "projects" | "history";
type CreateSubView = "chat" | "builder" | "context" | "diagnostic";

interface AssistantPanelProps {
  workspace: OrbitWorkspaceState;
  activeProfileName?: string;
  initialTemplateId?: string | null;
  newPromptSignal?: number;
  openTemplatesSignal?: number;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onNavigateAutomations?: () => void;
  onOpenIntegrationsSettings?: () => void;
}

export function AssistantPanel({
  workspace,
  activeProfileName = "Geral",
  initialTemplateId = null,
  newPromptSignal = 0,
  openTemplatesSignal = 0,
  onUpdateWorkspace,
  onNavigateAutomations,
  onOpenIntegrationsSettings,
}: AssistantPanelProps) {
  const { l, language } = useLanguage();
  const [tab, setTab] = useState<AssistantTab>("create");
  const [createSubView, setCreateSubView] = useState<CreateSubView>("chat");
  const [coachSession, setCoachSession] = useState<CoachSessionState>(() =>
    createInitialCoachSession({
      ...createInitialPromptBuilderState(),
      objective: "",
      audience: "",
      personalInstructions: workspace.personalPromptInstructions,
      projectContext: workspace.projectPromptContext,
      targetTool:
        AI_BROWSER_DESTINATIONS.find((d) => d.id === workspace.preferredAiDestinationId)?.name ??
        "ChatGPT",
    }),
  );
  const [editedOutput, setEditedOutput] = useState<string>("");
  const [promptVersionHistory, setPromptVersionHistory] = useState<string[]>([]);
  const [promptRedoHistory, setPromptRedoHistory] = useState<string[]>([]);
  const [compareBefore, setCompareBefore] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [composerSeed, setComposerSeed] = useState<{ id: number; text: string } | null>(null);
  const [selectedTplId, setSelectedTplId] = useState<string>(
    initialTemplateId ?? INITIAL_PROMPT_TEMPLATES[0].id,
  );
  const [flows, setFlows] = useState<PromptFlowDefinition[]>(() =>
    INITIAL_PROMPT_FLOWS.map((f) => ({
      ...f,
      steps: f.steps.map((s) => ({ ...s })),
    })),
  );

  const builder = coachSession.builder;

  const updateBuilder = (updater: (prev: PromptBuilderState) => PromptBuilderState) => {
    setCoachSession((prev) => ({
      ...prev,
      builder: updater(prev.builder),
    }));
  };

  useEffect(() => {
    if (initialTemplateId) {
      setSelectedTplId(initialTemplateId);
      setTab("templates");
    }
  }, [initialTemplateId]);

  useEffect(() => {
    if (newPromptSignal > 0) {
      setCoachSession(
        createInitialCoachSession({
          ...createInitialPromptBuilderState(),
          objective: "",
          audience: "",
          personalInstructions: workspace.personalPromptInstructions,
          projectContext: workspace.projectPromptContext,
          targetTool:
            AI_BROWSER_DESTINATIONS.find((d) => d.id === workspace.preferredAiDestinationId)?.name ??
            "ChatGPT",
        }),
      );
      setEditedOutput("");
      setPromptVersionHistory([]);
      setPromptRedoHistory([]);
      setCompareBefore(null);
      setTab("create");
      setCreateSubView("chat");
    }
  }, [
    newPromptSignal,
    workspace.personalPromptInstructions,
    workspace.projectPromptContext,
    workspace.preferredAiDestinationId,
  ]);

  useEffect(() => {
    if (openTemplatesSignal > 0) {
      setTab("templates");
    }
  }, [openTemplatesSignal]);

  const generatedPrompt = useMemo(
    () => (builder.objective.trim() ? buildCraftedPrompt(builder, coachSession.domain, language) : ""),
    [builder, coachSession.domain, language],
  );
  const activePromptText = editedOutput || generatedPrompt;
  const hasManualEdit = Boolean(editedOutput.trim() && generatedPrompt.trim() && editedOutput !== generatedPrompt);
  const promptStats = useMemo(() => countTextStats(activePromptText), [activePromptText]);
  const diagnostic = useMemo(() => diagnosePromptStructure(builder, language), [builder, language]);
  const sensitiveWarnings = useMemo(() => detectSensitiveData(activePromptText), [activePromptText]);

  const allDestinations = useMemo(
    () => [
      ...AI_BROWSER_DESTINATIONS,
      ...workspace.customAiDestinations.map((d) => ({
        ...d,
        note: l("Destino personalizado adicionado por você.", "Custom destination added by you."),
        custom: true,
      })),
    ],
    [workspace.customAiDestinations, l],
  );

  const selectedDestination =
    allDestinations.find((d) => d.id === workspace.preferredAiDestinationId) ?? allDestinations[0];

  const allTemplates = useMemo<PromptTemplateItem[]>(() => {
    const customMapped: PromptTemplateItem[] = workspace.customPromptTemplates.map((c) => ({
      id: c.id,
      name: c.name,
      version: "1.0",
      description: c.description || l("Modelo criado por você localmente.", "Template created locally by you."),
      category: (PROMPT_CATEGORIES.includes(c.category as PromptCategory)
        ? c.category
        : "Produtividade") as PromptCategory,
      template: c.template,
      example: l("Modelo personalizado", "Custom template"),
      expectedFormat: l("Definido pelo usuário", "User-defined"),
      tags: ["personalizado"],
      language: workspace.language,
      favorite: true,
    }));
    return [...customMapped, ...INITIAL_PROMPT_TEMPLATES];
  }, [workspace.customPromptTemplates, workspace.language, l]);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 2800);
  };

  const handleSelectDestinationId = (destId: string) => {
    const nextDest = allDestinations.find((d) => d.id === destId);
    if (!nextDest) return;
    updateBuilder((prev) => ({ ...prev, targetTool: nextDest.name }));
    onUpdateWorkspace({
      ...workspace,
      preferredAiDestinationId: nextDest.id,
    });
  };

  const copyText = (text: string, label?: string) => {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text).catch(() => undefined);
    if (workspace.privacy.savePromptHistory && !workspace.privacy.privateMode) {
      const entry = {
        id: `ph-${Date.now()}`,
        title: builder.objective.slice(0, 48) || l("Prompt preparado", "Prepared prompt"),
        content: text,
        createdAt: new Date().toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" }),
      };
      onUpdateWorkspace({
        ...workspace,
        promptHistory: [entry, ...workspace.promptHistory].slice(0, 25),
        localInsights: workspace.privacy.localInsightsEnabled
          ? {
              ...workspace.localInsights,
              promptsPrepared: workspace.localInsights.promptsPrepared + 1,
            }
          : workspace.localInsights,
      });
    }
    showToast(label ?? l("Prompt copiado para a área de transferência.", "Prompt copied to clipboard."));
  };

  const handleOpenInAiBrowser = (textToSend: string) => {
    if (workspace.privacy.privateMode) {
      showToast(
        l(
          "Modo privado ativo: abertura externa bloqueada.",
          "Private mode active: external browser launch is blocked.",
        ),
      );
      return;
    }
    if (!workspace.privacy.allowBrowserAiHandoff) {
      showToast(
        l(
          "Abertura externa desativada nas configurações de Privacidade.",
          "External browser launch disabled in Privacy settings.",
        ),
      );
      return;
    }
    copyText(
      textToSend,
      l(
        `Prompt copiado. Pronto para colar e revisar em ${selectedDestination.name}.`,
        `Prompt copied. Ready to paste and review in ${selectedDestination.name}.`,
      ),
    );
  };

  const handleSaveAsTemplate = (customName: string, category: PromptCategory) => {
    const content = activePromptText.trim();
    if (!content) return;
    const title = (customName || builder.objective.slice(0, 38) || l("Meu modelo", "My template")).trim();
    const nextCustom = [
      {
        id: `custom-tpl-${Date.now()}`,
        name: title,
        category,
        description: l(
          "Modelo salvo a partir do Saturnus Assistant.",
          "Template saved from Saturnus Assistant.",
        ),
        template: content,
      },
      ...workspace.customPromptTemplates,
    ];
    onUpdateWorkspace(
      { ...workspace, customPromptTemplates: nextCustom },
      l(`Modelo "${title}" salvo localmente.`, `Template "${title}" saved locally.`),
    );
  };

  const handleExportCustomTemplates = () => {
    const blob = new Blob([JSON.stringify(workspace.customPromptTemplates, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "orbit-prompt-templates.json";
    link.click();
    URL.revokeObjectURL(url);
    showToast(l("Modelos personalizados exportados em JSON.", "Custom templates exported as JSON."));
  };

  const handleExportActivePrompt = (format: "md" | "txt") => {
    const content = activePromptText.trim();
    if (!content) return;
    const title = (builder.objective.slice(0, 48) || "orbit-prompt").trim();
    let rawSlug = title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-");
    while (rawSlug.startsWith("-")) rawSlug = rawSlug.slice(1);
    while (rawSlug.endsWith("-")) rawSlug = rawSlug.slice(0, -1);
    const safeSlug = rawSlug || "orbit-prompt";
    const fileBody = format === "md" ? `# ${title}\n\n${content}\n` : `${content}\n`;
    const blob = new Blob([fileBody], {
      type: format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeSlug}.${format}`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(
      l(
        `Prompt exportado localmente (.${format}).`,
        `Prompt exported locally (.${format}).`,
      ),
    );
  };

  const handleImproveStructure = () => {
    const base = activePromptText || builder.objective;
    if (!base.trim()) return;
    setCompareBefore(base);
    const improved = improvePromptStructure(base);
    setEditedOutput(improved);
    showToast(l("Estrutura do prompt organizada com regras locais.", "Prompt structure refined with local rules."));
  };

  const handleApplyQuickFormat = (format: PromptOutputFormat) => {
    updateBuilder((prev) => ({ ...prev, format }));
    setEditedOutput("");
    showToast(l(`Formato "${format}" aplicado ao prompt.`, `Format "${format}" applied to prompt.`));
  };

  const handleFixItemInChat = (field: keyof PromptBuilderState) => {
    const seedMap: Partial<Record<keyof PromptBuilderState, { pt: string; en: string }>> = {
      objective: { pt: "Quero criar um prompt para ", en: "I want to craft a prompt to " },
      audience: { pt: "O público-alvo é ", en: "Target audience: " },
      context: { pt: "Contexto adicional: ", en: "Additional context: " },
      format: { pt: "Organizar a resposta em formato de ", en: "Format the output as " },
      constraints: { pt: "Manter curto e evitar ", en: "Keep it concise and avoid " },
      successCriteria: { pt: "Incluir exemplos práticos e ", en: "Include practical examples and " },
      role: { pt: "Atue como ", en: "Act as " },
    };
    const seed = seedMap[field] ?? { pt: "Quero ajustar: ", en: "I want to refine: " };
    setTab("create");
    setCreateSubView("chat");
    setComposerSeed({ id: Date.now(), text: l(seed.pt, seed.en) });
  };

  const handleApplyProject = (project: PromptProjectProfile) => {
    updateBuilder((prev) => ({ ...prev, projectContext: project.instructions }));
    onUpdateWorkspace(
      { ...workspace, projectPromptContext: project.instructions },
      l(`Contexto "${project.name}" aplicado ao assistente.`, `Context "${project.name}" applied to assistant.`),
    );
    setTab("create");
    setCreateSubView("chat");
  };

  const handleResetConversation = () => {
    setCoachSession(
      createInitialCoachSession({
        ...createInitialPromptBuilderState(),
        objective: "",
        audience: "",
        personalInstructions: workspace.personalPromptInstructions,
        projectContext: workspace.projectPromptContext,
        targetTool: selectedDestination.name,
      }),
    );
    setEditedOutput("");
    setPromptVersionHistory([]);
    setPromptRedoHistory([]);
    setCompareBefore(null);
    showToast(l("Nova conversa iniciada.", "Started a fresh conversation."));
  };

  const handleUndoLastChange = () => {
    if (promptVersionHistory.length > 0) {
      const previousText = promptVersionHistory[promptVersionHistory.length - 1];
      if (activePromptText.trim()) {
        setPromptRedoHistory((prev) => [...prev.slice(-11), activePromptText]);
      }
      setPromptVersionHistory((prev) => prev.slice(0, -1));
      setEditedOutput(previousText);
      showToast(l("Versão anterior do prompt restaurada.", "Restored previous prompt version."));
      return;
    }

    setCoachSession((prev) => {
      if (prev.historyStack.length === 0) return prev;
      const previousBuilder = prev.historyStack[prev.historyStack.length - 1];
      return {
        ...prev,
        builder: previousBuilder,
        historyStack: prev.historyStack.slice(0, -1),
      };
    });
    setEditedOutput("");
    showToast(l("Última alteração no prompt desfeita.", "Undid last prompt change."));
  };

  const handleRedoLastChange = () => {
    if (promptRedoHistory.length === 0) return;
    const nextText = promptRedoHistory[promptRedoHistory.length - 1];
    if (activePromptText.trim()) {
      setPromptVersionHistory((prev) => [...prev.slice(-11), activePromptText]);
    }
    setPromptRedoHistory((prev) => prev.slice(0, -1));
    setEditedOutput(nextText);
    showToast(l("Versão refeita no prompt pronto.", "Reapplied next prompt version."));
  };

  const handleSendCoachMessage = (
    message: string,
    clickedSuggestion?: CoachSuggestion,
  ) => {
    const clean = message.trim();
    if (!clean) return;

    // 100% offline zero-API Saturnus Prompt Architect (no external calls, no local LLM endpoints)
    if (activePromptText.trim()) {
      setPromptVersionHistory((prev) => [...prev.slice(-11), activePromptText]);
      setPromptRedoHistory([]);
    }
    setCoachSession((prev) => processCoachTurn(prev, clean, language, clickedSuggestion));
    setEditedOutput("");
  };

  const loadExistingPromptIntoChat = (content: string, sourceLabel: string) => {
    if (activePromptText.trim()) {
      setPromptVersionHistory((prev) => [...prev.slice(-11), activePromptText]);
      setPromptRedoHistory([]);
    }
    setEditedOutput(content);
    setCoachSession((prev) => ({
      ...prev,
      builder: {
        ...prev.builder,
        objective: prev.builder.objective || content.slice(0, 140),
      },
      messages: [
        ...prev.messages,
        {
          id: `ast-load-${Date.now()}`,
          role: "assistant",
          content: l(
            `Carreguei o conteúdo de ${sourceLabel} no painel "Prompt pronto". Me diga o que você quer adaptar (público, tom, formato ou detalhes extras).`,
            `I loaded the prompt from ${sourceLabel} into the "Ready prompt" panel. Tell me what you want to adapt (audience, tone, format, or extra details).`,
          ),
          timestamp: new Date().toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" }),
        },
      ],
    }));
    setTab("create");
    setCreateSubView("chat");
  };

  const promptVersionNumber = activePromptText.trim()
    ? promptVersionHistory.length + 1
    : 0;

  return (
    <div className="form-stack">
      <div className="assistant-toolbar-row">
        <OrbitTabs
          ariaLabel={l("Áreas do Saturnus Assistant", "Saturnus Assistant areas")}
          activeId={tab}
          onSelect={setTab}
          items={[
            { id: "create", label: l("Estúdio", "Studio") },
            { id: "templates", label: l(`Modelos (${allTemplates.length})`, `Templates (${allTemplates.length})`) },
            { id: "flows", label: l(`Fluxos (${flows.length})`, `Flows (${flows.length})`) },
            {
              id: "projects",
              label: l(
                `Projetos (${workspace.promptProjects.length})`,
                `Projects (${workspace.promptProjects.length})`,
              ),
            },
            {
              id: "history",
              label: l(
                `Histórico (${workspace.promptHistory.length})`,
                `History (${workspace.promptHistory.length})`,
              ),
            },
          ]}
        />

        <div className="assistant-toolbar-controls">
          {tab === "create" && (
            <div className="segmented" role="group" aria-label={l("Modo do Assistente", "Assistant mode")}>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={createSubView === "chat"}
                onClick={() => setCreateSubView("chat")}
              >
                {l("Conversa", "Chat")}
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={createSubView === "builder"}
                onClick={() => setCreateSubView("builder")}
              >
                {l("Formulário", "Form")}
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={createSubView === "diagnostic"}
                onClick={() => setCreateSubView("diagnostic")}
              >
                {l(`Revisar (${diagnostic.completenessPercent}%)`, `Review (${diagnostic.completenessPercent}%)`)}
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={createSubView === "context"}
                onClick={() => setCreateSubView("context")}
              >
                {l("Contexto", "Context")}
              </button>
            </div>
          )}
          {onOpenIntegrationsSettings && !(tab === "create" && createSubView === "chat") && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onOpenIntegrationsSettings}
            >
              {l(`Destino: ${selectedDestination.name}`, `Target: ${selectedDestination.name}`)}
            </button>
          )}
        </div>
      </div>

      {statusNotice && (
        <div className="orbit-floating-toast" role="status" aria-live="polite">
          <span>{statusNotice}</span>
        </div>
      )}

      <Suspense
        fallback={
          <div className="panel" role="status" aria-live="polite" style={{ padding: 24 }}>
            <p className="panel-desc" style={{ margin: 0 }}>
              {l("Carregando painel...", "Loading panel...")}
            </p>
          </div>
        }
      >
        {tab === "create" && createSubView === "chat" && (
          <PromptChatStudio
            workspace={workspace}
            messages={coachSession.messages}
            activePromptText={activePromptText}
            hasManualEdit={hasManualEdit}
            promptVersionNumber={promptVersionNumber}
            promptStats={promptStats}
            diagnostic={diagnostic}
            sensitiveWarnings={sensitiveWarnings}
            destinations={allDestinations}
            selectedDestinationId={selectedDestination.id}
            selectedDestinationName={selectedDestination.name}
            canUndo={promptVersionHistory.length > 0 || coachSession.historyStack.length > 0}
            canRedo={promptRedoHistory.length > 0}
            previousPromptText={
              promptVersionHistory.length > 0
                ? promptVersionHistory[promptVersionHistory.length - 1]
                : null
            }
            outputInEnglish={builder.outputInEnglish}
            composerSeed={composerSeed}
            onSelectDestinationId={handleSelectDestinationId}
            onSendMessage={handleSendCoachMessage}
            onResetConversation={handleResetConversation}
            onUndoLastChange={handleUndoLastChange}
            onRedoLastChange={handleRedoLastChange}
            onSetEditedOutput={setEditedOutput}
            onRestoreGenerated={() => setEditedOutput("")}
            onCopyText={copyText}
            onOpenInAiBrowser={handleOpenInAiBrowser}
            onSaveAsTemplate={handleSaveAsTemplate}
            onExportPrompt={handleExportActivePrompt}
            onOpenFormMode={() => setCreateSubView("builder")}
            onOpenDiagnostic={() => setCreateSubView("diagnostic")}
          />
        )}

        {tab === "create" && createSubView === "builder" && (
          <PromptBuilderTab
            workspace={workspace}
            builder={builder}
            activePromptText={activePromptText}
            promptStats={promptStats}
            diagnostic={diagnostic}
            sensitiveWarnings={sensitiveWarnings}
            compareBefore={compareBefore}
            selectedDestinationName={selectedDestination.name}
            onUpdateBuilder={updateBuilder}
            onUpdateWorkspace={onUpdateWorkspace}
            onSetEditedOutput={setEditedOutput}
            onClearCompare={() => setCompareBefore(null)}
            onCopyText={copyText}
            onImproveStructure={handleImproveStructure}
            onOpenInAiBrowser={handleOpenInAiBrowser}
            onOpenDiagnostic={() => setCreateSubView("diagnostic")}
            onNavigateAutomations={onNavigateAutomations}
          />
        )}

        {tab === "create" && createSubView === "context" && (
          <ContextualAssistantTab
            selectedDestinationName={selectedDestination.name}
            activeProfileName={activeProfileName}
            privateMode={workspace.privacy.privateMode}
            onCopyText={copyText}
            onOpenInAiBrowser={handleOpenInAiBrowser}
            onEditInBuilder={(text) => {
              loadExistingPromptIntoChat(text, "Saturnus Context");
            }}
            onOpenTemplates={() => setTab("templates")}
          />
        )}

        {tab === "create" && createSubView === "diagnostic" && (
          <PromptDiagnosticTab
            diagnostic={diagnostic}
            activePromptText={activePromptText}
            onApplyQuickFormat={handleApplyQuickFormat}
            onCopyText={copyText}
            onFixItemInChat={handleFixItemInChat}
            onBackToBuilder={() => setCreateSubView("chat")}
          />
        )}

        {tab === "templates" && (
          <PromptTemplatesTab
            allTemplates={allTemplates}
            selectedTplId={selectedTplId}
            onSelectTplId={setSelectedTplId}
            onExportCustomTemplates={handleExportCustomTemplates}
            onCopyText={copyText}
            onOpenInBuilder={(rendered) => {
              loadExistingPromptIntoChat(rendered, l("Modelos", "Templates"));
            }}
          />
        )}

        {tab === "flows" && (
          <PromptFlowsTab flows={flows} onSetFlows={setFlows} onCopyText={copyText} />
        )}

        {tab === "projects" && (
          <PromptProjectsTab
            workspace={workspace}
            activeProjectContext={builder.projectContext}
            onUpdateWorkspace={onUpdateWorkspace}
            onApplyProject={handleApplyProject}
          />
        )}

        {tab === "history" && (
          <PromptHistoryTab
            workspace={workspace}
            onUpdateWorkspace={onUpdateWorkspace}
            onReusePrompt={(content) => {
              loadExistingPromptIntoChat(content, l("Histórico", "History"));
            }}
            onCopyText={copyText}
          />
        )}
      </Suspense>
    </div>
  );
}
