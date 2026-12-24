import { useState } from "react";
import { renderPromptTemplate } from "../../core/promptEngine";
import type { PromptFlowDefinition } from "../../data/promptTemplates";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptFlowsTabProps {
  flows: PromptFlowDefinition[];
  onSetFlows: React.Dispatch<React.SetStateAction<PromptFlowDefinition[]>>;
  onCopyText: (text: string, label?: string) => void;
}

export function PromptFlowsTab({ flows, onSetFlows, onCopyText }: PromptFlowsTabProps) {
  const { l } = useLanguage();
  const [activeFlowId, setActiveFlowId] = useState<string>(flows[0].id);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [flowVars, setFlowVars] = useState<Record<string, string>>({
    objetivo: "Saturnus Actio",
    nome_projeto: "Saturnus Actio",
    publico: "Usuários de Windows focados em produtividade",
    contexto: "Aplicativo desktop local-first gratuito e open source",
  });

  const activeFlow = flows.find((f) => f.id === activeFlowId) ?? flows[0];
  const activeStep = activeFlow.steps[Math.min(activeStepIdx, activeFlow.steps.length - 1)];
  const completedFlowSteps = activeFlow.steps.filter((s) => s.status === "completed").length;

  const handleStepUpdate = (patch: Partial<PromptFlowDefinition["steps"][number]>) => {
    onSetFlows((prev) =>
      prev.map((flow) => {
        if (flow.id !== activeFlow.id) return flow;
        return {
          ...flow,
          steps: flow.steps.map((s, idx) => (idx === activeStepIdx ? { ...s, ...patch } : s)),
        };
      }),
    );
  };

  const handleExportFlowMarkdown = () => {
    const lines = [
      `# ${activeFlow.name}`,
      "",
      activeFlow.goal,
      "",
      ...activeFlow.steps.flatMap((step, i) => [
        `## ${i + 1}. ${step.title} (${step.status})`,
        "",
        "### Prompt",
        renderPromptTemplate(step.promptTemplate, flowVars).rendered,
        "",
        `### ${l("Resultado registrado", "Recorded result")}`,
        step.userResult.trim() || l("_Sem anotação ainda._", "_No notes yet._"),
        "",
      ]),
    ];
    onCopyText(
      lines.join("\n"),
      l("Fluxo exportado em Markdown para a área de transferência.", "Flow exported as Markdown to clipboard."),
    );
  };

  return (
    <div className="form-stack assistant-flows-layout">
      <div className="profile-toolbar">
        <div className="profile-toolbar-left">
          <label className="field-label" htmlFor="flow-selector">
            {l("Fluxo guiado", "Guided flow")}
          </label>
          <select
            id="flow-selector"
            className="select"
            style={{ width: "auto", minWidth: 240 }}
            value={activeFlow.id}
            onChange={(e) => {
              setActiveFlowId(e.target.value);
              setActiveStepIdx(0);
            }}
          >
            {flows.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.steps.length} {l("etapas", "steps")})
              </option>
            ))}
          </select>
          <span className="meta-inline mono-tabular">
            {completedFlowSteps}/{activeFlow.steps.length} {l("concluídas", "completed")}
          </span>
        </div>

        <div className="ring-reorder-group">
          <button type="button" className="btn btn--sm" onClick={handleExportFlowMarkdown}>
            {l("Exportar Markdown", "Export Markdown")}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              onSetFlows((prev) =>
                prev.map((f) =>
                  f.id !== activeFlow.id
                    ? f
                    : {
                        ...f,
                        steps: f.steps.map((s, idx) => ({
                          ...s,
                          status: idx === 0 ? "active" : "pending",
                          userResult: "",
                        })),
                      },
                ),
              );
              setActiveStepIdx(0);
            }}
          >
            {l("Reiniciar fluxo", "Restart flow")}
          </button>
        </div>
      </div>

      <div className="split-grid--sidebar">
        <section className="panel form-stack" aria-label={l("Etapas do fluxo", "Flow steps")}>
          <div>
            <h2 className="panel-title">{activeFlow.name}</h2>
            <p className="panel-desc">{activeFlow.goal}</p>
          </div>
          <div className="sim-progress-track">
            <div
              className="sim-progress-fill"
              style={{
                width: `${Math.round((completedFlowSteps / activeFlow.steps.length) * 100)}%`,
              }}
            />
          </div>
          <div className="item-list">
            {activeFlow.steps.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                className="item-row"
                data-active={idx === activeStepIdx}
                style={{ textAlign: "left", cursor: "pointer" }}
                onClick={() => setActiveStepIdx(idx)}
              >
                <div className="item-row-main">
                  <span className="step-index-box">
                    {st.status === "completed" ? "✓" : idx + 1}
                  </span>
                  <div className="item-row-copy">
                    <span className="item-row-title">{st.title}</span>
                    <span className="item-row-sub">
                      {st.status === "completed"
                        ? l("Concluída", "Completed")
                        : st.status === "skipped"
                          ? l("Pulada", "Skipped")
                          : idx === activeStepIdx
                            ? l("Em andamento", "In progress")
                            : l("Pendente", "Pending")}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {activeStep && (
          <section className="panel form-stack" aria-label={l("Detalhes da etapa ativa", "Active step details")}>
            <div>
              <h2 className="panel-title">
                {activeStepIdx + 1}. {activeStep.title}
              </h2>
              <p className="panel-desc">{activeStep.description}</p>
            </div>

            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="flow-var-obj">
                  {l("Projeto / Objetivo", "Project / Objective")}
                </label>
                <input
                  id="flow-var-obj"
                  className="input"
                  value={flowVars.objetivo ?? ""}
                  onChange={(e) =>
                    setFlowVars((prev) => ({
                      ...prev,
                      objetivo: e.target.value,
                      nome_projeto: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="flow-var-aud">
                  {l("Público / Contexto", "Audience / Context")}
                </label>
                <input
                  id="flow-var-aud"
                  className="input"
                  value={flowVars.publico ?? ""}
                  onChange={(e) =>
                    setFlowVars((prev) => ({ ...prev, publico: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="flow-step-prompt">
                {l("Prompt da etapa (editável)", "Step prompt (editable)")}
              </label>
              <textarea
                id="flow-step-prompt"
                className="textarea"
                value={renderPromptTemplate(activeStep.promptTemplate, flowVars).rendered}
                onChange={(e) => handleStepUpdate({ promptTemplate: e.target.value })}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="flow-step-result">
                {l(
                  "Resultado obtido ou decisões desta etapa (opcional)",
                  "Result or decisions from this step (optional)",
                )}
              </label>
              <textarea
                id="flow-step-result"
                className="textarea"
                placeholder={l(
                  "Cole aqui o resumo da resposta da IA para levar à próxima etapa...",
                  "Paste the AI response summary here to carry into the next step...",
                )}
                value={activeStep.userResult}
                onChange={(e) => handleStepUpdate({ userResult: e.target.value })}
              />
            </div>

            <div className="ring-stage-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  onCopyText(
                    renderPromptTemplate(activeStep.promptTemplate, flowVars).rendered,
                    l(
                      `Prompt da etapa "${activeStep.title}" copiado.`,
                      `Step "${activeStep.title}" prompt copied.`,
                    ),
                  )
                }
              >
                {l("Copiar etapa", "Copy step")}
              </button>

              <div className="ring-reorder-group">
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={activeStepIdx === 0}
                  onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                >
                  {l("Voltar", "Back")}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    handleStepUpdate({ status: "skipped" });
                    if (activeStepIdx < activeFlow.steps.length - 1) {
                      setActiveStepIdx((i) => i + 1);
                    }
                  }}
                >
                  {l("Pular", "Skip")}
                </button>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    handleStepUpdate({ status: "completed" });
                    if (activeStepIdx < activeFlow.steps.length - 1) {
                      setActiveStepIdx((i) => i + 1);
                    }
                  }}
                >
                  {l("Concluir e avançar", "Complete & next")}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
