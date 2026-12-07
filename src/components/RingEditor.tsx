import { useState } from "react";
import {
  createDefaultSlots,
  createEmptySlot,
  getHiddenSlotsOnResize,
  resizeRingSlotCount,
  swapRingSlots,
} from "../core/configStore";
import { getSlotClockLabel } from "../core/radialGeometry";
import type {
  OrbitConfigV1,
  RingActionConfig,
  RingSlotCount,
  SlotVisualState,
} from "../core/types";
import { ActionIcon } from "./ActionIcon";
import { ActionInspector } from "./ActionInspector";
import { RadialMenu } from "./RadialMenu";

interface RingEditorProps {
  config: OrbitConfigV1;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onOpenOverlayTest: () => void;
}

const SLOT_COUNT_OPTIONS: readonly { count: RingSlotCount; deg: number }[] = [
  { count: 4, deg: 90 },
  { count: 6, deg: 60 },
  { count: 8, deg: 45 },
];

const PREVIEW_STATES: readonly { id: SlotVisualState | "auto"; label: string }[] = [
  { id: "auto", label: "Real" },
  { id: "confirmed", label: "Confirmação" },
  { id: "empty", label: "Vazia" },
  { id: "unavailable", label: "Indisponível" },
  { id: "locked", label: "Bloqueada" },
  { id: "error", label: "Erro" },
];

export function RingEditor({
  config,
  onUpdateConfig,
  onOpenOverlayTest,
}: RingEditorProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pendingResizeCount, setPendingResizeCount] = useState<RingSlotCount | null>(null);
  const [confirmRestoreAll, setConfirmRestoreAll] = useState(false);
  const [previewStateOverride, setPreviewStateOverride] = useState<SlotVisualState | "auto">("auto");

  const safeIndex = Math.min(selectedIndex, config.slots.length - 1);
  const activeSlot = config.slots[safeIndex] ?? createEmptySlot(safeIndex);

  const handleRequestResize = (nextCount: RingSlotCount) => {
    if (nextCount === config.slotCount) return;

    const hidden = getHiddenSlotsOnResize(config, nextCount);
    if (hidden.totalHidden > 0 && hidden.customizedHidden > 0) {
      setPendingResizeCount(nextCount);
      return;
    }

    const updated = resizeRingSlotCount(config, nextCount);
    setSelectedIndex((prev) => Math.min(prev, nextCount - 1));
    onUpdateConfig(updated, `Anel atualizado para ${nextCount} posições.`);
  };

  const confirmPendingResize = () => {
    if (pendingResizeCount === null) return;
    const updated = resizeRingSlotCount(config, pendingResizeCount);
    setSelectedIndex((prev) => Math.min(prev, pendingResizeCount - 1));
    onUpdateConfig(
      updated,
      `Anel ajustado para ${pendingResizeCount} posições (posições ocultas preservadas).`,
    );
    setPendingResizeCount(null);
  };

  const handleSlotChange = (updatedSlot: RingActionConfig) => {
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = updatedSlot;
    onUpdateConfig({ ...config, slots: nextSlots }, "Alterações salvas na prévia.");
  };

  const handleClearSlot = () => {
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = createEmptySlot(safeIndex);
    onUpdateConfig({ ...config, slots: nextSlots }, `Posição ${safeIndex + 1} liberada.`);
  };

  const handleRestoreSingleDefault = () => {
    const defaults = createDefaultSlots();
    const targetDefault = defaults[safeIndex];
    if (!targetDefault) return;
    const nextSlots = [...config.slots];
    nextSlots[safeIndex] = targetDefault;
    onUpdateConfig({ ...config, slots: nextSlots }, `Posição ${safeIndex + 1} restaurada.`);
  };

  const handleMoveSlot = (direction: -1 | 1) => {
    const targetIndex = (safeIndex + direction + config.slots.length) % config.slots.length;
    const updated = swapRingSlots(config, safeIndex, targetIndex);
    setSelectedIndex(targetIndex);
    onUpdateConfig(
      updated,
      `Posição movida para ${getSlotClockLabel(targetIndex, config.slotCount)}.`,
    );
  };

  const handleRestoreAllDefaults = () => {
    onUpdateConfig(
      {
        ...config,
        slotCount: 8,
        slots: createDefaultSlots(),
        slotArchive: {},
      },
      "As 8 ações padrão foram restauradas.",
    );
    setSelectedIndex(0);
    setConfirmRestoreAll(false);
  };

  const pendingHiddenSummary =
    pendingResizeCount !== null ? getHiddenSlotsOnResize(config, pendingResizeCount) : null;

  return (
    <div className="ring-editor-grid">
      {/* Left/Primary Visual Focal Anchor: 360px Interactive Radial Preview */}
      <section className="panel ring-stage-panel" aria-label="Prévia interativa do anel">
        <div className="ring-stage-toolbar">
          <div>
            <h2 className="panel-title">Prévia do anel</h2>
            <div className="meta-inline">
              <span>{config.slotCount} posições</span>
              <span aria-hidden="true">·</span>
              <span className="mono-tabular">{360 / config.slotCount}° por setor</span>
              <span aria-hidden="true">·</span>
              <span>360 × 360 px</span>
            </div>
          </div>

          <div className="segmented" role="group" aria-label="Quantidade de posições do anel">
            {SLOT_COUNT_OPTIONS.map((opt) => (
              <button
                key={opt.count}
                type="button"
                className="segmented-btn"
                aria-pressed={config.slotCount === opt.count}
                onClick={() => handleRequestResize(opt.count)}
              >
                {opt.count} posições
              </button>
            ))}
          </div>
        </div>

        {config.slotCount !== 8 && (
          <div className="notice">
            <span className="notice-title">
              Prévia visual de {config.slotCount} posições ({360 / config.slotCount}°)
            </span>
            <span>
              O backend nativo v0.1.0-alpha.1 utiliza 8 posições fixas. As posições ocultas permanecem
              guardadas e voltam automaticamente ao retornar para 8 posições.
            </span>
          </div>
        )}

        <div className="ring-canvas-well">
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
            onSelectSlot={(idx) => setSelectedIndex(idx)}
            onEditAction={(idx) => setSelectedIndex(idx)}
            onCancel={() => setPreviewStateOverride("auto")}
          />

          <div className="meta-inline" style={{ justifyContent: "center", textAlign: "center" }}>
            <span>Clique em uma posição para editar</span>
            <span aria-hidden="true">·</span>
            <span>Ordem horária fixa a partir de 12h</span>
          </div>
        </div>

        {/* Clock Index Strip for Quick Keyboard & Direct Slot Access */}
        <div className="ring-slot-strip" role="group" aria-label="Lista de posições do anel">
          {config.slots.map((slot, idx) => (
            <button
              key={`${slot.id}-${idx}`}
              type="button"
              className="ring-slot-row-btn"
              aria-current={idx === safeIndex ? "true" : undefined}
              onClick={() => setSelectedIndex(idx)}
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
                {slot.type === "empty" ? "Livre" : slot.label || "Sem nome"}
              </span>
            </button>
          ))}
        </div>

        {/* Slot Reordering, Visual State Preview & Reset */}
        <div className="ring-stage-actions">
          <div className="ring-reorder-group">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => handleMoveSlot(-1)}
              aria-label="Mover posição selecionada no sentido anti-horário"
            >
              Mover anti-horário
            </button>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => handleMoveSlot(1)}
              aria-label="Mover posição selecionada no sentido horário"
            >
              Mover horário
            </button>
          </div>

          <div className="ring-reorder-group">
            <button
              type="button"
              className="btn btn--sm"
              onClick={onOpenOverlayTest}
            >
              Testar 380 px
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setConfirmRestoreAll(true)}
            >
              Restaurar padrões
            </button>
          </div>
        </div>

        <hr className="hairline-divider" style={{ margin: "4px 0" }} />

        <div className="field">
          <span className="field-label">Inspecionar estado visual na posição selecionada</span>
          <div className="segmented" role="group" aria-label="Simular estado visual do slot">
            {PREVIEW_STATES.map((st) => (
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
      </section>

      {/* Right Column: ActionInspector */}
      <ActionInspector
        slot={activeSlot}
        slotIndex={safeIndex}
        slotCount={config.slotCount}
        onChange={handleSlotChange}
        onClearSlot={handleClearSlot}
        onRestoreSlotDefault={handleRestoreSingleDefault}
      />

      {/* Resize Confirmation Modal (prevents silent loss of customized slots) */}
      {pendingResizeCount !== null && pendingHiddenSummary && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal-card modal-card--compact"
            role="dialog"
            aria-modal="true"
            aria-labelledby="resize-dialog-title"
          >
            <div>
              <h2 className="panel-title" id="resize-dialog-title">
                Reduzir para {pendingResizeCount} posições?
              </h2>
              <p className="panel-desc">
                {pendingHiddenSummary.totalHidden} posições ficarão ocultas neste layout (
                {pendingHiddenSummary.hiddenLabels.join(", ") || "posições vazias"}).
              </p>
            </div>
            <div className="notice">
              <span className="notice-title">Suas personalizações não serão perdidas</span>
              <span>
                As ações ocultas permanecem arquivadas e serão restauradas automaticamente se você
                voltar para 8 posições.
              </span>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setPendingResizeCount(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={confirmPendingResize}
              >
                Usar {pendingResizeCount} posições
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Restore Defaults Confirmation Modal */}
      {confirmRestoreAll && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal-card modal-card--compact"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-dialog-title"
          >
            <div>
              <h2 className="panel-title" id="restore-dialog-title">
                Restaurar as 8 ações padrão?
              </h2>
              <p className="panel-desc">
                O anel voltará para 8 posições na ordem ergonômica original (12h Copiar até 10h30
                Abrir link). Personalizações atuais serão substituídas.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setConfirmRestoreAll(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={handleRestoreAllDefaults}
              >
                Restaurar padrões
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
