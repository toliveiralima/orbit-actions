import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { validateActionConfig } from "../core/actionValidation";
import { clampRadialOpacity, createDefaultSlots } from "../core/configStore";
import {
  computeTooltipPosition,
  getSlotTooltipContent,
  triggerSelectionHaptic,
} from "../core/haptics";
import {
  RADIAL_METRICS,
  classifyRadialPoint,
  getSlotAngles,
  getSlotClockLabel,
  polarToCartesian,
  resolveSlotIndexAtPoint,
} from "../core/radialGeometry";
import type {
  OrbitTheme,
  RingActionConfig,
  RingSlotCount,
  SlotVisualState,
} from "../core/types";
import type { OrbitActionId } from "../data/defaultActions";
import { ActionSlot } from "./ActionSlot";
import { OrbitArcFeedback } from "./OrbitArcFeedback";
import { SaturnCore } from "./SaturnCore";

export interface ReleaseEvent {
  token: number;
  x: number;
  y: number;
}

interface RadialMenuProps {
  silent: boolean;
  theme?: OrbitTheme;
  openToken: number;
  pointerPos?: { x: number; y: number } | null;
  releaseEvent?: ReleaseEvent | null;
  /** Optional custom slots; defaults to the 8 built-in clockwise actions. */
  slots?: RingActionConfig[];
  slotCount?: RingSlotCount;
  variant?: "overlay" | "editor";
  showLabels?: boolean;
  /** Radial menu opacity level (0.1 to 1.0). */
  opacity?: number;
  /** Respects user reducedMotion preference by disabling overlay entrance keyframes. */
  reducedMotion?: boolean;
  /** Cancels/closes overlay when hold is released outside the outer ring radius. */
  cancelOnOutsideRelease?: boolean;
  /** In editor mode, highlights the currently inspected slot index. */
  selectedSlotIndex?: number | null;
  /** Optional visual state override for testing/inspecting states on the selected slot. */
  forcedPreviewState?: SlotVisualState | null;
  /** Preserves original native signature while also passing the full RingActionConfig. May return an error string to surface in SafeCenter. */
  onExecute?: (
    actionId: OrbitActionId,
    action?: RingActionConfig,
    index?: number,
  ) => Promise<string | void> | string | void;
  onSelectSlot?: (index: number) => void;
  onEditAction?: (index: number) => void;
  onCancel: () => void;
}

export function RadialMenu({
  silent,
  theme = "lunar",
  openToken,
  pointerPos = null,
  releaseEvent = null,
  slots,
  slotCount = 8,
  variant = "overlay",
  showLabels = true,
  opacity = 1,
  reducedMotion = false,
  cancelOnOutsideRelease = true,
  selectedSlotIndex = null,
  forcedPreviewState = null,
  onExecute,
  onSelectSlot,
  onEditAction,
  onCancel,
}: RadialMenuProps) {
  const defaultSlots = useMemo(() => createDefaultSlots(), []);
  const activeSlots = useMemo(
    () => (slots && slots.length === slotCount ? slots : defaultSlots.slice(0, slotCount)),
    [slots, slotCount, defaultSlots],
  );
  const angles = useMemo(() => getSlotAngles(slotCount), [slotCount]);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [confirmedIndex, setConfirmedIndex] = useState<number | null>(null);
  const [pendingConfirmIndex, setPendingConfirmIndex] = useState<number | null>(null);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [cancelledFlash, setCancelledFlash] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  const ringRef = useRef<HTMLDivElement | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const confirmedIndexRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  hoveredIndexRef.current = hoveredIndex;
  confirmedIndexRef.current = confirmedIndex;

  const tooltipBaseId = useId();
  const resolvedOpacity = clampRadialOpacity(opacity, 1);
  const isEditor = variant === "editor";
  const ringSize = isEditor ? RADIAL_METRICS.editorRingSize : RADIAL_METRICS.overlayRingSize;
  const slotSize = isEditor ? RADIAL_METRICS.editorSlotSize : RADIAL_METRICS.overlaySlotSize;
  const center = ringSize / 2;
  const windowCenter = isEditor ? center : RADIAL_METRICS.overlayWindowSize / 2;
  const safeCenterRadius =
    (isEditor ? RADIAL_METRICS.editorSafeCenter : RADIAL_METRICS.overlaySafeCenter) / 2;
  const orbitRadius = isEditor ? RADIAL_METRICS.editorOrbitRadius : RADIAL_METRICS.overlayOrbitRadius;
  const arcRadius = isEditor ? RADIAL_METRICS.editorArcRadius : RADIAL_METRICS.overlayArcRadius;
  const maxRingRadius = center + 15;

  const resetSelection = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    confirmedIndexRef.current = null;
    hoveredIndexRef.current = null;
    setConfirmedIndex(null);
    setPendingConfirmIndex(null);
    setErrorIndex(null);
    setErrorDetail(null);
    setHoveredIndex(null);
    setCancelledFlash(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerSlot = useCallback(
    (index: number, pointerType?: string) => {
      const slot = activeSlots[index];
      if (!slot) return;

      if (isEditor) {
        triggerSelectionHaptic("select", { pointerType });
        onSelectSlot?.(index);
        return;
      }

      if (confirmedIndexRef.current !== null) return;

      if (slot.type === "empty") {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail("Posição livre — configure em Meu anel");
        setHoveredIndex(index);
        return;
      }

      if (!slot.enabled) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail("Ação desabilitada");
        setHoveredIndex(index);
        return;
      }

      if (slot.locked) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail("Ação bloqueada");
        setHoveredIndex(index);
        return;
      }

      const validation = validateActionConfig(slot);
      if (!validation.valid) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail(validation.issues[0]?.message ?? "Configuração inválida");
        setHoveredIndex(index);
        return;
      }

      if (slot.requireConfirmation && pendingConfirmIndex !== index) {
        triggerSelectionHaptic("select", { pointerType });
        setPendingConfirmIndex(index);
        setHoveredIndex(index);
        return;
      }

      triggerSelectionHaptic("confirm", { pointerType });
      setPendingConfirmIndex(null);
      setErrorIndex(null);
      setErrorDetail(null);
      confirmedIndexRef.current = index;
      setConfirmedIndex(index);
      setHoveredIndex(index);
      setPulseKey((k) => k + 1);

      const actionId = (slot.nativeActionId ?? slot.id) as OrbitActionId;
      const result = onExecute?.(actionId, slot, index);
      Promise.resolve(result)
        .then((errorMsg) => {
          if (typeof errorMsg === "string" && errorMsg.trim().length > 0) {
            if (timerRef.current !== null) {
              window.clearTimeout(timerRef.current);
              timerRef.current = null;
            }
            confirmedIndexRef.current = null;
            setConfirmedIndex(null);
            setErrorIndex(index);
            setErrorDetail(errorMsg);
            setHoveredIndex(index);
          }
        })
        .catch(() => undefined);

      timerRef.current = window.setTimeout(() => {
        resetSelection();
      }, 220);
    },
    [activeSlots, isEditor, onExecute, onSelectSlot, pendingConfirmIndex, resetSelection],
  );

  const handleCancel = useCallback(() => {
    setCancelledFlash(true);
    resetSelection();
    onCancel();
  }, [onCancel, resetSelection]);

  useEffect(() => {
    if (openToken === 0) return;
    resetSelection();
  }, [openToken, resetSelection]);

  // Native Tauri cursor tracking during right-button hold
  useEffect(() => {
    if (isEditor || pointerPos === null || confirmedIndexRef.current !== null) return;
    const idx = resolveSlotIndexAtPoint(
      pointerPos.x,
      pointerPos.y,
      windowCenter,
      windowCenter,
      safeCenterRadius,
      maxRingRadius,
      slotCount,
    );
    setHoveredIndex(idx);
  }, [isEditor, pointerPos, windowCenter, safeCenterRadius, maxRingRadius, slotCount]);

  // Native Tauri release confirmation
  useEffect(() => {
    if (isEditor || releaseEvent === null) return;
    const hit = classifyRadialPoint(
      releaseEvent.x,
      releaseEvent.y,
      windowCenter,
      windowCenter,
      safeCenterRadius,
      maxRingRadius,
      slotCount,
    );

    if (hit.zone === "slot") {
      triggerSlot(hit.index);
    } else if (hit.zone === "outside-ring" && cancelOnOutsideRelease) {
      handleCancel();
    } else {
      // Safe Center (or outside-ring when cancelOnOutsideRelease is disabled): keep open for click
      setHoveredIndex(null);
    }
  }, [
    isEditor,
    releaseEvent,
    windowCenter,
    safeCenterRadius,
    maxRingRadius,
    slotCount,
    cancelOnOutsideRelease,
    triggerSlot,
    handleCancel,
  ]);

  // Numeric quick-keys 1..8 when overlay is focused
  const handleRingKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isEditor) return;
    const num = Number(e.key);
    if (Number.isInteger(num) && num >= 1 && num <= slotCount) {
      e.preventDefault();
      triggerSlot(num - 1);
    }
  };

  const focusSlotButton = (nextIdx: number) => {
    const normalized = ((nextIdx % slotCount) + slotCount) % slotCount;
    const btn = ringRef.current?.querySelector<HTMLButtonElement>(
      `[data-slot-index="${normalized}"]`,
    );
    btn?.focus();
    setHoveredIndex(normalized);
  };

  const activeIdx =
    confirmedIndex ??
    errorIndex ??
    hoveredIndex ??
    (isEditor ? selectedSlotIndex : null);

  const activeSlot = activeIdx !== null ? activeSlots[activeIdx] ?? null : null;
  const activeAngleDeg = activeIdx !== null ? angles[activeIdx] ?? null : null;

  const computeVisualState = (slot: RingActionConfig, index: number): SlotVisualState => {
    if (isEditor && forcedPreviewState && selectedSlotIndex === index) {
      return forcedPreviewState;
    }
    if (confirmedIndex === index) return "confirmed";
    if (cancelledFlash) return "cancelled";
    if (errorIndex === index) return "error";
    if (slot.type === "empty") return "empty";
    if (slot.locked) return "locked";
    if (!slot.enabled) return "unavailable";
    if (!validateActionConfig(slot).valid) return "error";
    if (isEditor && selectedSlotIndex === index) return "selected";
    if (hoveredIndex === index) return "hover";
    return "idle";
  };

  const isForcedError =
    isEditor && forcedPreviewState === "error" && selectedSlotIndex !== null;
  const isForcedConfirmed =
    isEditor && forcedPreviewState === "confirmed" && selectedSlotIndex !== null;

  const activeSlotValidation = activeSlot ? validateActionConfig(activeSlot) : { valid: true, issues: [] };
  const activeHasError =
    isForcedError ||
    (activeIdx !== null && errorIndex === activeIdx) ||
    (activeSlot !== null && activeSlot.type !== "empty" && !activeSlotValidation.valid);

  const centerTone: "default" | "confirmed" | "error" =
    confirmedIndex !== null || isForcedConfirmed
      ? "confirmed"
      : activeHasError
        ? "error"
        : "default";

  let centerTitle = "Orbit Actions";
  let centerHint = isEditor ? "Selecione uma posição" : "Solte na ação ou clique";

  if (confirmedIndex !== null || isForcedConfirmed) {
    centerTitle = activeSlot?.label ?? "Executado";
    centerHint = "Confirmado";
  } else if (pendingConfirmIndex !== null && activeSlot) {
    centerTitle = `Confirmar ${activeSlot.label}?`;
    centerHint = "Clique novamente para executar";
  } else if (activeHasError && activeSlot) {
    centerTitle = activeSlot.label || "Ação com erro";
    centerHint =
      errorDetail ??
      activeSlotValidation.issues[0]?.message ??
      "Verifique os parâmetros";
  } else if (activeSlot) {
    if (activeSlot.type === "empty") {
      centerTitle = `${getSlotClockLabel(activeIdx ?? 0, slotCount)} · Livre`;
      centerHint = isEditor ? "Clique para adicionar ação" : "Posição sem ação";
    } else if (!activeSlot.enabled) {
      centerTitle = activeSlot.label;
      centerHint = "Ação indisponível";
    } else if (activeSlot.locked) {
      centerTitle = activeSlot.label;
      centerHint = "Posição bloqueada";
    } else {
      centerTitle = activeSlot.label;
      centerHint = activeSlot.hint || activeSlot.target || getSlotClockLabel(activeIdx ?? 0, slotCount);
    }
  }

  return (
    <div
      className={`orbit-backdrop ${isEditor ? "orbit-backdrop--editor" : ""}`}
      style={{ opacity: resolvedOpacity }}
      onMouseMove={(e) => {
        if (isEditor || confirmedIndexRef.current !== null) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const idx = resolveSlotIndexAtPoint(
          e.clientX - rect.left,
          e.clientY - rect.top,
          windowCenter,
          windowCenter,
          safeCenterRadius,
          maxRingRadius,
          slotCount,
        );
        setHoveredIndex(idx);
      }}
      onMouseLeave={() => {
        if (confirmedIndexRef.current === null) {
          setHoveredIndex(null);
        }
      }}
      onClick={(e) => {
        if (!isEditor && e.target === e.currentTarget) {
          handleCancel();
        }
      }}
    >
      <div
        key={isEditor ? "editor" : `overlay-${openToken}`}
        ref={ringRef}
        className={`orbit-ring ${isEditor ? "orbit-ring--editor" : "orbit-ring--overlay"}`}
        data-cancelled={cancelledFlash}
        data-opacity={resolvedOpacity.toFixed(2)}
        data-reduced-motion={reducedMotion ? "true" : undefined}
        data-testid={isEditor ? "radial-editor-preview" : "radial-overlay-menu"}
        role={isEditor ? "listbox" : "menu"}
        aria-label={
          isEditor
            ? `Prévia interativa do anel com ${slotCount} posições`
            : "Menu radial Orbit Actions"
        }
        onKeyDown={handleRingKeyDown}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const rect = e.currentTarget.getBoundingClientRect();
            const localX = e.clientX - rect.left;
            const localY = e.clientY - rect.top;
            const idx = resolveSlotIndexAtPoint(
              localX,
              localY,
              center,
              center,
              safeCenterRadius,
              maxRingRadius,
              slotCount,
            );
            if (idx !== null) {
              triggerSlot(idx);
            }
          }
        }}
      >
        <OrbitArcFeedback
          size={ringSize}
          orbitRadius={orbitRadius}
          arcRadius={arcRadius}
          safeCenterRadius={safeCenterRadius}
          angles={angles}
          slotCount={slotCount}
          activeAngleDeg={activeAngleDeg}
          confirmed={confirmedIndex !== null || isForcedConfirmed}
          hasError={activeHasError}
          pulseKey={pulseKey}
          silent={silent}
          theme={theme}
        />

        {activeSlots.map((slot, index) => {
          const angleDeg = angles[index] ?? -90;
          const pos = polarToCartesian(center, center, orbitRadius, angleDeg);
          const visualState = computeVisualState(slot, index);
          const isTooltipTarget = hoveredIndex === index && confirmedIndex === null;
          return (
            <ActionSlot
              key={`${slot.id}-${index}`}
              action={slot}
              index={index}
              clockLabel={getSlotClockLabel(index, slotCount)}
              x={pos.x}
              y={pos.y}
              visualState={visualState}
              variant={variant}
              showLabel={showLabels}
              editorSelected={isEditor && selectedSlotIndex === index}
              tooltipId={isTooltipTarget ? tooltipBaseId : undefined}
              onHighlight={() => setHoveredIndex(index)}
              onClearHighlight={() => setHoveredIndex((prev) => (prev === index ? null : prev))}
              onSelect={(pointerType) => triggerSlot(index, pointerType)}
              onKeyNavigate={(dir) => {
                if (dir === "next") focusSlotButton(index + 1);
                else if (dir === "prev") focusSlotButton(index - 1);
                else if (dir === "first") focusSlotButton(0);
                else focusSlotButton(slotCount - 1);
              }}
            />
          );
        })}

        <SaturnCore
          title={centerTitle}
          hint={centerHint}
          silent={silent}
          variant={variant}
          tone={centerTone}
          errorActionLabel={activeHasError && onEditAction && activeIdx !== null ? "Editar ação" : undefined}
          onErrorAction={
            activeHasError && onEditAction && activeIdx !== null
              ? () => onEditAction(activeIdx)
              : undefined
          }
          onCancel={handleCancel}
        />

        {hoveredIndex !== null && confirmedIndex === null && activeSlots[hoveredIndex] && (() => {
          const hoveredSlot = activeSlots[hoveredIndex];
          const hoveredAngle = angles[hoveredIndex] ?? -90;
          const hoveredPos = polarToCartesian(center, center, orbitRadius, hoveredAngle);
          const tooltipPos = computeTooltipPosition(hoveredPos.x, hoveredPos.y, ringSize, slotSize);
          const tooltipContent = getSlotTooltipContent(hoveredSlot);

          return (
            <div
              id={tooltipBaseId}
              role="tooltip"
              className="orbit-slot-tooltip"
              data-placement={tooltipPos.placement}
              style={{
                left: `${tooltipPos.left.toFixed(1)}px`,
                top: `${tooltipPos.top.toFixed(1)}px`,
              }}
            >
              <span className="orbit-slot-tooltip-title">{tooltipContent.title}</span>
              {tooltipContent.command && (
                <span className="orbit-slot-tooltip-command mono-tabular">
                  {tooltipContent.command}
                </span>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
