import { useEffect, useMemo, useRef, useState } from "react";
import { moveAutomationStep } from "../core/automationOrder";
import { runNativeAutomationFlow } from "../core/automationRunner";
import type { PlatformCapabilities } from "../core/types";
import {
  AUTOMATION_STEP_META,
  type AutomationFlow,
  type AutomationStep,
  type AutomationStepType,
  type OrbitWorkspacePreset,
  type OrbitWorkspaceState,
  type WorkspaceAppEntry,
} from "../core/workspaceStore";
import {
  UNIVERSAL_AUTOMATION_TEMPLATES,
  evaluateAutomationReadiness,
  instantiateAutomationTemplate,
  isStepConfigured,
  type AutomationTemplate,
} from "../data/automationTemplates";
import { useLanguage } from "../locales/LanguageContext";
import { OrbitConfirmModal } from "./OrbitConfirmModal";
import { OrbitTabs } from "./OrbitTabs";
import { StepInspector } from "./automations/StepInspector";

type AutomationsViewTab = "flows" | "workspaces";
type RailCategory = "mine" | "favorites" | "templates";
type StatusFilter = "all" | "ready" | "needs-setup";

interface AutomationsPanelProps {
  workspace: OrbitWorkspaceState;
  capabilities: PlatformCapabilities;
  createFlowSignal?: number;
  simulateSignal?: number;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

export function AutomationsPanel({
  workspace,
  capabilities,
  createFlowSignal = 0,
  simulateSignal = 0,
  onUpdateWorkspace,
}: AutomationsPanelProps) {
  const { language, l } = useLanguage();
  const [viewTab, setViewTab] = useState<AutomationsViewTab>("flows");
  const [railCategory, setRailCategory] = useState<RailCategory>(
    workspace.automations.length > 0 ? "mine" : "templates",
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedFlowId, setSelectedFlowId] = useState<string>(
    workspace.automations[0]?.id ?? "",
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    UNIVERSAL_AUTOMATION_TEMPLATES[0].id,
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [openMenuStepId, setOpenMenuStepId] = useState<string | null>(null);
  const [draggedStepIdx, setDraggedStepIdx] = useState<number | null>(null);
  const [dragOverStepIdx, setDragOverStepIdx] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "flow"; id: string; name: string; stepCount: number }
    | { kind: "step"; flowId: string; stepId: string; name: string }
    | null
  >(null);

  const [runState, setRunState] = useState<
    "idle" | "simulating" | "interrupted" | "completed" | "error"
  >("idle");
  const [runStepIdx, setRunStepIdx] = useState(-1);
  const [runElapsedMs, setRunElapsedMs] = useState(0);
  const [runStatusText, setRunStatusText] = useState<string | null>(null);
  const [runErrorDetail, setRunErrorDetail] = useState<{
    friendly: string;
    suggestion: string;
    technical: string;
  } | null>(null);
  const [runLog, setRunLog] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const startedAtRef = useRef<number>(0);

  // Workspaces sub-tab state
  const [selectedWsId, setSelectedWsId] = useState<string>(workspace.workspaces[0]?.id ?? "");
  const [wsSimStatus, setWsSimStatus] = useState<string | null>(null);
  const [newEntryName, setNewEntryName] = useState("");
  const [newEntryTarget, setNewEntryTarget] = useState("");
  const [newEntryKind, setNewEntryKind] = useState<WorkspaceAppEntry["kind"]>("app");
  const [newEntryLayout, setNewEntryLayout] =
    useState<WorkspaceAppEntry["layout"]>("Esquerda 50%");

  const activeFlow =
    railCategory !== "templates"
      ? workspace.automations.find((f) => f.id === selectedFlowId) ?? workspace.automations[0]
      : undefined;

  const activeTemplate =
    railCategory === "templates"
      ? UNIVERSAL_AUTOMATION_TEMPLATES.find((t) => t.id === selectedTemplateId) ??
        UNIVERSAL_AUTOMATION_TEMPLATES[0]
      : undefined;

  const activeWs =
    workspace.workspaces.find((w) => w.id === selectedWsId) ?? workspace.workspaces[0];

  const selectedStepIndex = activeFlow
    ? activeFlow.steps.findIndex((s) => s.id === selectedStepId)
    : -1;
  const selectedStep =
    activeFlow && selectedStepIndex >= 0 ? activeFlow.steps[selectedStepIndex] : null;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  const stopRun = (interruptedByUser = false) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (interruptedByUser) {
      setRunState("interrupted");
      setRunStatusText(
        l(
          "Etapas futuras canceladas. Operações já concluídas não são desfeitas automaticamente.",
          "Upcoming steps cancelled. Already completed operations are not automatically undone.",
        ),
      );
      setRunLog((prev) => [
        ...prev,
        l("[Interrompido] Cancelado pelo usuário.", "[Stopped] Cancelled by user."),
      ]);
    } else {
      setRunState("idle");
    }
    setRunStepIdx(-1);
  };

  const updateFlow = (updated: AutomationFlow, notice?: string) => {
    onUpdateWorkspace(
      {
        ...workspace,
        automations: workspace.automations.map((f) => (f.id === updated.id ? updated : f)),
      },
      notice,
    );
  };

  const handleCreateBlankFlow = () => {
    const stamp = Date.now();
    const created: AutomationFlow = {
      id: `auto-${stamp}`,
      name: l(
        `Meu fluxo ${workspace.automations.length + 1}`,
        `My flow ${workspace.automations.length + 1}`,
      ),
      description: "",
      stopOnError: true,
      favorite: false,
      steps: [
        {
          id: `st-${stamp}-1`,
          type: "open-app",
          label: l("Escolher aplicativo", "Choose application"),
          target: "",
          parameters: "",
          enabled: true,
          timeoutMs: 5000,
          onFailure: "stop",
          requireConfirmation: false,
        },
      ],
    };
    onUpdateWorkspace(
      { ...workspace, automations: [created, ...workspace.automations] },
      l(`Fluxo "${created.name}" criado.`, `Flow "${created.name}" created.`),
    );
    setViewTab("flows");
    setRailCategory("mine");
    setSelectedFlowId(created.id);
    setSelectedStepId(created.steps[0].id);
    setRunLog([]);
    setRunErrorDetail(null);
  };

  const handleCustomizeTemplate = (tpl: AutomationTemplate) => {
    const created = instantiateAutomationTemplate(tpl, language);
    onUpdateWorkspace(
      { ...workspace, automations: [created, ...workspace.automations] },
      l(
        `Modelo "${created.name}" copiado para Meus fluxos. Configure os destinos necessários.`,
        `Template "${created.name}" copied to My flows. Configure required targets.`,
      ),
    );
    setRailCategory("mine");
    setSelectedFlowId(created.id);
    setSelectedStepId(created.steps[0]?.id ?? null);
    setRunLog([]);
    setRunErrorDetail(null);
  };

  const runSimulationForFlow = (flow: AutomationFlow) => {
    stopRun(false);
    setRunErrorDetail(null);
    const enabledSteps = flow.steps.filter((s) => s.enabled);
    if (enabledSteps.length === 0) {
      setRunState("error");
      setRunErrorDetail({
        friendly: l(
          "Nenhuma etapa está ativa neste fluxo.",
          "No steps are enabled in this flow.",
        ),
        suggestion: l(
          "Ative pelo menos uma etapa ou adicione uma nova etapa para simular.",
          "Enable at least one step or add a new step to simulate.",
        ),
        technical: `flowId=${flow.id}; enabledSteps=0`,
      });
      return;
    }

    startedAtRef.current = Date.now();
    setRunState("simulating");
    setRunLog([
      l(
        `[Simulação] Validando "${flow.name}" (${enabledSteps.length} ${enabledSteps.length === 1 ? "etapa" : "etapas"}) sem executar comandos reais.`,
        `[Simulation] Validating "${flow.name}" (${enabledSteps.length} steps) without executing real commands.`,
      ),
    ]);

    const advance = (idx: number) => {
      setRunElapsedMs(Date.now() - startedAtRef.current);
      if (idx >= enabledSteps.length) {
        setRunState("completed");
        setRunStepIdx(-1);
        const readiness = evaluateAutomationReadiness(flow);
        setRunStatusText(
          readiness.ready
            ? l(
                "Simulação concluída. Todas as etapas estão configuradas e prontas.",
                "Simulation complete. All steps are configured and ready.",
              )
            : l(
                `Simulação concluída com ${readiness.missingSteps.length} pendência(s) de configuração.`,
                `Simulation finished with ${readiness.missingSteps.length} missing configuration item(s).`,
              ),
        );
        if (workspace.privacy.localInsightsEnabled && !workspace.privacy.privateMode) {
          onUpdateWorkspace({
            ...workspace,
            localInsights: {
              ...workspace.localInsights,
              automationsSimulated: workspace.localInsights.automationsSimulated + 1,
            },
          });
        }
        return;
      }

      const step = enabledSteps[idx];
      const configured = isStepConfigured(step);
      setRunStepIdx(idx);
      setRunStatusText(
        l(
          `Etapa ${idx + 1} de ${enabledSteps.length} · ${step.label}`,
          `Step ${idx + 1} of ${enabledSteps.length} · ${step.label}`,
        ),
      );
      setRunLog((prev) => [
        ...prev,
        configured
          ? l(
              `Etapa ${idx + 1}/${enabledSteps.length}: ${step.label} → "${step.target || "padrão"}" (OK)`,
              `Step ${idx + 1}/${enabledSteps.length}: ${step.label} → "${step.target || "default"}" (OK)`,
            )
          : l(
              `Etapa ${idx + 1}/${enabledSteps.length}: ${step.label} → Configuração necessária`,
              `Step ${idx + 1}/${enabledSteps.length}: ${step.label} → Configuration required`,
            ),
      ]);
      timerRef.current = window.setTimeout(() => advance(idx + 1), 360);
    };

    advance(0);
  };

  const handleAttemptExecute = (flow: AutomationFlow) => {
    setRunErrorDetail(null);
    const readiness = evaluateAutomationReadiness(flow);
    if (!readiness.ready) {
      setRunState("error");
      const firstMissing = readiness.missingSteps[0];
      setRunErrorDetail({
        friendly: l(
          `Configuração necessária antes de executar: "${firstMissing?.label ?? flow.name}".`,
          `Configuration required before running: "${firstMissing?.label ?? flow.name}".`,
        ),
        suggestion: l(
          "Clique na etapa destacada para escolher o aplicativo, pasta ou endereço no inspetor.",
          "Click the highlighted step to choose the application, folder, or address in the inspector.",
        ),
        technical: `readiness=incomplete; missing=${readiness.missingSteps.map((m) => m.stepId).join(",")}`,
      });
      if (firstMissing) setSelectedStepId(firstMissing.stepId);
      return;
    }

    if (capabilities.runtime !== "tauri") {
      setRunState("error");
      setRunErrorDetail({
        friendly: l(
          "A execução real de aplicativos e janelas requer o aplicativo desktop no Windows.",
          "Real app and window execution requires the Windows desktop host.",
        ),
        suggestion: l(
          "Use o botão Simular nesta prévia web ou execute o Saturnus Actio instalado no Windows.",
          "Use Simulate in this web preview or run the installed Saturnus Actio on Windows.",
        ),
        technical: `runtime=${capabilities.runtime}; nativeActionExecution=${capabilities.nativeActionExecution}`,
      });
      return;
    }

    stopRun(false);
    setRunErrorDetail(null);
    const enabledSteps = flow.steps.filter((s) => s.enabled);
    if (enabledSteps.length === 0) {
      setRunState("error");
      setRunErrorDetail({
        friendly: l(
          "Nenhuma etapa está ativa neste fluxo.",
          "No steps are enabled in this flow.",
        ),
        suggestion: l(
          "Ative pelo menos uma etapa ou adicione uma nova etapa antes de executar.",
          "Enable at least one step or add a new step before running.",
        ),
        technical: `flowId=${flow.id}; enabledSteps=0`,
      });
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    startedAtRef.current = Date.now();
    setRunState("simulating");
    setRunLog([
      l(
        `[Execução] Iniciando "${flow.name}" (${enabledSteps.length} ${enabledSteps.length === 1 ? "etapa" : "etapas"}) no Windows.`,
        `[Run] Starting "${flow.name}" (${enabledSteps.length} steps) on Windows.`,
      ),
    ]);

    void runNativeAutomationFlow(flow, {
      signal: controller.signal,
      onStepStart: (step, idx, total) => {
        setRunStepIdx(idx);
        setRunElapsedMs(Date.now() - startedAtRef.current);
        setRunStatusText(
          l(
            `Executando ${idx + 1} de ${total} · ${step.label}`,
            `Running ${idx + 1} of ${total} · ${step.label}`,
          ),
        );
      },
      onStepComplete: (result, total) => {
        setRunElapsedMs(Date.now() - startedAtRef.current);
        const prefix = `${result.index + 1}/${total}: ${result.step.label}`;
        if (result.status === "executed") {
          setRunLog((prev) => [...prev, `${prefix} → OK (${result.detail})`]);
        } else if (result.status === "skipped-unsupported") {
          setRunLog((prev) => [
            ...prev,
            l(
              `${prefix} → Ainda sem executor nativo (${result.detail})`,
              `${prefix} → Native executor not implemented yet (${result.detail})`,
            ),
          ]);
        } else if (result.status === "failed") {
          setRunLog((prev) => [...prev, `${prefix} → ${l("Falha", "Failed")}: ${result.detail}`]);
        }
      },
    }).then((summary) => {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setRunElapsedMs(Date.now() - startedAtRef.current);
      setRunStepIdx(-1);

      if (summary.aborted) {
        setRunState("interrupted");
        return;
      }

      if (summary.failedCount > 0) {
        setRunState("error");
        setRunErrorDetail({
          friendly: l(
            `Execução concluída com ${summary.failedCount} falha(s).`,
            `Execution finished with ${summary.failedCount} failure(s).`,
          ),
          suggestion: l(
            "Revise os destinos configurados nas etapas que falharam.",
            "Review the configured targets on the failed steps.",
          ),
          technical: summary.lastError ?? "native-step-failed",
        });
        return;
      }

      setRunState("completed");
      setRunStatusText(
        summary.skippedCount > 0
          ? l(
              `Concluído: ${summary.executedCount} executada(s), ${summary.skippedCount} sem executor nativo.`,
              `Finished: ${summary.executedCount} executed, ${summary.skippedCount} without native executor.`,
            )
          : l(
              `Execução nativa concluída (${summary.executedCount} etapa(s)).`,
              `Native execution complete (${summary.executedCount} step(s)).`,
            ),
      );
    });
  };

  // React to contextual header button clicks
  const prevCreateRef = useRef(createFlowSignal);
  useEffect(() => {
    if (createFlowSignal !== prevCreateRef.current) {
      prevCreateRef.current = createFlowSignal;
      handleCreateBlankFlow();
    }
  }, [createFlowSignal]);

  const prevSimRef = useRef(simulateSignal);
  useEffect(() => {
    if (simulateSignal !== prevSimRef.current) {
      prevSimRef.current = simulateSignal;
      if (activeFlow) runSimulationForFlow(activeFlow);
      else if (activeTemplate) {
        runSimulationForFlow(instantiateAutomationTemplate(activeTemplate, language));
      }
    }
  }, [simulateSignal]);

  const handleAddStep = (type: AutomationStepType = "open-app") => {
    if (!activeFlow) return;
    const meta = AUTOMATION_STEP_META[type];
    const step: AutomationStep = {
      id: `st-${Date.now()}`,
      type,
      label: language === "en-US" ? meta.labelEn : meta.label,
      target: "",
      parameters: "",
      enabled: true,
      timeoutMs: 3000,
      onFailure: "stop",
      requireConfirmation: false,
    };
    updateFlow(
      { ...activeFlow, steps: [...activeFlow.steps, step] },
      l("Etapa adicionada.", "Step added."),
    );
    setSelectedStepId(step.id);
  };

  const handleReorderStep = (fromIndex: number, toIndex: number) => {
    setDraggedStepIdx(null);
    setDragOverStepIdx(null);
    if (!activeFlow || fromIndex === toIndex) return;
    const nextSteps = moveAutomationStep(activeFlow.steps, fromIndex, toIndex);
    updateFlow(
      { ...activeFlow, steps: nextSteps },
      l(
        `Etapa movida para a posição ${toIndex + 1}.`,
        `Step moved to position ${toIndex + 1}.`,
      ),
    );
  };

  const handleMoveStep = (index: number, delta: -1 | 1) => {
    if (!activeFlow) return;
    const target = index + delta;
    if (target < 0 || target >= activeFlow.steps.length) return;
    handleReorderStep(index, target);
  };

  const handleDuplicateStep = (step: AutomationStep) => {
    if (!activeFlow) return;
    const copy: AutomationStep = { ...step, id: `st-${Date.now()}` };
    updateFlow(
      { ...activeFlow, steps: [...activeFlow.steps, copy] },
      l("Etapa duplicada.", "Step duplicated."),
    );
    setSelectedStepId(copy.id);
  };

  const handleDeleteFlow = (flowId: string) => {
    const remaining = workspace.automations.filter((f) => f.id !== flowId);
    onUpdateWorkspace(
      { ...workspace, automations: remaining },
      l("Fluxo removido.", "Flow removed."),
    );
    setSelectedFlowId(remaining[0]?.id ?? "");
    setSelectedStepId(null);
    if (remaining.length === 0) setRailCategory("templates");
  };

  const handleConfirmPendingDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "flow") {
      handleDeleteFlow(pendingDelete.id);
    } else if (activeFlow && activeFlow.id === pendingDelete.flowId) {
      updateFlow(
        {
          ...activeFlow,
          steps: activeFlow.steps.filter((s) => s.id !== pendingDelete.stepId),
        },
        l(`Etapa "${pendingDelete.name}" removida.`, `Step "${pendingDelete.name}" removed.`),
      );
      if (selectedStepId === pendingDelete.stepId) setSelectedStepId(null);
    }
    setPendingDelete(null);
  };

  const filteredFlows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workspace.automations.filter((flow) => {
      if (railCategory === "favorites" && !flow.favorite) return false;
      const ready = evaluateAutomationReadiness(flow).ready;
      if (statusFilter === "ready" && !ready) return false;
      if (statusFilter === "needs-setup" && ready) return false;
      if (!q) return true;
      return (
        flow.name.toLowerCase().includes(q) ||
        flow.description.toLowerCase().includes(q) ||
        flow.steps.some((s) => s.label.toLowerCase().includes(q))
      );
    });
  }, [workspace.automations, railCategory, statusFilter, searchQuery]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return UNIVERSAL_AUTOMATION_TEMPLATES.filter((tpl) => {
      if (!q) return true;
      const text = `${tpl.namePt} ${tpl.nameEn} ${tpl.descriptionPt} ${tpl.descriptionEn} ${tpl.categoryPt} ${tpl.categoryEn}`.toLowerCase();
      return text.includes(q);
    });
  }, [searchQuery]);

  const activeReadiness = useMemo(
    () => (activeFlow ? evaluateAutomationReadiness(activeFlow) : null),
    [activeFlow],
  );

  const updateWs = (updated: OrbitWorkspacePreset, notice?: string) => {
    onUpdateWorkspace(
      {
        ...workspace,
        workspaces: workspace.workspaces.map((w) => (w.id === updated.id ? updated : w)),
      },
      notice,
    );
  };

  const handleAddWorkspaceEntry = () => {
    if (!activeWs || !newEntryName.trim()) return;
    const entry: WorkspaceAppEntry = {
      id: `we-${Date.now()}`,
      kind: newEntryKind,
      name: newEntryName.trim(),
      target: newEntryTarget.trim(),
      monitor: "Monitor 1",
      layout: newEntryLayout,
    };
    updateWs(
      { ...activeWs, entries: [...activeWs.entries, entry] },
      l("Item adicionado ao ambiente.", "Item added to workspace."),
    );
    setNewEntryName("");
    setNewEntryTarget("");
  };

  const enabledStepsCount = activeFlow?.steps.filter((s) => s.enabled).length ?? 0;

  return (
    <div>
      <OrbitTabs
        ariaLabel={l("Automações e Ambientes", "Automations and Workspaces")}
        activeId={viewTab}
        onSelect={setViewTab}
        items={[
          {
            id: "flows",
            label: l(
              `Fluxos e Modelos (${workspace.automations.length} + ${UNIVERSAL_AUTOMATION_TEMPLATES.length})`,
              `Flows & Templates (${workspace.automations.length} + ${UNIVERSAL_AUTOMATION_TEMPLATES.length})`,
            ),
          },
          {
            id: "workspaces",
            label: l(
              `Ambientes (${workspace.workspaces.length})`,
              `Workspaces (${workspace.workspaces.length})`,
            ),
          },
        ]}
      />

      {viewTab === "flows" && (
        <div
          className="auto-studio-grid"
          data-inspector-open={selectedStep ? "true" : "false"}
        >
          {/* LEFT COLUMN: Search, New flow, My flows / Favorites / Templates, Status filter */}
          <section
            className="panel form-stack auto-rail-panel"
            aria-label={l("Navegação de automações", "Automations navigation")}
          >
            <input
              id="automations-panel-field-1"
              type="search"
              className="input"
              aria-label={l("Pesquisar automações e modelos", "Search automations and templates")}
              placeholder={l("Pesquisar automações...", "Search automations...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div
              className="segmented auto-rail-seg"
              role="group"
              aria-label={l("Origem dos fluxos", "Flow source")}
            >
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={railCategory === "mine"}
                onClick={() => {
                  setRailCategory("mine");
                  setSelectedStepId(null);
                }}
              >
                {l(`Meus (${workspace.automations.length})`, `Mine (${workspace.automations.length})`)}
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={railCategory === "favorites"}
                onClick={() => {
                  setRailCategory("favorites");
                  setSelectedStepId(null);
                }}
              >
                {l("Favoritos", "Favorites")}
              </button>
              <button
                type="button"
                className="segmented-btn"
                aria-pressed={railCategory === "templates"}
                onClick={() => {
                  setRailCategory("templates");
                  setSelectedStepId(null);
                }}
              >
                {l(`Modelos (${UNIVERSAL_AUTOMATION_TEMPLATES.length})`, `Templates (${UNIVERSAL_AUTOMATION_TEMPLATES.length})`)}
              </button>
            </div>

            {railCategory !== "templates" && (
              <div className="field">
                <label className="field-label" htmlFor="auto-status-filter">
                  {l("Estado", "Status")}
                </label>
                <select
                  id="auto-status-filter"
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                >
                  <option value="all">{l("Todos os fluxos", "All flows")}</option>
                  <option value="ready">{l("Prontos para executar", "Ready to run")}</option>
                  <option value="needs-setup">{l("Configuração necessária", "Configuration required")}</option>
                </select>
              </div>
            )}

            <div className="item-list">
              {railCategory === "templates" ? (
                filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="item-row"
                    data-active={activeTemplate?.id === tpl.id}
                    style={{ cursor: "pointer", textAlign: "left" }}
                    onClick={() => {
                      stopRun(false);
                      setSelectedTemplateId(tpl.id);
                      setSelectedStepId(null);
                      setRunLog([]);
                      setRunErrorDetail(null);
                    }}
                  >
                    <div className="item-row-copy">
                      <span className="item-row-title">
                        {language === "en-US" ? tpl.nameEn : tpl.namePt}
                      </span>
                      <span className="item-row-sub">
                        {tpl.steps.length} {tpl.steps.length === 1 ? l("etapa", "step") : l("etapas", "steps")} ·{" "}
                        {language === "en-US" ? tpl.categoryEn : tpl.categoryPt}
                      </span>
                    </div>
                  </button>
                ))
              ) : filteredFlows.length === 0 ? (
                <div className="notice">
                  <span className="notice-title">
                    {railCategory === "favorites"
                      ? l("Nenhum fluxo favorito", "No favorite flows")
                      : l("Nenhum fluxo pessoal ainda", "No personal flows yet")}
                  </span>
                  <span>
                    {l(
                      "Crie um fluxo do zero ou personalize um dos 8 modelos universais neutros.",
                      "Create a blank flow or customize one of the 8 neutral universal templates.",
                    )}
                  </span>
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => setRailCategory("templates")}
                    >
                      {l("Explorar modelos", "Browse templates")}
                    </button>
                  </div>
                </div>
              ) : (
                filteredFlows.map((flow) => {
                  const ready = evaluateAutomationReadiness(flow).ready;
                  return (
                    <button
                      key={flow.id}
                      type="button"
                      className="item-row"
                      data-active={activeFlow?.id === flow.id}
                      style={{ cursor: "pointer", textAlign: "left" }}
                      onClick={() => {
                        stopRun(false);
                        setSelectedFlowId(flow.id);
                        setSelectedStepId(null);
                        setRunLog([]);
                        setRunErrorDetail(null);
                      }}
                    >
                      <div className="item-row-copy">
                        <span className="item-row-title">
                          {flow.favorite ? "★ " : ""}
                          {flow.name}
                        </span>
                        <span className="item-row-sub">
                          {flow.steps.length} {flow.steps.length === 1 ? l("etapa", "step") : l("etapas", "steps")} ·{" "}
                          {ready
                            ? l("Pronto", "Ready")
                            : l("Configuração necessária", "Setup required")}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* CENTER AREA: Template preview OR Personal flow editor */}
          {railCategory === "templates" && activeTemplate ? (
            <section
              className="panel form-stack"
              aria-label={l("Prévia do modelo de automação", "Automation template preview")}
            >
              <div className="panel-header" style={{ marginBottom: 4 }}>
                <div>
                  <div className="meta-inline" style={{ marginBottom: 4 }}>
                    <span>{l("Modelo universal neutro", "Neutral universal template")}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {language === "en-US" ? activeTemplate.categoryEn : activeTemplate.categoryPt}
                    </span>
                  </div>
                  <h2 className="panel-title">
                    {language === "en-US" ? activeTemplate.nameEn : activeTemplate.namePt}
                  </h2>
                  <p className="panel-desc">
                    {language === "en-US"
                      ? activeTemplate.descriptionEn
                      : activeTemplate.descriptionPt}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => handleCustomizeTemplate(activeTemplate)}
                >
                  {l("Personalizar modelo", "Customize template")}
                </button>
              </div>

              <div className="notice">
                <span className="notice-title">
                  {l("Configuração necessária", "Configuration required")}
                </span>
                <span>
                  {l(
                    "Modelos universais não vêm vinculados a aplicativos ou pastas particulares. Clique em “Personalizar modelo” para criar sua cópia e escolher seus destinos.",
                    "Universal templates never hardcode personal apps or folders. Click “Customize template” to create your own copy and pick your targets.",
                  )}
                </span>
              </div>

              <div className="item-list">
                {activeTemplate.steps.map((step, idx) => {
                  const configured = isStepConfigured(step);
                  return (
                    <div key={step.id} className="auto-step-row">
                      <div className="auto-step-main-btn" style={{ cursor: "default" }}>
                        <span className="step-index-box">{idx + 1}</span>
                        <div className="item-row-copy" style={{ flex: 1 }}>
                          <span className="item-row-title">{step.label}</span>
                          <span className="item-row-sub">
                            {language === "en-US"
                              ? AUTOMATION_STEP_META[step.type].labelEn
                              : AUTOMATION_STEP_META[step.type].label}{" "}
                            ·{" "}
                            {step.enabled
                              ? configured
                                ? l("Padrão seguro", "Safe default")
                                : l("Configuração necessária", "Setup required")
                              : l("Opcional (desativada)", "Optional (off)")}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : activeFlow ? (
            <section
              className="panel form-stack"
              aria-label={l("Editor do fluxo selecionado", "Selected flow editor")}
            >
              <div className="panel-header" style={{ marginBottom: 4, alignItems: "flex-start" }}>
                <div className="form-stack" style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <input
                    id="automations-panel-field-2"
                    aria-label={l("Nome do fluxo", "Flow name")}
                    className="input"
                    style={{ fontWeight: 600, fontSize: 15 }}
                    value={activeFlow.name}
                    onChange={(e) => updateFlow({ ...activeFlow, name: e.target.value })}
                  />
                  <input
                    id="automations-panel-field-3"
                    aria-label={l("Descrição opcional do fluxo", "Optional flow description")}
                    className="input"
                    placeholder={l("Descrição opcional do objetivo deste fluxo...", "Optional description of this flow...")}
                    value={activeFlow.description}
                    onChange={(e) => updateFlow({ ...activeFlow, description: e.target.value })}
                  />
                </div>

                <div className="ring-reorder-group" style={{ flexShrink: 0 }}>
                  <button
                    type="button"
                    className="star-btn"
                    aria-pressed={Boolean(activeFlow.favorite)}
                    aria-label={l("Favoritar fluxo", "Favorite flow")}
                    onClick={() =>
                      updateFlow({ ...activeFlow, favorite: !activeFlow.favorite })
                    }
                  >
                    {activeFlow.favorite ? "★" : "☆"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() =>
                      setPendingDelete({
                        kind: "flow",
                        id: activeFlow.id,
                        name: activeFlow.name || l("Fluxo sem nome", "Unnamed flow"),
                        stepCount: activeFlow.steps.length,
                      })
                    }
                  >
                    {l("Remover", "Delete")}
                  </button>
                </div>
              </div>

              {/* Action bar: clearly differentiated SIMULAR / EXECUTAR / INTERROMPER */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div className="meta-inline">
                  <span
                    className={
                      activeReadiness?.ready ? "auto-step-status-ok" : "auto-step-status-warn"
                    }
                  >
                    {activeReadiness?.ready
                      ? l("Pronto para executar", "Ready to run")
                      : l("Configuração necessária", "Configuration required")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="mono-tabular">
                    {activeFlow.steps.length} {activeFlow.steps.length === 1 ? l("etapa", "step") : l("etapas", "steps")}
                  </span>
                  {runElapsedMs > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="mono-tabular">{(runElapsedMs / 1000).toFixed(1)}s</span>
                    </>
                  )}
                </div>

                <div className="ring-reorder-group">
                  {runState === "simulating" ? (
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => stopRun(true)}
                    >
                      {l("Interromper", "Stop")}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn--sm"
                        title={l(
                          "Valida o fluxo passo a passo sem executar comandos reais",
                          "Validates flow step-by-step without running real commands",
                        )}
                        onClick={() => runSimulationForFlow(activeFlow)}
                      >
                        {l("Simular", "Simulate")}
                      </button>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={!activeReadiness?.ready}
                        title={
                          activeReadiness?.ready
                            ? l("Executar ações autorizadas", "Run authorized actions")
                            : l(
                                "Complete os destinos obrigatórios antes de executar",
                                "Complete required targets before running",
                              )
                        }
                        onClick={() => handleAttemptExecute(activeFlow)}
                      >
                        {l("Executar", "Run")}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Execution progress & friendly error feedback */}
              {runState === "simulating" && enabledStepsCount > 0 && (
                <div className="form-stack" style={{ gap: 6 }}>
                  <span className="meta-inline mono-tabular">
                    {runStatusText} · {(runElapsedMs / 1000).toFixed(1)}s
                  </span>
                  <div className="sim-progress-track">
                    <div
                      className="sim-progress-fill"
                      style={{
                        width: `${Math.round(((Math.max(0, runStepIdx) + 1) / enabledStepsCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {runErrorDetail && (
                <div className="notice notice--warning" role="alert">
                  <span className="notice-title">{runErrorDetail.friendly}</span>
                  <span>{runErrorDetail.suggestion}</span>
                  <details style={{ marginTop: 6, fontSize: 12 }}>
                    <summary style={{ cursor: "pointer", color: "var(--orbit-secondary)" }}>
                      {l("Detalhes técnicos", "Technical details")}
                    </summary>
                    <p className="mono-tabular" style={{ margin: "6px 0 0" }}>
                      {runErrorDetail.technical}
                    </p>
                  </details>
                </div>
              )}

              {runState !== "idle" && runState !== "error" && runStatusText && runState !== "simulating" && (
                <div
                  className={runState === "completed" ? "notice notice--success" : "notice"}
                  role="status"
                >
                  <span className="notice-title">{runStatusText}</span>
                  {runLog.length > 0 && (
                    <details style={{ marginTop: 4, fontSize: 12 }}>
                      <summary style={{ cursor: "pointer", color: "var(--orbit-secondary)" }}>
                        {l(`Ver registro (${runLog.length})`, `View log (${runLog.length})`)}
                      </summary>
                      <div className="form-stack" style={{ gap: 4, marginTop: 6 }}>
                        {runLog.map((line, i) => (
                          <span key={i} className="mono-tabular">
                            {line}
                          </span>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )}

              {/* Clean numbered steps list with contextual menu */}
              <div className="item-list">
                {activeFlow.steps.map((step, idx) => {
                  const configured = isStepConfigured(step);
                  const isSelected = selectedStepId === step.id;
                  const menuOpen = openMenuStepId === step.id;
                  const meta = AUTOMATION_STEP_META[step.type];

                  return (
                    <div
                      key={step.id}
                      className="auto-step-row"
                      draggable={runState !== "simulating"}
                      data-selected={isSelected ? "true" : "false"}
                      data-running={runState === "simulating" && runStepIdx === idx ? "true" : "false"}
                      data-dragging={draggedStepIdx === idx ? "true" : undefined}
                      data-drag-over={
                        dragOverStepIdx === idx && draggedStepIdx !== idx ? "true" : undefined
                      }
                      style={{ opacity: step.enabled ? 1 : 0.55 }}
                      onDragStart={(e) => {
                        if (runState === "simulating") {
                          e.preventDefault();
                          return;
                        }
                        setDraggedStepIdx(idx);
                        setOpenMenuStepId(null);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(idx));
                      }}
                      onDragOver={(e) => {
                        if (runState === "simulating") return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverStepIdx !== idx) {
                          setDragOverStepIdx(idx);
                        }
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setDragOverStepIdx((prev) => (prev === idx ? null : prev));
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const raw = e.dataTransfer.getData("text/plain");
                        const parsed = raw !== "" ? Number(raw) : Number.NaN;
                        const from =
                          draggedStepIdx !== null
                            ? draggedStepIdx
                            : Number.isInteger(parsed)
                              ? parsed
                              : null;
                        if (from !== null) {
                          handleReorderStep(from, idx);
                        } else {
                          setDraggedStepIdx(null);
                          setDragOverStepIdx(null);
                        }
                      }}
                      onDragEnd={() => {
                        setDraggedStepIdx(null);
                        setDragOverStepIdx(null);
                      }}
                    >
                      <span
                        className="auto-step-drag-handle"
                        aria-hidden="true"
                        title={l("Arraste para reordenar", "Drag to reorder")}
                      >
                        ⋮⋮
                      </span>
                      <button
                        type="button"
                        className="auto-step-main-btn"
                        aria-expanded={isSelected}
                        onClick={() => {
                          setSelectedStepId(isSelected ? null : step.id);
                          setOpenMenuStepId(null);
                        }}
                      >
                        <span className="step-index-box">{idx + 1}</span>
                        <div className="item-row-copy" style={{ flex: 1 }}>
                          <span className="item-row-title">{step.label}</span>
                          <span className="item-row-sub">
                            {step.target.trim()
                              ? step.target
                              : language === "en-US"
                                ? meta.placeholderEn
                                : meta.placeholder}{" "}
                            ·{" "}
                            {!step.enabled
                              ? l("Desativada", "Disabled")
                              : configured
                                ? l("Pronta", "Ready")
                                : l("Configuração necessária", "Setup required")}
                          </span>
                        </div>
                      </button>

                      <div className="auto-step-menu-wrap">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          aria-haspopup="menu"
                          aria-expanded={menuOpen}
                          aria-label={l(`Opções da etapa ${step.label}`, `Options for step ${step.label}`)}
                          onClick={() => setOpenMenuStepId(menuOpen ? null : step.id)}
                        >
                          ⋯
                        </button>

                        {menuOpen && (
                          <div className="auto-step-dropdown" role="menu">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setSelectedStepId(step.id);
                                setOpenMenuStepId(null);
                              }}
                            >
                              {l("Editar no inspetor", "Edit in inspector")}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleDuplicateStep(step);
                                setOpenMenuStepId(null);
                              }}
                            >
                              {l("Duplicar", "Duplicate")}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              disabled={idx === 0}
                              onClick={() => {
                                handleMoveStep(idx, -1);
                                setOpenMenuStepId(null);
                              }}
                            >
                              {l("Mover para cima", "Move up")}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              disabled={idx === activeFlow.steps.length - 1}
                              onClick={() => {
                                handleMoveStep(idx, 1);
                                setOpenMenuStepId(null);
                              }}
                            >
                              {l("Mover para baixo", "Move down")}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                updateFlow({
                                  ...activeFlow,
                                  steps: activeFlow.steps.map((s) =>
                                    s.id === step.id ? { ...s, enabled: !s.enabled } : s,
                                  ),
                                });
                                setOpenMenuStepId(null);
                              }}
                            >
                              {step.enabled ? l("Desativar", "Disable") : l("Ativar", "Enable")}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              style={{ color: "var(--orbit-error)" }}
                              onClick={() => {
                                setOpenMenuStepId(null);
                                setPendingDelete({
                                  kind: "step",
                                  flowId: activeFlow.id,
                                  stepId: step.id,
                                  name: step.label || l("Etapa sem nome", "Unnamed step"),
                                });
                              }}
                            >
                              {l("Remover", "Remove")}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="ring-reorder-group">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => handleAddStep("open-app")}
                >
                  {l("+ Adicionar etapa", "+ Add step")}
                </button>
                <span className="field-hint">
                  {l(
                    "Arraste etapas para reordenar ou clique para abrir o inspetor.",
                    "Drag steps to reorder or click to open the inspector.",
                  )}
                </span>
              </div>
            </section>
          ) : (
            <section className="panel form-stack">
              <h2 className="panel-title">
                {l("Selecione um fluxo ou modelo", "Select a flow or template")}
              </h2>
              <p className="panel-desc">
                {l(
                  "Comece com um dos 8 modelos universais neutros ou crie uma automação personalizada.",
                  "Start from one of the 8 neutral universal templates or create a custom automation.",
                )}
              </p>
              <div className="ring-reorder-group">
                <button type="button" className="btn btn--primary" onClick={handleCreateBlankFlow}>
                  {l("+ Nova automação", "+ New automation")}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setRailCategory("templates")}
                >
                  {l("Ver modelos universais", "View universal templates")}
                </button>
              </div>
            </section>
          )}

          {/* RIGHT COLUMN: On-demand Step Inspector (visible ONLY when a step is selected) */}
          {activeFlow && selectedStep && (
            <StepInspector
              step={selectedStep}
              stepIndex={selectedStepIndex}
              onChange={(updated) =>
                updateFlow({
                  ...activeFlow,
                  steps: activeFlow.steps.map((s) => (s.id === updated.id ? updated : s)),
                })
              }
              onClose={() => setSelectedStepId(null)}
            />
          )}
        </div>
      )}

      {viewTab === "workspaces" && (
        <div className="split-grid--sidebar">
          <section className="panel form-stack" aria-label={l("Ambientes", "Workspaces")}>
            <div>
              <h2 className="panel-title">{l("Meus ambientes", "My workspaces")}</h2>
              <p className="panel-desc">
                {l(
                  "Organize conjuntos de aplicativos, pastas e endereços lado a lado.",
                  "Group apps, folders, and URLs into reusable window layouts.",
                )}
              </p>
            </div>
            <div className="item-list">
              {workspace.workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  className="item-row"
                  data-active={activeWs?.id === ws.id}
                  style={{ cursor: "pointer", textAlign: "left" }}
                  onClick={() => {
                    setSelectedWsId(ws.id);
                    setWsSimStatus(null);
                  }}
                >
                  <div className="item-row-copy">
                    <span className="item-row-title">{ws.name}</span>
                    <span className="item-row-sub">
                      {ws.entries.length} {l("itens", "items")} · {ws.category}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {activeWs && (
            <section
              className="panel form-stack"
              aria-label={l("Detalhes do ambiente selecionado", "Selected workspace details")}
            >
              <div className="panel-header" style={{ marginBottom: 4 }}>
                <div>
                  <h2 className="panel-title">{activeWs.name}</h2>
                  <p className="panel-desc">{activeWs.summary}</p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    const missing = activeWs.entries.filter((e) => !e.target.trim());
                    setWsSimStatus(
                      missing.length > 0
                        ? l(
                            `Configuração necessária: preencha o destino de ${missing.length} item(ns) antes de abrir no Windows.`,
                            `Setup required: fill the target for ${missing.length} item(s) before launching on Windows.`,
                          )
                        : l(
                            `Simulação de "${activeWs.name}" concluída (${activeWs.entries.length} janelas posicionadas).`,
                            `Simulation of "${activeWs.name}" complete (${activeWs.entries.length} windows arranged).`,
                          ),
                    );
                  }}
                >
                  {l("Simular ambiente", "Simulate workspace")}
                </button>
              </div>

              {wsSimStatus && (
                <div className="notice" role="status">
                  <span className="notice-title">{l("Retorno da simulação", "Simulation feedback")}</span>
                  <span>{wsSimStatus}</span>
                </div>
              )}

              <div className="item-list">
                {activeWs.entries.map((entry) => (
                  <div key={entry.id} className="item-row">
                    <div className="item-row-copy">
                      <span className="item-row-title">{entry.name}</span>
                      <span className="item-row-sub">
                        <span className="mono-tabular">
                          {entry.target.trim() || l("Configuração necessária", "Setup required")}
                        </span>{" "}
                        · {entry.monitor} · {entry.layout}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() =>
                        updateWs({
                          ...activeWs,
                          entries: activeWs.entries.filter((e) => e.id !== entry.id),
                        })
                      }
                    >
                      {l("Remover", "Remove")}
                    </button>
                  </div>
                ))}
              </div>

              <div className="field-row">
                <input
                  id="automations-panel-field-4"
                  className="input"
                  placeholder={l("Nome (ex.: Editor, Pasta do projeto)", "Name (e.g. Editor, Project folder)")}
                  value={newEntryName}
                  onChange={(e) => setNewEntryName(e.target.value)}
                />
                <input
                  id="automations-panel-field-5"
                  className="input input--mono"
                  placeholder={l("Escolher aplicativo, pasta ou https://example.com", "Choose app, folder, or https://example.com")}
                  value={newEntryTarget}
                  onChange={(e) => setNewEntryTarget(e.target.value)}
                />
              </div>
              <div className="ring-reorder-group">
                <select
                  id="automations-panel-field-6"
                  className="select"
                  style={{ width: "auto" }}
                  aria-label={l("Tipo do item", "Item type")}
                  value={newEntryKind}
                  onChange={(e) => setNewEntryKind(e.target.value as WorkspaceAppEntry["kind"])}
                >
                  <option value="app">{l("Aplicativo", "App")}</option>
                  <option value="folder">{l("Pasta", "Folder")}</option>
                  <option value="url">URL</option>
                  <option value="project">{l("Projeto", "Project")}</option>
                </select>
                <select
                  id="automations-panel-field-7"
                  className="select"
                  style={{ width: "auto" }}
                  aria-label={l("Posição da janela", "Window placement")}
                  value={newEntryLayout}
                  onChange={(e) =>
                    setNewEntryLayout(e.target.value as WorkspaceAppEntry["layout"])
                  }
                >
                  <option value="Esquerda 50%">{l("Esquerda 50%", "Left 50%")}</option>
                  <option value="Direita 50%">{l("Direita 50%", "Right 50%")}</option>
                  <option value="Maximizada">{l("Maximizada", "Maximized")}</option>
                  <option value="Centro">{l("Centro", "Center")}</option>
                </select>
                <button type="button" className="btn btn--sm" onClick={handleAddWorkspaceEntry}>
                  {l("+ Adicionar item", "+ Add item")}
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      <OrbitConfirmModal
        open={pendingDelete !== null}
        tone="danger"
        title={
          pendingDelete?.kind === "flow"
            ? l(`Remover fluxo "${pendingDelete.name}"?`, `Delete flow "${pendingDelete.name}"?`)
            : pendingDelete
              ? l(`Remover etapa "${pendingDelete.name}"?`, `Remove step "${pendingDelete.name}"?`)
              : ""
        }
        description={
          pendingDelete?.kind === "flow"
            ? l(
                `Este fluxo possui ${pendingDelete.stepCount} ${pendingDelete.stepCount === 1 ? "etapa" : "etapas"}. A remoção é imediata e não pode ser desfeita.`,
                `This flow has ${pendingDelete.stepCount} ${pendingDelete.stepCount === 1 ? "step" : "steps"}. Deletion is immediate and cannot be undone.`,
              )
            : l(
                "A etapa será removida apenas deste fluxo. Você pode adicioná-la novamente quando quiser.",
                "This step will be removed from this flow only. You can add it back anytime.",
              )
        }
        confirmLabel={
          pendingDelete?.kind === "flow"
            ? l("Remover fluxo", "Delete flow")
            : l("Remover etapa", "Remove step")
        }
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={handleConfirmPendingDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
