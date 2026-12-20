import { useState } from "react";
import type { OrbitWorkspaceState, PromptProjectProfile } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptProjectsTabProps {
  workspace: OrbitWorkspaceState;
  activeProjectContext: string;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
  onApplyProject: (project: PromptProjectProfile) => void;
}

export function PromptProjectsTab({
  workspace,
  activeProjectContext,
  onUpdateWorkspace,
  onApplyProject,
}: PromptProjectsTabProps) {
  const { l } = useLanguage();
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [instructions, setInstructions] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleProjects = normalizedQuery
    ? workspace.promptProjects.filter(
        (p) =>
          p.name.toLowerCase().includes(normalizedQuery) ||
          p.summary.toLowerCase().includes(normalizedQuery) ||
          p.instructions.toLowerCase().includes(normalizedQuery),
      )
    : workspace.promptProjects;

  const handleCreateProject = () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const project: PromptProjectProfile = {
      id: `proj-${Date.now()}`,
      name: trimmedName,
      summary: summary.trim() || l("Contexto reutilizável criado por você.", "Reusable context created by you."),
      instructions: instructions.trim(),
      createdAt: new Date().toLocaleDateString(),
    };
    onUpdateWorkspace(
      {
        ...workspace,
        promptProjects: [project, ...workspace.promptProjects],
      },
      l(`Projeto "${trimmedName}" salvo localmente.`, `Project "${trimmedName}" saved locally.`),
    );
    setName("");
    setSummary("");
    setInstructions("");
  };

  const handleDeleteProject = (id: string) => {
    onUpdateWorkspace(
      {
        ...workspace,
        promptProjects: workspace.promptProjects.filter((p) => p.id !== id),
      },
      l("Projeto removido.", "Project removed."),
    );
  };

  return (
    <div className="split-grid">
      <section className="panel form-stack" aria-label={l("Seus projetos de contexto", "Your context projects")}>
        <div>
          <h2 className="panel-title">
            {l(`Projetos (${workspace.promptProjects.length})`, `Projects (${workspace.promptProjects.length})`)}
          </h2>
          <p className="panel-desc">
            {l(
              "Guarde contextos reutilizáveis de trabalho ou estudo para aplicar aos seus prompts com um clique. Nenhum projeto vem pré-cadastrado.",
              "Save reusable work or study contexts to apply to your prompts in one click. No project is pre-registered.",
            )}
          </p>
        </div>

        {workspace.promptProjects.length >= 2 && (
          <input
            id="prompt-projects-tab-field-1"
            type="search"
            className="input"
            aria-label={l("Filtrar projetos", "Filter projects")}
            placeholder={l("Buscar projetos...", "Search projects...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        )}

        {workspace.promptProjects.length === 0 ? (
          <div className="notice">
            <span className="notice-title">
              {l("Nenhum projeto salvo ainda", "No saved projects yet")}
            </span>
            <span>
              {l(
                "Crie um projeto ao lado para guardar tom, regras ou contexto técnico que você usa com frequência.",
                "Create a project on the right to save tone, rules, or technical context you reuse frequently.",
              )}
            </span>
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="notice">
            <span className="notice-title">{l("Nenhum projeto encontrado", "No matching projects")}</span>
            <span>{l("Tente outro termo de busca.", "Try a different search term.")}</span>
          </div>
        ) : (
          <div className="item-list">
            {visibleProjects.map((project) => {
              const isApplied =
                Boolean(project.instructions) && activeProjectContext === project.instructions;
              return (
                <div key={project.id} className="item-row">
                  <div className="item-row-copy" style={{ flex: 1 }}>
                    <span className="item-row-title">{project.name}</span>
                    <span className="item-row-sub">{project.summary}</span>
                    {project.instructions && (
                      <span className="item-row-sub mono-tabular" style={{ opacity: 0.85 }}>
                        {project.instructions.slice(0, 96)}
                        {project.instructions.length > 96 ? "…" : ""}
                      </span>
                    )}
                  </div>
                  <div className="item-row-actions">
                    <button
                      type="button"
                      className={isApplied ? "btn btn--primary btn--sm" : "btn btn--sm"}
                      onClick={() => onApplyProject(project)}
                    >
                      {isApplied ? l("Aplicado", "Applied") : l("Usar no criador", "Use in builder")}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      aria-label={l(`Excluir projeto ${project.name}`, `Delete project ${project.name}`)}
                      onClick={() => handleDeleteProject(project.id)}
                    >
                      {l("Excluir", "Delete")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel form-stack" aria-label={l("Criar novo projeto", "Create new project")}>
        <div>
          <h2 className="panel-title">{l("Novo projeto local", "New local project")}</h2>
          <p className="panel-desc">
            {l(
              "Os dados ficam armazenados somente no seu dispositivo.",
              "Data is stored exclusively on your device.",
            )}
          </p>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="proj-name">
            {l("Nome do projeto", "Project name")}
          </label>
          <input
            id="proj-name"
            className="input"
            placeholder={l("Ex.: Documentação técnica, Estudo de inglês...", "e.g., Technical docs, Study notes...")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="proj-summary">
            {l("Resumo curto", "Short summary")}
          </label>
          <input
            id="proj-summary"
            className="input"
            placeholder={l("Para que serve este contexto?", "What is this context for?")}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="proj-instructions">
            {l("Contexto e diretrizes reutilizáveis", "Reusable context and guidelines")}
          </label>
          <textarea
            id="proj-instructions"
            className="textarea"
            placeholder={l(
              "Ex.: Responder em listas objetivas, sem jargões e sempre citando passos de verificação.",
              "e.g., Reply in concise bullet points, avoid jargon, and always include verification steps.",
            )}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
        </div>

        <div>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!name.trim()}
            onClick={handleCreateProject}
          >
            {l("+ Salvar projeto local", "+ Save local project")}
          </button>
        </div>
      </section>
    </div>
  );
}
