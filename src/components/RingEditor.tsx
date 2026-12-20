import { useMemo, useState } from "react";
import {
  createDefaultSlots,
  createEmptySlot,
  getHiddenSlotsOnResize,
  resizeRingSlotCount,
  swapRingSlots,
} from "../core/configStore";
import { getSlotClockLabel } from "../core/radialGeometry";
import {
  detectInternalShortcutConflicts,
  formatConflictUsages,
} from "../core/shortcutConflicts";
import type {
  OrbitConfigV1,
  RingActionConfig,
  RingSlotCount,
  SlotVisualState,
} from "../core/types";
import type { GesturesConfig, RingProfile } from "../core/workspaceStore";
import { useLanguage } from "../locales/LanguageContext";
import { ActionIcon } from "./ActionIcon";
import { ActionInspector } from "./ActionInspector";
import { OrbitConfirmModal } from "./OrbitConfirmModal";
import { RadialMenu } from "./RadialMenu";

interface RingEditorProps {
  config: OrbitConfigV1;
  profiles?: RingProfile[];
  activeProfileId?: string;
  gestures?: GesturesConfig | null;
  onSelectProfile?: (profileId: string) => void;
  onManageProfiles?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onOpenOverlayTest: () => void;
}

const SLOT_COUNT_OPTIONS: readonly { count: RingSlotCount; deg: number }[] = [
  { count: 4, deg: 90 },
  { count: 6, deg: 60 },
  { count: 8, deg: 45 },
];

export function RingEditor({
  config,
  profiles = [],
  activeProfileId = "global",
  gestures = null,
  onSelectProfile,
  onManageProfiles,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onUpdateConfig,
}: RingEditorProps) {
  const { language, l } = useLanguage();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [pendingResizeCount, setPendingResizeCount] = useState<RingSlotCount | null>(null);
  const [confirmRestoreAll, setConfirmRestoreAll] = useState(false);
  const [previewStateOverride, setPreviewStateOverride] = useState<SlotVisualState | "auto">("auto");
  const [previewToolsOpen, setPreviewToolsOpen] = useState(false);
  const [ringHoveredIndex, setRingHoveredIndex] = useState<number | null>(null);
  const [stripHoveredIndex, setStripHoveredIndex] = useState<number | null>(null);

  const shortcutConflicts = useMemo(
    () => detectInternalShortcutConflicts(config, gestures),
    [config, gestures],
  );

  const previewStates: readonly { id: SlotVisualState | "auto"; label: string }[] = [
    { id: "auto", label: l("Real", "Live") },
    { id: "confirmed", label: l("Confirmação", "Confirmed") },
    { id: "empty", label: l("Vazia", "Empty") },
    { id: "unavailable", label: l("Indisponível", "Unavailable") },
    { id: "locked", label: l("Bloqueada", "Locked") },
    { id: "error", label: l("Erro", "Error") },
  ];

  const safeIndex = Math.min(selectedIndex, config.slots.length - 1);
  const activeSlot = config.slots[safeIndex] ?? createEmptySlot(safeIndex);
  const currentProfile = profiles.find((p) => p.id === activeProfileId);

  const handleRequestResize = (nextCount: RingSlotCount) => {
    if (nextCount === config.slotCount) return;

    const hidden = getHiddenSlotsOnResize(config, nextCount);
    if (hidden.totalHidden > 0 && hidden.customizedHidden > 0) {
      setPendingResizeCount(nextCount);
      return;
    }

    const updated = resizeRingSlotCount(config, nextCount);
    setSelectedIndex((prev) => Math.min(prev, nextCount - 1));
    onUpdateConfig(
      updated,
      l(`Anel atualizado para ${nextCount} posições.`, `Ring updated to ${nextCount} slots.`),
    );
  };

  const confirmPendingResize = () => {
    if (pendingResizeCount === null) return;
    const updated = resizeRingSlotCount(config, pendingResizeCount);
    setSelectedIndex((prev) => Math.min(prev, pendingResizeCount - 1));
    onUpdateConfig(
      updated,
      l(
        `Anel ajustado para ${pendingResizeCount} posições (posições ocultas preservadas).`,
        `Ring resized to ${pendingResizeCount} slots (hidden slots archived).`,
      ),
    );
    setPendingResizeCount(null);
  };

  const handleSlotChange = (updatedSlot: RingActionConfig) => {
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = updatedSlot;
    onUpdateConfig({ ...config, slots: nextSlots }, l("Alterações salvas.", "Changes saved."));
  };

  const handleDuplicateSlot = () => {
    if (activeSlot.type === "empty") return;
    const emptyIdx = config.slots.findIndex((s) => s.type === "empty");
    const targetIdx = emptyIdx !== -1 ? emptyIdx : (safeIndex + 1) % config.slots.length;
    const nextSlots = [...config.slots];
    nextSlots[targetIdx] = {
      ...activeSlot,
      id: `${activeSlot.id}-copy-${Date.now().toString(36)}`,
      label: `${activeSlot.label} (${l("cópia", "copy")})`.slice(0, 22),
      locked: false,
    };
    setSelectedIndex(targetIdx);
    onUpdateConfig(
      { ...config, slots: nextSlots },
      l(
        `Ação duplicada para ${getSlotClockLabel(targetIdx, config.slotCount)}.`,
        `Action duplicated to ${getSlotClockLabel(targetIdx, config.slotCount)}.`,
      ),
    );
  };

  const handleClearSlot = () => {
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = createEmptySlot(safeIndex);
    onUpdateConfig(
      { ...config, slots: nextSlots },
      l(`Posição ${safeIndex + 1} liberada.`, `Slot ${safeIndex + 1} cleared.`),
    );
  };

  const handleRestoreSingleDefault = () => {
    const defaults = createDefaultSlots();
    const targetDefault = defaults[safeIndex];
    if (!targetDefault) return;
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = targetDefault;
    onUpdateConfig(
      { ...config, slots: nextSlots },
      l(`Posição ${safeIndex + 1} restaurada.`, `Slot ${safeIndex + 1} restored.`),
    );
  };

  const handleMoveSlot = (direction: -1 | 1) => {
    const targetIndex = (safeIndex + direction + config.slots.length) % config.slots.length;
    const updated = swapRingSlots(config, safeIndex, targetIndex);
    setSelectedIndex(targetIndex);
    onUpdateConfig(
      updated,
      l(
        `Posição movida para ${getSlotClockLabel(targetIndex, config.slotCount)}.`,
        `Slot moved to ${getSlotClockLabel(targetIndex, config.slotCount)}.`,
      ),
    );
  };

  const performSlotSwap = (fromIndex: number, targetIndex: number) => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    if (fromIndex === targetIndex || fromIndex < 0 || fromIndex >= config.slots.length) {
      return;
    }
    const updated = swapRingSlots(config, fromIndex, targetIndex);
    setSelectedIndex(targetIndex);
    onUpdateConfig(
      updated,
      l(
        `Posições ${fromIndex + 1} e ${targetIndex + 1} trocadas.`,
        `Slots ${fromIndex + 1} and ${targetIndex + 1} swapped.`,
      ),
    );
  };

  const handleSwapDrop = (targetIndex: number, transferRaw?: string) => {
    const parsed = transferRaw && transferRaw !== "" ? Number(transferRaw) : Number.NaN;
    const fromIndex =
      draggedIndex !== null ? draggedIndex : Number.isInteger(parsed) ? parsed : null;
    if (fromIndex === null) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    performSlotSwap(fromIndex, targetIndex);
  };

  const handleRestoreAllDefaults = () => {
    onUpdateConfig(
      {
        ...config,
        slotCount: 8,
        slots: createDefaultSlots(),
        slotArchive: {},
      },
      l("As 8 ações padrão foram restauradas.", "All 8 default actions restored."),
    );
    setSelectedIndex(0);
    setConfirmRestoreAll(false);
  };

  const pendingHiddenSummary =
    pendingResizeCount !== null ? getHiddenSlotsOnResize(config, pendingResizeCount) : null;

  return (
    <div>
      {profiles.length > 0 && (
        <div className="profile-toolbar" aria-label={l("Perfil ativo e histórico de edições", "Active profile & edit history")}>
          <div className="profile-toolbar-left">
            <label className="field-label" htmlFor="ring-profile-select">
              {l("Perfil ativo", "Active profile")}
            </label>
            <select
              id="ring-profile-select"
              className="select"
              style={{ width: "auto", minWidth: 190 }}
              value={activeProfileId}
              onChange={(e) => onSelectProfile?.(e.target.value)}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.slotCount} {l("posições", "slots")})
                </option>
              ))}
            </select>
            {currentProfile && currentProfile.executables.length > 0 && (
              <span className="meta-inline mono-tabular">
                {currentProfile.executables.slice(0, 2).join(", ")}
              </span>
            )}
            {onManageProfiles && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onManageProfiles}
              >
                {l("Gerenciar perfis", "Manage profiles")}
              </button>
            )}
          </div>

          <div className="ring-reorder-group">
            <button
              type="button"
              className="btn btn--sm"
              disabled={!canUndo}
              onClick={onUndo}
              title={l("Desfazer última alteração no anel (Ctrl+Z)", "Undo last ring change (Ctrl+Z)")}
            >
              {l("Desfazer", "Undo")}
            </button>
            <button
              type="button"
              className="btn btn--sm"
              disabled={!canRedo}
              onClick={onRedo}
              title={l("Refazer alteração no anel (Ctrl+Y)", "Redo ring change (Ctrl+Y)")}
            >
              {l("Refazer", "Redo")}
            </button>
          </div>
        </div>
      )}

      <div className="ring-editor-grid">
        <section className="panel ring-stage-panel" aria-label={l("Prévia interativa do anel", "Interactive ring preview")}>
          <div className="ring-stage-toolbar">
            <div>
              <h2 className="panel-title">{l("Prévia do anel", "Ring preview")}</h2>
              <div className="meta-inline">
                <span>
                  {config.slotCount} {l("posições", "slots")}
                </span>
                <span aria-hidden="true">·</span>
                <span className="mono-tabular">
                  {360 / config.slotCount}° {l("por setor", "per sector")}
                </span>
                <span aria-hidden="true">·</span>
                <span>360 × 360 px</span>
              </div>
            </div>

            <div className="segmented" role="group" aria-label={l("Quantidade de posições do anel", "Ring slot count")}>
              {SLOT_COUNT_OPTIONS.map((opt) => (
                <button
                  key={opt.count}
                  type="button"
                  className="segmented-btn"
                  aria-pressed={config.slotCount === opt.count}
                  onClick={() => handleRequestResize(opt.count)}
                >
                  {opt.count} {l("posições", "slots")}
                </button>
              ))}
            </div>
          </div>

          {config.slotCount !== 8 && (
            <p className="ring-layout-note">
              <strong>
                {l(
                  `Layout ${config.slotCount} posições (${360 / config.slotCount}°)`,
                  `${config.slotCount}-slot layout (${360 / config.slotCount}°)`,
                )}
              </strong>
              {" · "}
              {l(
                "Posições ocultas ficam arquivadas e voltam ao retornar para 8.",
                "Hidden slots stay archived and return when switching back to 8.",
              )}
            </p>
          )}

          <div className="ring-canvas-well">
            <div className="ring-canvas-scaler">
              <RadialMenu
                variant="editor"
                silent={config.appearance.silent}
                theme={config.appearance.theme}
                showLabels={config.appearance.showLabels}
                opacity={config.appearance.opacity}
                openToken={0}
                slots={config.slots}
                slotCount={config.slotCount}
                selectedSlotIndex={safeIndex}
                forcedPreviewState={previewStateOverride === "auto" ? null : previewStateOverride}
                externalHoveredIndex={stripHoveredIndex}
                onHoverSlotChange={setRingHoveredIndex}
                onSelectSlot={(idx) => setSelectedIndex(idx)}
                onEditAction={(idx) => setSelectedIndex(idx)}
                onSwapSlots={performSlotSwap}
                onCancel={() => setPreviewStateOverride("auto")}
              />
            </div>

            <div className="meta-inline" style={{ justifyContent: "center", textAlign: "center" }}>
              <span>{l("Clique para editar ou arraste posições no anel", "Click to edit or drag slots on the ring")}</span>
            </div>
          </div>

          <div className="ring-slot-strip" role="group" aria-label={l("Lista de posições do anel", "Ring slots list")}>
            {config.slots.map((slot, idx) => (
              <button
                key={`${slot.id}-${idx}`}
                type="button"
                className="ring-slot-row-btn"
                draggable
                data-dragging={draggedIndex === idx ? "true" : undefined}
                data-drag-over={dragOverIndex === idx && draggedIndex !== idx ? "true" : undefined}
                data-ring-hovered={ringHoveredIndex === idx ? "true" : undefined}
                onMouseEnter={() => setStripHoveredIndex(idx)}
                onMouseLeave={() => setStripHoveredIndex((prev) => (prev === idx ? null : prev))}
                onFocus={() => setStripHoveredIndex(idx)}
                onBlur={() => setStripHoveredIndex((prev) => (prev === idx ? null : prev))}
                onDragStart={(e) => {
                  setDraggedIndex(idx);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(idx));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverIndex !== idx) {
                    setDragOverIndex(idx);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverIndex((prev) => (prev === idx ? null : prev));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSwapDrop(idx, e.dataTransfer.getData("text/plain"));
                }}
                onDragEnd={() => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                aria-current={idx === safeIndex ? "true" : undefined}
                onClick={() => setSelectedIndex(idx)}
                title={l(
                  "Clique para editar ou arraste sobre outra posição para trocar",
                  "Click to edit or drag onto another slot to swap",
                )}
              >
                <span className="ring-slot-row-head">
                  <span className="ring-slot-row-clock">
                    {idx + 1}. {getSlotClockLabel(idx, config.slotCount)}
                  </span>
                  <span className="ring-slot-row-thumb" aria-hidden="true">
                    <ActionIcon
                      id={slot.type === "empty" ? "empty" : slot.icon}
                      customIconDataUrl={slot.type === "empty" ? undefined : slot.customIconDataUrl}
                      size={13}
                    />
                  </span>
                </span>
                <span className="ring-slot-row-name">
                  {slot.type === "empty" ? l("Livre", "Empty") : slot.label || l("Sem nome", "Unnamed")}
                </span>
              </button>
            ))}
          </div>

          <div className="ring-stage-actions">
            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => handleMoveSlot(-1)}
                aria-label={l("Mover posição selecionada no sentido anti-horário", "Move selected slot counter-clockwise")}
              >
                {l("Mover anti-horário", "Move CCW")}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => handleMoveSlot(1)}
                aria-label={l("Mover posição selecionada no sentido horário", "Move selected slot clockwise")}
              >
                {l("Mover horário", "Move CW")}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                disabled={activeSlot.type === "empty"}
                onClick={handleDuplicateSlot}
              >
                {l("Duplicar ação", "Duplicate action")}
              </button>
            </div>

            <div className="ring-reorder-group">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConfirmRestoreAll(true)}
              >
                {l("Restaurar padrões", "Restore defaults")}
              </button>
            </div>
          </div>

          <hr className="hairline-divider" style={{ margin: "2px 0" }} />

          <div className="inspector-disclosure">
            <button
              type="button"
              className="disclosure-trigger"
              aria-expanded={previewToolsOpen || previewStateOverride !== "auto"}
              onClick={() => setPreviewToolsOpen((open) => !open)}
            >
              <span className="disclosure-title">
                {l("Simular estados visuais", "Preview visual states")}
              </span>
              <span className="disclosure-meta">
                {previewStateOverride !== "auto" && (
                  <span>
                    {previewStates.find((st) => st.id === previewStateOverride)?.label}
                  </span>
                )}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{
                    transform:
                      previewToolsOpen || previewStateOverride !== "auto"
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                    transition: "transform 160ms var(--ease-orbital)",
                  }}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </button>

            {(previewToolsOpen || previewStateOverride !== "auto") && (
              <div className="disclosure-body">
                <div className="segmented" role="group" aria-label={l("Simular estado visual do slot", "Simulate slot visual state")}>
                  {previewStates.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className="segmented-btn"
                      aria-pressed={previewStateOverride === st.id}
                      onClick={() => setPreviewStateOverride(st.id)}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <ActionInspector
          slot={activeSlot}
          slotIndex={safeIndex}
          slotCount={config.slotCount}
          onChange={handleSlotChange}
          onClearSlot={handleClearSlot}
          onRestoreSlotDefault={handleRestoreSingleDefault}
        />
      </div>

      {shortcutConflicts.length > 0 && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">
            {l(
              `Atalho duplicado detectado (${shortcutConflicts.length})`,
              `Duplicate shortcut detected (${shortcutConflicts.length})`,
            )}
          </span>
          {shortcutConflicts.map((c) => (
            <span key={c.shortcut}>
              <strong className="mono-tabular">{c.shortcut}</strong>: {formatConflictUsages(c, language)}
            </span>
          ))}
        </div>
      )}

      <OrbitConfirmModal
        open={pendingResizeCount !== null && pendingHiddenSummary !== null}
        title={
          pendingResizeCount !== null
            ? l(`Reduzir para ${pendingResizeCount} posições?`, `Reduce to ${pendingResizeCount} slots?`)
            : ""
        }
        description={
          pendingHiddenSummary
            ? l(
                `${pendingHiddenSummary.totalHidden} posições ficarão ocultas neste layout (${pendingHiddenSummary.hiddenLabels.join(", ") || "posições vazias"}).`,
                `${pendingHiddenSummary.totalHidden} slots will be hidden in this layout (${pendingHiddenSummary.hiddenLabels.join(", ") || "empty slots"}).`,
              )
            : ""
        }
        details={
          <span>
            <strong>
              {l("Suas personalizações não serão perdidas.", "Your customizations will not be lost.")}
            </strong>{" "}
            {l(
              "As ações ocultas permanecem arquivadas e serão restauradas automaticamente se você voltar para 8 posições.",
              "Hidden actions stay archived and are automatically restored if you return to 8 slots.",
            )}
          </span>
        }
        confirmLabel={
          pendingResizeCount !== null
            ? l(`Usar ${pendingResizeCount} posições`, `Use ${pendingResizeCount} slots`)
            : ""
        }
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={confirmPendingResize}
        onCancel={() => setPendingResizeCount(null)}
      />

      <OrbitConfirmModal
        open={confirmRestoreAll}
        tone="danger"
        title={l("Restaurar as 8 ações padrão?", "Restore the 8 default actions?")}
        description={l(
          "O anel voltará para 8 posições na ordem ergonômica original (12h Copiar até 10h30 Abrir link). Personalizações atuais serão substituídas.",
          "The ring will return to 8 slots in the original ergonomic order (12h Copy through 10h30 Open link). Current customizations will be replaced.",
        )}
        confirmLabel={l("Restaurar padrões", "Restore defaults")}
        cancelLabel={l("Cancelar", "Cancel")}
        onConfirm={handleRestoreAllDefaults}
        onCancel={() => setConfirmRestoreAll(false)}
      />
    </div>
  );
}
