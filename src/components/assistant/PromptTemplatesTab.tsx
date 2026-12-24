import { useMemo, useState } from "react";
import {
  extractTemplateVariables,
  getAutoSystemVariables,
  getVariableFriendlyLabel,
  renderPromptTemplate,
} from "../../core/promptEngine";
import {
  INITIAL_PROMPT_TEMPLATES,
  PROMPT_CATEGORIES,
  type PromptCategory,
  type PromptTemplateItem,
} from "../../data/promptTemplates";
import { useLanguage } from "../../locales/LanguageContext";

interface PromptTemplatesTabProps {
  allTemplates: PromptTemplateItem[];
  selectedTplId: string;
  onSelectTplId: (id: string) => void;
  onExportCustomTemplates: () => void;
  onCopyText: (text: string, label?: string) => void;
  onOpenInBuilder: (rendered: string) => void;
}

export function PromptTemplatesTab({
  allTemplates,
  selectedTplId,
  onSelectTplId,
  onExportCustomTemplates,
  onCopyText,
  onOpenInBuilder,
}: PromptTemplatesTabProps) {
  const { l } = useLanguage();
  const [tplQuery, setTplQuery] = useState("");
  const [tplCategory, setTplCategory] = useState<PromptCategory | "Todas">("Todas");
  const [tplVarValues, setTplVarValues] = useState<Record<string, string>>({});
  const [favoriteTplIds, setFavoriteTplIds] = useState<string[]>(() =>
    INITIAL_PROMPT_TEMPLATES.filter((t) => t.favorite).map((t) => t.id),
  );
  const [tplRatings, setTplRatings] = useState<Record<string, number>>({});

  const filteredTemplates = useMemo(() => {
    const q = tplQuery.trim().toLowerCase();
    return allTemplates.filter((tpl) => {
      if (tplCategory !== "Todas" && tpl.category !== tplCategory) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allTemplates, tplCategory, tplQuery]);

  const selectedTemplate = allTemplates.find((t) => t.id === selectedTplId) ?? allTemplates[0];
  const templateVars = useMemo(
    () => extractTemplateVariables(selectedTemplate?.template ?? ""),
    [selectedTemplate],
  );
  const renderedTemplate = useMemo(() => {
    if (!selectedTemplate) return { rendered: "", missingVariables: [] };
    return renderPromptTemplate(
      selectedTemplate.template,
      tplVarValues,
      getAutoSystemVariables({ projectName: "Saturnus Actio" }),
    );
  }, [selectedTemplate, tplVarValues]);

  return (
    <div className="split-grid assistant-templates-grid">
      <section className="panel form-stack" aria-label={l("Lista de modelos de prompts", "Prompt template list")}>
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">{l("Modelos de prompts", "Prompt templates")}</h2>
            <p className="panel-desc">
              {l(
                `${allTemplates.length} modelos locais em ${PROMPT_CATEGORIES.length} categorias.`,
                `${allTemplates.length} local templates across ${PROMPT_CATEGORIES.length} categories.`,
              )}
            </p>
          </div>
          <button type="button" className="btn btn--sm" onClick={onExportCustomTemplates}>
            {l("Exportar JSON", "Export JSON")}
          </button>
        </div>

        <input
          id="prompt-templates-tab-field-1"
          type="search"
          className="input"
          placeholder={l("Buscar modelo por nome, categoria ou tag...", "Search template by name, category, or tag...")}
          value={tplQuery}
          onChange={(e) => setTplQuery(e.target.value)}
        />

        <div className="segmented assistant-category-bar" role="group" aria-label={l("Categorias de prompts", "Prompt categories")}>
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={tplCategory === "Todas"}
            onClick={() => setTplCategory("Todas")}
          >
            {l("Todas", "All")}
          </button>
          {PROMPT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className="segmented-btn"
              aria-pressed={tplCategory === cat}
              onClick={() => setTplCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="item-list assistant-template-list">
          {filteredTemplates.map((tpl) => {
            const isFav = favoriteTplIds.includes(tpl.id);
            return (
              <div key={tpl.id} className="item-row" data-active={selectedTemplate?.id === tpl.id}>
                <button
                  type="button"
                  className="item-row-main"
                  style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    onSelectTplId(tpl.id);
                    setTplVarValues({});
                  }}
                >
                  <div className="item-row-copy">
                    <span className="item-row-title">{tpl.name}</span>
                    <span className="item-row-sub">
                      {tpl.category} · {tpl.description}
                    </span>
                  </div>
                </button>
                <div className="item-row-actions">
                  {tpl.shortcut && <span className="orbit-kbd">{tpl.shortcut}</span>}
                  <button
                    type="button"
                    className="star-btn"
                    aria-pressed={isFav}
                    aria-label={l(`Favoritar ${tpl.name}`, `Favorite ${tpl.name}`)}
                    onClick={() =>
                      setFavoriteTplIds((prev) =>
                        prev.includes(tpl.id) ? prev.filter((id) => id !== tpl.id) : [...prev, tpl.id],
                      )
                    }
                  >
                    {isFav ? "★" : "☆"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {selectedTemplate && (
        <section className="panel form-stack" aria-label={l("Preencher variáveis do modelo", "Fill template variables")}>
          <div className="panel-header assistant-template-head" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">{selectedTemplate.name}</h2>
              <p className="panel-desc">
                {selectedTemplate.category} · v{selectedTemplate.version} · {l("Formato", "Format")}:{" "}
                {selectedTemplate.expectedFormat}
              </p>
            </div>
            <div className="ring-reorder-group" aria-label={l("Avaliação local", "Local rating")}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="star-btn"
                  style={{ width: 24, height: 24 }}
                  aria-pressed={(tplRatings[selectedTemplate.id] ?? 0) >= star}
                  onClick={() =>
                    setTplRatings((prev) => ({ ...prev, [selectedTemplate.id]: star }))
                  }
                  title={l(`Avaliar ${star}/5`, `Rate ${star}/5`)}
                >
                  {(tplRatings[selectedTemplate.id] ?? 0) >= star ? "★" : "☆"}
                </button>
              ))}
            </div>
          </div>

          {templateVars.length > 0 && (
            <div className="assistant-template-vars-wrap">
              <span className="field-label">{l("Variáveis do modelo", "Template variables")}</span>
              <div className="assistant-template-vars">
                {templateVars.map((v) => (
                  <div key={v} className="field">
                    <label className="field-hint" htmlFor={`tpl-var-${v}`}>
                      {getVariableFriendlyLabel(v)}{" "}
                      <span className="mono-tabular">{`{{${v}}}`}</span>
                    </label>
                    <input
                      id={`tpl-var-${v}`}
                      className="input"
                      placeholder={l(
                        `Informe ${getVariableFriendlyLabel(v).toLowerCase()}...`,
                        `Enter ${getVariableFriendlyLabel(v).toLowerCase()}...`,
                      )}
                      value={tplVarValues[v] ?? ""}
                      onChange={(e) =>
                        setTplVarValues((prev) => ({ ...prev, [v]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="field">
            <span className="field-label">{l("Resultado montado", "Assembled output")}</span>
            <div className="prompt-output-box prompt-output-box--compact">
              {renderedTemplate.rendered}
            </div>
            {renderedTemplate.missingVariables.length > 0 && (
              <span className="field-hint">
                {l("Variáveis ainda não preenchidas", "Unfilled variables")}:{" "}
                <span className="mono-tabular">
                  {renderedTemplate.missingVariables.join(", ")}
                </span>
              </span>
            )}
          </div>

          <div className="ring-reorder-group">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() =>
                onCopyText(
                  renderedTemplate.rendered,
                  l("Modelo preenchido copiado.", "Filled template copied."),
                )
              }
            >
              {l("Usar modelo (Copiar)", "Use template (Copy)")}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onOpenInBuilder(renderedTemplate.rendered)}
            >
              {l("Abrir no Criador", "Open in Builder")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
