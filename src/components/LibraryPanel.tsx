import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { assignEntry, library, searchLibrary, type Entry } from "../core/actionLibrary";
import {
  CUSTOM_ACTION_ICONS,
  MAX_RING_SNAPSHOTS,
  computeRecipeDiff,
  createCustomLibraryAction,
  customActionToSlot,
  filterCustomLibraryActions,
  validateCustomLibraryAction,
  type CustomLibraryAction,
  type CustomLibraryActionDraft,
  type CustomLibraryActionType,
  type RecipeSlotDiffStatus,
  type RingSnapshot,
} from "../core/libraryWorkspace";
import { getSlotClockLabel } from "../core/radialGeometry";
import type { ActionIconId, OrbitConfigV1, RingActionConfig } from "../core/types";
import type { RingProfile } from "../core/workspaceStore";
import { ORBIT_RECIPES, type OrbitRecipe } from "../data/orbitRecipes";
import { useLanguage } from "../locales/LanguageContext";
import { ActionIcon } from "./ActionIcon";
import { OrbitConfirmModal } from "./OrbitConfirmModal";
import { OrbitTabs } from "./OrbitTabs";

export type LibraryMainTab = "actions" | "recipes" | "snapshots";

interface LibraryPanelProps {
  config: OrbitConfigV1;
  profiles: RingProfile[];
  activeProfileId: string;
  favoriteTargets: string[];
  recentTargets: string[];
  customActions: CustomLibraryAction[];
  ringSnapshots: RingSnapshot[];
  initialTab?: LibraryMainTab;
  activeTab?: LibraryMainTab;
  onTabChange?: (tab: LibraryMainTab) => void;
  createCustomSignal?: number;
  onCreateSignalConsumed?: () => void;
  onSelectProfile: (profileId: string) => void;
  onToggleFavorite: (target: string) => void;
  onAssignToSlot: (slotIndex: number, nextSlot: RingActionConfig, targetId: string) => void;
  onSaveCustomAction: (action: CustomLibraryAction, isEdit: boolean) => void;
  onDeleteCustomAction: (actionId: string, label: string) => void;
  onApplyRecipe: (recipe: OrbitRecipe) => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: RingSnapshot) => void;
  onDeleteSnapshot: (snapshot: RingSnapshot) => void;
  canUndoRecipe: boolean;
  onUndoRecipe: () => void;
  canUndoRing: boolean;
  onUndoRing: () => void;
}

type FilterView = "all" | "custom" | "favorites" | "recents" | "in-ring";

type PreviewItem =
  | { kind: "builtin"; entry: Entry; label: string; target: string }
  | { kind: "custom"; action: CustomLibraryAction; label: string; target: string };

type PendingModalConfirm =
  | { kind: "apply-recipe"; recipe: OrbitRecipe; replaceCount: number; lockedCount: number; slotCountChange: string | null }
  | { kind: "delete-custom"; action: CustomLibraryAction }
  | { kind: "restore-snapshot"; snapshot: RingSnapshot }
  | { kind: "delete-snapshot"; snapshot: RingSnapshot }
  | null;

const CATEGORY_EN: Record<string, string> = {
  Todas: "All",
  "Meus comandos": "My commands",
  Windows: "Windows",
  Edição: "Editing",
  Navegador: "Browser",
  Janelas: "Windows Mgmt",
  Áudio: "Audio",
  Navegação: "Navigation",
  Orbit: "Saturnus",
};

const EMPTY_DRAFT: CustomLibraryActionDraft = {
  label: "",
  target: "",
  type: "keyboard-shortcut",
  category: "Meus comandos",
  icon: "bolt",
  parameters: "",
  hint: "",
};

function formatTimestamp(iso: string, language: "pt-BR" | "en-US"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function LibraryPanel({
  config,
  profiles,
  activeProfileId,
  favoriteTargets,
  recentTargets,
  customActions,
  ringSnapshots,
  initialTab = "actions",
  activeTab: controlledTab,
  onTabChange,
  createCustomSignal = 0,
  onCreateSignalConsumed,
  onSelectProfile,
  onToggleFavorite,
  onAssignToSlot,
  onSaveCustomAction,
  onDeleteCustomAction,
  onApplyRecipe,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  canUndoRecipe,
  onUndoRecipe,
  canUndoRing,
  onUndoRing,
}: LibraryPanelProps) {
  const { language, l } = useLanguage();
  const [internalTab, setInternalTab] = useState<LibraryMainTab>(initialTab);
  const mainTab = controlledTab ?? internalTab;
  const setMainTab = (next: LibraryMainTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [query, setQuery] = useState("");
  const [view, setView] = useState<FilterView>("all");
  const [category, setCategory] = useState<string>("Todas");
  const [targetSlotIdx, setTargetSlotIdx] = useState(0);
  const [previewItem, setPreviewItem] = useState<PreviewItem | null>(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(ORBIT_RECIPES[0].id);
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [pendingConfirm, setPendingConfirm] = useState<PendingModalConfirm>(null);

  // Custom action editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<CustomLibraryAction | null>(null);
  const [draft, setDraft] = useState<CustomLibraryActionDraft>(EMPTY_DRAFT);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const editorTitleId = useId();

  useEffect(() => {
    if (!createCustomSignal) return;
    setEditingAction(null);
    setDraft({
      ...EMPTY_DRAFT,
      category: language === "en-US" ? "My commands" : "Meus comandos",
    });
    setFormErrors([]);
    setEditorOpen(true);
    onCreateSignalConsumed?.();
  }, [createCustomSignal, language, onCreateSignalConsumed]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setEditorOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [editorOpen]);

  const safeSlotIdx = Math.min(targetSlotIdx, Math.max(0, config.slots.length - 1));
  const currentSlot = config.slots[safeSlotIdx];

  const categories = useMemo(() => {
    const set = new Set<string>(["Todas"]);
    if (customActions.length > 0) set.add("Meus comandos");
    for (const item of library) set.add(item[2]);
    for (const custom of customActions) set.add(custom.category);
    return Array.from(set);
  }, [customActions]);

  const filteredCustom = useMemo(() => {
    const base = filterCustomLibraryActions(customActions, query, category);
    return base.filter((item) => {
      if (view === "favorites") return favoriteTargets.includes(item.target);
      if (view === "recents") return recentTargets.includes(item.target);
      if (view === "in-ring") return config.slots.some((s) => s.target === item.target);
      return true;
    });
  }, [customActions, query, category, view, favoriteTargets, recentTargets, config.slots]);

  const filteredBuiltin = useMemo(() => {
    if (view === "custom") return [];
    if (category === "Meus comandos") return [];
    const base = searchLibrary(query);
    return base.filter((entry) => {
      const [, target, group] = entry;
      if (category !== "Todas" && group !== category) return false;
      if (view === "favorites") return favoriteTargets.includes(target);
      if (view === "recents") return recentTargets.includes(target);
      if (view === "in-ring") return config.slots.some((s) => s.target === target);
      return true;
    });
  }, [query, category, view, favoriteTargets, recentTargets, config.slots]);

  const totalFilteredCount = filteredCustom.length + filteredBuiltin.length;

  const selectedRecipe =
    ORBIT_RECIPES.find((r) => r.id === selectedRecipeId) ?? ORBIT_RECIPES[0];

  const recipeDiff = useMemo(
    () => computeRecipeDiff(config, selectedRecipe, language),
    [config, selectedRecipe, language],
  );

  const openEditCustom = (action: CustomLibraryAction) => {
    setEditingAction(action);
    setDraft({
      label: action.label,
      target: action.target,
      type: action.type,
      category: action.category,
      icon: action.icon,
      parameters: action.parameters,
      hint: action.hint,
    });
    setFormErrors([]);
    setEditorOpen(true);
  };

  const handleSaveCustom = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateCustomLibraryAction(
      draft,
      customActions,
      editingAction?.id,
      language,
    );
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    const saved = createCustomLibraryAction(validation.normalized, editingAction);
    onSaveCustomAction(saved, editingAction !== null);
    setEditorOpen(false);
    setEditingAction(null);
    setFormErrors([]);
  };

  const handleConfirmAssign = (item: PreviewItem) => {
    if (!currentSlot || currentSlot.locked) return;
    const assigned =
      item.kind === "builtin"
        ? assignEntry(currentSlot, item.entry)
        : customActionToSlot(currentSlot, item.action);
    onAssignToSlot(safeSlotIdx, assigned, item.target);
    setPreviewItem(null);
  };

  const handleConfirmModal = () => {
    if (!pendingConfirm) return;
    if (pendingConfirm.kind === "apply-recipe") {
      onApplyRecipe(pendingConfirm.recipe);
    } else if (pendingConfirm.kind === "delete-custom") {
      onDeleteCustomAction(pendingConfirm.action.id, pendingConfirm.action.label);
    } else if (pendingConfirm.kind === "restore-snapshot") {
      onRestoreSnapshot(pendingConfirm.snapshot);
    } else if (pendingConfirm.kind === "delete-snapshot") {
      onDeleteSnapshot(pendingConfirm.snapshot);
    }
    setPendingConfirm(null);
  };

  const getDiffStatusLabel = (status: RecipeSlotDiffStatus) => {
    switch (status) {
      case "replace":
        return l("Substituir", "Replace");
      case "unchanged":
        return l("Sem alteração", "Unchanged");
      case "locked":
        return l("Bloqueada", "Locked");
      case "keep":
        return l("Mantida", "Kept");
    }
  };

  const getSnapshotReasonLabel = (reason: RingSnapshot["reason"]) => {
    switch (reason) {
      case "manual":
        return l("Manual", "Manual");
      case "before-recipe":
        return l("Antes de pacote", "Before recipe");
      case "before-restore":
        return l("Antes de restaurar", "Before restore");
    }
  };

  const getTypeTargetPlaceholder = (type: CustomLibraryActionType) => {
    switch (type) {
      case "keyboard-shortcut":
        return l("Ex.: Ctrl+Shift+S", "e.g. Ctrl+Shift+S");
      case "open-url":
        return l("Ex.: https://example.com ou clipboard", "e.g. https://example.com or clipboard");
      case "open-directory":
        return l("Ex.: %USERPROFILE%\\Documents", "e.g. %USERPROFILE%\\Documents");
      case "system-tool":
        return l("Ex.: notepad ou calculator", "e.g. notepad or calculator");
      case "custom-command":
        return l("Ex.: C:\\Apps\\tool.exe (sem shell)", "e.g. C:\\Apps\\tool.exe (no shell)");
    }
  };

  const getTypeLabel = (type: CustomLibraryActionType) => {
    switch (type) {
      case "keyboard-shortcut":
        return l("Atalho de teclado", "Keyboard shortcut");
      case "open-url":
        return l("Abrir URL", "Open URL");
      case "open-directory":
        return l("Abrir pasta", "Open folder");
      case "system-tool":
        return l("Ferramenta do sistema", "System tool");
      case "custom-command":
        return l("Comando personalizado", "Custom command");
    }
  };

  return (
    <div className="form-stack">
      <OrbitTabs
        ariaLabel={l("Seções da Biblioteca", "Library sections")}
        activeId={mainTab}
        onSelect={setMainTab}
        items={[
          {
            id: "actions",
            label: l(
              `Ações (${library.length + customActions.length})`,
              `Actions (${library.length + customActions.length})`,
            ),
          },
          {
            id: "recipes",
            label: l(
              `Pacotes · Saturnus Recipes (${ORBIT_RECIPES.length})`,
              `Packages · Saturnus Recipes (${ORBIT_RECIPES.length})`,
            ),
          },
          {
            id: "snapshots",
            label: l(
              `Snapshots (${ringSnapshots.length})`,
              `Snapshots (${ringSnapshots.length})`,
            ),
          },
        ]}
      />

      {mainTab === "actions" && (
        <>
          <div className="lib-target-bar" role="region" aria-label={l("Destino no anel", "Ring assignment target")}>
            <span className="lib-target-label">{l("Destino", "Target")}</span>
            <select
              id="lib-profile-select"
              className="select lib-target-select"
              aria-label={l("Perfil de destino", "Target profile")}
              value={activeProfileId}
              onChange={(e) => onSelectProfile(e.target.value)}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.slotCount})
                </option>
              ))}
            </select>
            <span className="lib-target-sep" aria-hidden="true">→</span>
            <select
              id="lib-slot-select"
              className="select lib-target-select lib-target-select--slot"
              aria-label={l("Posição de destino no anel", "Target ring slot")}
              value={safeSlotIdx}
              onChange={(e) => setTargetSlotIdx(Number(e.target.value))}
            >
              {config.slots.map((slot, idx) => (
                <option key={`${slot.id}-${idx}`} value={idx}>
                  {idx + 1}. {getSlotClockLabel(idx, config.slotCount)} —{" "}
                  {slot.type === "empty" ? l("Livre", "Empty") : slot.label}
                  {slot.locked ? l(" (Bloqueada)", " (Locked)") : ""}
                </option>
              ))}
            </select>
            {canUndoRing && (
              <button type="button" className="btn btn--sm lib-target-undo" onClick={onUndoRing}>
                {l("Desfazer última", "Undo last")}
              </button>
            )}
          </div>

          {previewItem && currentSlot && (
            <div className="notice">
              <span className="notice-title">
                {l("Prévia antes de substituir", "Preview before replacing")}
              </span>
              <span>
                {l("Posição", "Slot")} {safeSlotIdx + 1} (
                {getSlotClockLabel(safeSlotIdx, config.slotCount)}):{" "}
                <strong>{currentSlot.type === "empty" ? l("Livre", "Empty") : currentSlot.label}</strong>{" "}
                → <strong>{previewItem.label}</strong> ({previewItem.target})
              </span>
              <div className="ring-reorder-group" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={Boolean(currentSlot.locked)}
                  onClick={() => handleConfirmAssign(previewItem)}
                >
                  {l("Confirmar substituição", "Confirm replacement")}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setPreviewItem(null)}
                >
                  {l("Cancelar", "Cancel")}
                </button>
              </div>
            </div>
          )}

          <section className="panel form-stack">
            <div className="lib-toolbar">
              <div className="field" style={{ flex: 1, minWidth: 220 }}>
                <label className="field-label" htmlFor="library-search-input">
                  {l("Buscar ações", "Search actions")}
                </label>
                <input
                  id="library-search-input"
                  type="search"
                  className="input"
                  title={l(
                    "Aceita sinônimos, busca sem acento e pequenos erros de digitação",
                    "Supports synonyms, accent-insensitive queries, and minor typos",
                  )}
                  placeholder={l(
                    "Ex.: print, colar texto, reabrir aba, meus comandos...",
                    "e.g. screenshot, paste text, reopen tab, custom command...",
                  )}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div
                className="segmented"
                role="group"
                aria-label={l("Filtro de visualização", "View filter")}
              >
                {(
                  [
                    ["all", l("Todas", "All")],
                    [
                      "custom",
                      l(
                        `Personalizados (${customActions.length})`,
                        `Custom (${customActions.length})`,
                      ),
                    ],
                    [
                      "favorites",
                      l(`Favoritos (${favoriteTargets.length})`, `Favorites (${favoriteTargets.length})`),
                    ],
                    ["recents", l("Recentes", "Recent")],
                    ["in-ring", l("No anel", "In ring")],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="segmented"
              role="group"
              aria-label={l("Categorias da biblioteca", "Library categories")}
            >
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="segmented-btn"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {language === "en-US" ? (CATEGORY_EN[cat] ?? cat) : cat === "Orbit" ? "Saturnus" : cat}
                </button>
              ))}
            </div>

            <div className="meta-inline">
              <span className="mono-tabular">
                {totalFilteredCount} {l("ações disponíveis", "actions available")}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {l(
                  "Clique em “+ Adicionar” para pré-visualizar no destino acima",
                  "Click “+ Add” to preview in the target slot above",
                )}
              </span>
            </div>

            {totalFilteredCount === 0 ? (
              <div className="notice">
                <span className="notice-title">{l("Nenhuma ação encontrada", "No actions found")}</span>
                <span>
                  {view === "custom"
                    ? l(
                        "Você ainda não criou comandos personalizados neste filtro. Clique em “Criar ação”.",
                        "No custom commands match this filter yet. Click “Create action”.",
                      )
                    : l(
                        "Tente outro termo como “captura”, “colar”, “aba” ou limpe os filtros.",
                        "Try another term such as “capture”, “paste”, “tab”, or clear filters.",
                      )}
                </span>
              </div>
            ) : (
              <div className="lib-actions-grid">
                {filteredCustom.map((action) => {
                  const isFav = favoriteTargets.includes(action.target);
                  return (
                    <div key={action.id} className="item-row item-row--custom">
                      <div className="item-row-main">
                        <span className="item-row-icon" aria-hidden="true">
                          <ActionIcon id={action.icon} size={17} />
                        </span>
                        <div className="item-row-copy">
                          <span className="item-row-title">
                            {action.label}{" "}
                            <span className="lib-tag">{l("Personalizado", "Custom")}</span>
                          </span>
                          <span className="item-row-sub">
                            <span className="mono-tabular">{action.target}</span> ·{" "}
                            {action.category}
                          </span>
                        </div>
                      </div>
                      <div className="item-row-actions">
                        <button
                          type="button"
                          className="star-btn"
                          aria-pressed={isFav}
                          aria-label={
                            isFav
                              ? l(
                                  `Remover ${action.label} dos favoritos`,
                                  `Remove ${action.label} from favorites`,
                                )
                              : l(`Favoritar ${action.label}`, `Favorite ${action.label}`)
                          }
                          onClick={() => onToggleFavorite(action.target)}
                        >
                          {isFav ? "★" : "☆"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => openEditCustom(action)}
                        >
                          {l("Editar", "Edit")}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm lib-danger-text"
                          onClick={() => setPendingConfirm({ kind: "delete-custom", action })}
                        >
                          {l("Excluir", "Delete")}
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm lib-add-btn"
                          title={l("Adicionar ao anel", "Add to ring")}
                          aria-label={l(`Adicionar ${action.label} ao anel`, `Add ${action.label} to ring`)}
                          onClick={() =>
                            setPreviewItem({
                              kind: "custom",
                              action,
                              label: action.label,
                              target: action.target,
                            })
                          }
                        >
                          {l("+ Adicionar", "+ Add")}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredBuiltin.map((entry) => {
                  const [label, target, group, icon] = entry;
                  const isFav = favoriteTargets.includes(target);
                  return (
                    <div key={`${label}-${target}`} className="item-row lib-action-card">
                      <div className="item-row-main">
                        <span className="item-row-icon" aria-hidden="true">
                          <ActionIcon id={icon} size={16} />
                        </span>
                        <div className="item-row-copy">
                          <span className="item-row-title">{label}</span>
                          <span className="item-row-sub">
                            <span className="mono-tabular">{target}</span> ·{" "}
                            {language === "en-US" ? (CATEGORY_EN[group] ?? group) : group === "Orbit" ? "Saturnus" : group}
                          </span>
                        </div>
                      </div>
                      <div className="item-row-actions">
                        <button
                          type="button"
                          className="star-btn"
                          aria-pressed={isFav}
                          aria-label={
                            isFav
                              ? l(`Remover ${label} dos favoritos`, `Remove ${label} from favorites`)
                              : l(`Favoritar ${label}`, `Favorite ${label}`)
                          }
                          onClick={() => onToggleFavorite(target)}
                        >
                          {isFav ? "★" : "☆"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm lib-add-btn"
                          title={l("Adicionar ao anel", "Add to ring")}
                          aria-label={l(`Adicionar ${label} ao anel`, `Add ${label} to ring`)}
                          onClick={() =>
                            setPreviewItem({ kind: "builtin", entry, label, target })
                          }
                        >
                          {l("+ Adicionar", "+ Add")}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {mainTab === "recipes" && (
        <div className="split-grid--sidebar lib-recipes-grid">
          <section className="panel form-stack lib-recipes-sidebar" aria-label={l("Pacotes Saturnus Recipes", "Saturnus Recipes packages")}>
            <div>
              <h2 className="panel-title">Saturnus Recipes</h2>
              <p className="panel-desc">
                {l(
                  "11 pacotes neutros com comparação lado a lado e desfazer rápido.",
                  "11 neutral packs with side-by-side comparison and quick undo.",
                )}
              </p>
            </div>
            <div className="item-list lib-recipes-list">
              {ORBIT_RECIPES.map((recipe) => (
                <button
                  key={recipe.id}
                  type="button"
                  className="item-row lib-recipe-item"
                  data-active={selectedRecipe.id === recipe.id}
                  style={{ cursor: "pointer", textAlign: "left" }}
                  onClick={() => setSelectedRecipeId(recipe.id)}
                >
                  <div className="item-row-copy">
                    <span className="item-row-title">
                      {language === "en-US" ? recipe.nameEn : recipe.namePt}
                    </span>
                    <span className="item-row-sub">
                      {recipe.suggestedActions.length} {l("ações", "actions")} ·{" "}
                      {recipe.slotCount} {l("posições", "slots")}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="panel form-stack" aria-label={l("Comparação e prévia do pacote", "Package comparison and preview")}>
            <div className="panel-header" style={{ marginBottom: 4 }}>
              <div>
                <h2 className="panel-title">
                  {language === "en-US" ? selectedRecipe.nameEn : selectedRecipe.namePt}
                </h2>
                <p className="panel-desc">
                  {language === "en-US"
                    ? selectedRecipe.descriptionEn
                    : selectedRecipe.descriptionPt}
                </p>
              </div>
              <div className="ring-reorder-group">
                {canUndoRecipe && (
                  <button type="button" className="btn btn--sm" onClick={onUndoRecipe}>
                    {l("Desfazer aplicação", "Undo last apply")}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() =>
                    setPendingConfirm({
                      kind: "apply-recipe",
                      recipe: selectedRecipe,
                      replaceCount: recipeDiff.replaceCount,
                      lockedCount: recipeDiff.lockedCount,
                      slotCountChange: recipeDiff.willChangeSlotCount
                        ? `${recipeDiff.currentSlotCount} → ${recipeDiff.nextSlotCount}`
                        : null,
                    })
                  }
                >
                  {l("Aplicar pacote...", "Apply package...")}
                </button>
              </div>
            </div>

            <div className="lib-diff-summary" aria-label={l("Resumo das alterações", "Change summary")}>
              <span className="lib-diff-stat" data-status="replace">
                {recipeDiff.replaceCount} {l("substituir", "to replace")}
              </span>
              <span className="lib-diff-sep" aria-hidden="true">·</span>
              <span className="lib-diff-stat" data-status="unchanged">
                {recipeDiff.unchangedCount} {l("iguais", "unchanged")}
              </span>
              {recipeDiff.lockedCount > 0 && (
                <>
                  <span className="lib-diff-sep" aria-hidden="true">·</span>
                  <span className="lib-diff-stat" data-status="locked">
                    {recipeDiff.lockedCount} {l("bloqueadas", "locked")}
                  </span>
                </>
              )}
              {recipeDiff.keepCount > 0 && (
                <>
                  <span className="lib-diff-sep" aria-hidden="true">·</span>
                  <span className="lib-diff-stat" data-status="keep">
                    {recipeDiff.keepCount} {l("mantidas", "kept")}
                  </span>
                </>
              )}
              {recipeDiff.willChangeSlotCount && (
                <>
                  <span className="lib-diff-sep" aria-hidden="true">·</span>
                  <span className="lib-diff-stat" data-status="count">
                    {l("Tamanho", "Size")}: {recipeDiff.currentSlotCount} →{" "}
                    {recipeDiff.nextSlotCount}
                  </span>
                </>
              )}
            </div>

            <div className="meta-inline">
              <span>
                {l("Compatibilidade", "Compatibility")}:{" "}
                {language === "en-US"
                  ? selectedRecipe.compatibilityEn
                  : selectedRecipe.compatibilityPt}
              </span>
            </div>
            <p className="field-hint" style={{ margin: 0 }}>
              {language === "en-US"
                ? selectedRecipe.dependenciesEn
                : selectedRecipe.dependenciesPt}
            </p>

            <div className="lib-diff-list" role="region" aria-label={l("Comparação posição por posição", "Slot-by-slot comparison")}>
              <div className="lib-diff-header">
                <span>{l("Posição", "Slot")}</span>
                <span>{l("Anel atual", "Current ring")}</span>
                <span aria-hidden="true" />
                <span>{l("Com este pacote", "With this pack")}</span>
                <span>{l("Estado", "Status")}</span>
              </div>
              {recipeDiff.rows.map((row) => (
                <div
                  key={`${selectedRecipe.id}-${row.slotIndex}`}
                  className="lib-diff-row"
                  data-status={row.status}
                >
                  <span className="lib-diff-slot mono-tabular">
                    <strong>{row.slotIndex + 1}</strong>{" "}
                    <span className="lib-diff-clock">
                      {getSlotClockLabel(row.slotIndex, config.slotCount)}
                    </span>
                  </span>
                  <div className="lib-diff-cell">
                    <span className="lib-diff-label">{row.currentLabel}</span>
                    {row.currentTarget && (
                      <span className="lib-diff-target mono-tabular">{row.currentTarget}</span>
                    )}
                  </div>
                  <span className="lib-diff-arrow" aria-hidden="true">
                    →
                  </span>
                  <div className="lib-diff-cell">
                    <span className="lib-diff-label lib-diff-label--next">
                      <ActionIcon id={row.nextIcon} size={14} />
                      {row.status === "locked" ? row.currentLabel : row.nextLabel}
                    </span>
                    <span className="lib-diff-target mono-tabular">
                      {row.status === "locked"
                        ? l("Protegida por bloqueio", "Protected by lock")
                        : row.nextTarget || l("Livre", "Empty")}
                    </span>
                  </div>
                  <span className="lib-diff-status" data-status={row.status}>
                    {getDiffStatusLabel(row.status)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {mainTab === "snapshots" && (
        <div className="form-stack">
          <section className="panel form-stack" aria-label={l("Snapshots locais do anel", "Local ring snapshots")}>
            <div className="panel-header" style={{ marginBottom: 4 }}>
              <div>
                <h2 className="panel-title">
                  {l("Histórico local de snapshots", "Local snapshot history")}
                </h2>
                <p className="panel-desc">
                  {l(
                    `Salva cópias locais das posições do anel (até ${MAX_RING_SNAPSHOTS} snapshots) antes de aplicar pacotes ou quando você desejar.`,
                    `Saves local copies of your ring layout (up to ${MAX_RING_SNAPSHOTS} snapshots) before applying packs or anytime on demand.`,
                  )}
                </p>
              </div>
              {canUndoRing && (
                <button type="button" className="btn btn--sm" onClick={onUndoRing}>
                  {l("Desfazer última edição", "Undo last edit")}
                </button>
              )}
            </div>

            <form
              className="lib-snapshot-form"
              onSubmit={(event) => {
                event.preventDefault();
                onSaveSnapshot(snapshotLabel.trim());
                setSnapshotLabel("");
              }}
            >
              <input
                id="library-panel-field-1"
                type="text"
                className="input"
                maxLength={48}
                aria-label={l("Nome opcional do snapshot", "Optional snapshot name")}
                placeholder={l(
                  "Nome do snapshot (ex.: Antes de ajustar atalhos)",
                  "Snapshot name (e.g. Before tweaking shortcuts)",
                )}
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
              />
              <button type="submit" className="btn btn--primary btn--sm" style={{ whiteSpace: "nowrap" }}>
                {l("Salvar snapshot agora", "Save snapshot now")}
              </button>
            </form>
          </section>

          <section className="panel form-stack">
            {ringSnapshots.length === 0 ? (
              <div className="notice">
                <span className="notice-title">
                  {l("Nenhum snapshot salvo ainda", "No snapshots saved yet")}
                </span>
                <span>
                  {l(
                    "Crie um ponto de restauração acima ou aplique um pacote Saturnus Recipes para gerar um snapshot automático.",
                    "Create a restore point above or apply a Saturnus Recipes pack to generate an automatic snapshot.",
                  )}
                </span>
              </div>
            ) : (
              <div className="item-list">
                {ringSnapshots.map((snapshot) => {
                  const filledNames = snapshot.slots
                    .filter((s) => s.type !== "empty")
                    .map((s) => s.label)
                    .slice(0, 6);
                  return (
                    <div key={snapshot.id} className="item-row item-row--snapshot">
                      <div className="item-row-copy" style={{ minWidth: 0 }}>
                        <span className="item-row-title">
                          {snapshot.label}{" "}
                          <span className="lib-tag" data-reason={snapshot.reason}>
                            {getSnapshotReasonLabel(snapshot.reason)}
                          </span>
                        </span>
                        <span className="item-row-sub mono-tabular">
                          {formatTimestamp(snapshot.createdAt, language)} · {snapshot.profileName} ·{" "}
                          {snapshot.slotCount} {l("posições", "slots")}
                        </span>
                        {filledNames.length > 0 && (
                          <span className="lib-snapshot-slots">
                            {filledNames.join(" · ")}
                            {snapshot.slots.filter((s) => s.type !== "empty").length > 6
                              ? " · …"
                              : ""}
                          </span>
                        )}
                      </div>
                      <div className="item-row-actions">
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => setPendingConfirm({ kind: "restore-snapshot", snapshot })}
                        >
                          {l("Restaurar", "Restore")}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm lib-danger-text"
                          onClick={() => setPendingConfirm({ kind: "delete-snapshot", snapshot })}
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
        </div>
      )}

      {/* Custom Library Command Create / Edit Modal */}
      {editorOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setEditorOpen(false);
            }}
          >
            <form
              className="modal-card modal-card--compact lib-editor-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby={editorTitleId}
              onSubmit={handleSaveCustom}
            >
              <div>
                <h2 className="panel-title" id={editorTitleId}>
                  {editingAction
                    ? l("Editar comando personalizado", "Edit custom command")
                    : l("Novo comando personalizado", "New custom command")}
                </h2>
                <p className="panel-desc">
                  {l(
                    "Salvo localmente na sua biblioteca. Interpretadores de shell e URLs inseguras são bloqueados automaticamente.",
                    "Saved locally in your library. Shell interpreters and unsafe URLs are blocked automatically.",
                  )}
                </p>
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="custom-cmd-label">
                    {l("Nome no anel", "Ring label")}{" "}
                    <span className="mono-tabular" style={{ opacity: 0.7 }}>
                      ({draft.label.length}/22)
                    </span>
                  </label>
                  <input
                    id="custom-cmd-label"
                    type="text"
                    className="input"
                    maxLength={22}
                    required
                    placeholder={l("Ex.: Abrir docs", "e.g. Open docs")}
                    value={draft.label}
                    onChange={(e) => setDraft((prev) => ({ ...prev, label: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="custom-cmd-type">
                    {l("Tipo de ação", "Action type")}
                  </label>
                  <select
                    id="custom-cmd-type"
                    className="select"
                    value={draft.type}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        type: e.target.value as CustomLibraryActionType,
                      }))
                    }
                  >
                    {(
                      [
                        "keyboard-shortcut",
                        "open-url",
                        "open-directory",
                        "system-tool",
                        "custom-command",
                      ] as const
                    ).map((t) => (
                      <option key={t} value={t}>
                        {getTypeLabel(t)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="custom-cmd-target">
                  {l("Destino / atalho / URL", "Target / shortcut / URL")}
                </label>
                <input
                  id="custom-cmd-target"
                  type="text"
                  className="input"
                  required
                  placeholder={getTypeTargetPlaceholder(draft.type)}
                  value={draft.target}
                  onChange={(e) => setDraft((prev) => ({ ...prev, target: e.target.value }))}
                />
              </div>

              {draft.type === "custom-command" && (
                <div className="field">
                  <label className="field-label" htmlFor="custom-cmd-params">
                    {l("Parâmetros opcionais", "Optional parameters")}
                  </label>
                  <input
                    id="custom-cmd-params"
                    type="text"
                    className="input"
                    placeholder={l("Ex.: --profile work", "e.g. --profile work")}
                    value={draft.parameters}
                    onChange={(e) => setDraft((prev) => ({ ...prev, parameters: e.target.value }))}
                  />
                </div>
              )}

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="custom-cmd-category">
                    {l("Categoria", "Category")}
                  </label>
                  <input
                    id="custom-cmd-category"
                    type="text"
                    className="input"
                    placeholder={l("Meus comandos", "My commands")}
                    value={draft.category}
                    onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="custom-cmd-hint">
                    {l("Dica curta (opcional)", "Short hint (optional)")}
                  </label>
                  <input
                    id="custom-cmd-hint"
                    type="text"
                    className="input"
                    maxLength={32}
                    placeholder={l("Ex.: Fluxo diário", "e.g. Daily flow")}
                    value={draft.hint}
                    onChange={(e) => setDraft((prev) => ({ ...prev, hint: e.target.value }))}
                  />
                </div>
              </div>

              <div className="field">
                <span className="field-label">{l("Ícone", "Icon")}</span>
                <div className="lib-icon-grid" role="group" aria-label={l("Escolher ícone", "Choose icon")}>
                  {CUSTOM_ACTION_ICONS.map((iconId: ActionIconId) => (
                    <button
                      key={iconId}
                      type="button"
                      className="lib-icon-btn"
                      aria-pressed={draft.icon === iconId}
                      aria-label={iconId}
                      onClick={() => setDraft((prev) => ({ ...prev, icon: iconId }))}
                    >
                      <ActionIcon id={iconId} size={16} />
                    </button>
                  ))}
                </div>
              </div>

              {formErrors.length > 0 && (
                <div className="notice notice--error" role="alert">
                  <span className="notice-title">
                    {l("Revise os campos antes de salvar", "Review fields before saving")}
                  </span>
                  {formErrors.map((err, i) => (
                    <span key={i}>{err}</span>
                  ))}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setEditorOpen(false)}
                >
                  {l("Cancelar", "Cancel")}
                </button>
                <button type="submit" className="btn btn--primary">
                  {editingAction
                    ? l("Salvar alterações", "Save changes")
                    : l("Criar comando", "Create command")}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {/* Standardized Centered Confirmation Modal */}
      <OrbitConfirmModal
        open={pendingConfirm !== null}
        tone={
          pendingConfirm?.kind === "delete-custom" || pendingConfirm?.kind === "delete-snapshot"
            ? "danger"
            : "default"
        }
        title={
          pendingConfirm?.kind === "apply-recipe"
            ? l(
                `Aplicar pacote "${pendingConfirm.recipe.namePt}"?`,
                `Apply pack "${pendingConfirm.recipe.nameEn}"?`,
              )
            : pendingConfirm?.kind === "delete-custom"
              ? l(
                  `Excluir comando "${pendingConfirm.action.label}"?`,
                  `Delete command "${pendingConfirm.action.label}"?`,
                )
              : pendingConfirm?.kind === "restore-snapshot"
                ? l(
                    `Restaurar snapshot "${pendingConfirm.snapshot.label}"?`,
                    `Restore snapshot "${pendingConfirm.snapshot.label}"?`,
                  )
                : pendingConfirm?.kind === "delete-snapshot"
                  ? l(
                      `Excluir snapshot "${pendingConfirm.snapshot.label}"?`,
                      `Delete snapshot "${pendingConfirm.snapshot.label}"?`,
                    )
                  : ""
        }
        description={
          pendingConfirm?.kind === "apply-recipe"
            ? l(
                `${pendingConfirm.replaceCount} ${pendingConfirm.replaceCount === 1 ? "posição será atualizada" : "posições serão atualizadas"}${pendingConfirm.lockedCount > 0 ? ` (${pendingConfirm.lockedCount} bloqueada(s) preservada(s))` : ""}${pendingConfirm.slotCountChange ? ` e o anel mudará de ${pendingConfirm.slotCountChange}` : ""}. Um snapshot local será salvo automaticamente antes da troca.`,
                `${pendingConfirm.replaceCount} ${pendingConfirm.replaceCount === 1 ? "slot will be updated" : "slots will be updated"}${pendingConfirm.lockedCount > 0 ? ` (${pendingConfirm.lockedCount} locked preserved)` : ""}${pendingConfirm.slotCountChange ? ` and ring size will change ${pendingConfirm.slotCountChange}` : ""}. A local snapshot will be saved automatically first.`,
              )
            : pendingConfirm?.kind === "delete-custom"
              ? l(
                  "O comando será removido da sua Biblioteca local. Posições do anel já configuradas com ele continuam intactas.",
                  "This command will be removed from your local Library. Existing ring slots using it remain intact.",
                )
              : pendingConfirm?.kind === "restore-snapshot"
                ? l(
                    `O anel atual será substituído pelas ${pendingConfirm.snapshot.slotCount} posições salvas em ${formatTimestamp(pendingConfirm.snapshot.createdAt, language)}. Um snapshot de segurança do estado atual será criado automaticamente.`,
                    `Your current ring will be replaced with the ${pendingConfirm.snapshot.slotCount} slots saved on ${formatTimestamp(pendingConfirm.snapshot.createdAt, language)}. A safety snapshot of your current state will be created automatically.`,
                  )
                : l(
                    "Este ponto de restauração será removido do histórico local.",
                    "This restore point will be removed from local history.",
                  )
        }
        confirmLabel={
          pendingConfirm?.kind === "apply-recipe"
            ? l("Confirmar e aplicar", "Confirm & apply")
            : pendingConfirm?.kind === "restore-snapshot"
              ? l("Restaurar snapshot", "Restore snapshot")
              : l("Excluir", "Delete")
        }
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={handleConfirmModal}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
