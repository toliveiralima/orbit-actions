import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { validateActionConfig } from "../core/actionValidation";
import { clampRadialOpacity, createDefaultSlots } from "../core/configStore";
import {
  computeTooltipPosition,
  getSlotTooltipContent,
  triggerSelectionHaptic,
} from "../core/haptics";
import {
  RADIAL_METRICS,
  canDwellActivateSlot,
  clampDwellDelayMs,
  classifyRadialPoint,
  computeContinuousRotationAngle,
  getRadialSlotMetrics,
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
import {
  getLocalizedDefaultActionText,
  type OrbitActionId,
} from "../data/defaultActions";
import { useLanguage } from "../locales/LanguageContext";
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
  /** Optional Saturnus Quick callback triggered only when overlay is open and user types a letter inside Saturnus UI. */
  onQuickSearchType?: (initialChar: string) => void;
  /** Optional subtle Saturnus Learn hint shown under the ring when learningHintsEnabled is active. */
  learningHint?: string | null;
  /** Accessibility dwell activation: triggers the hovered/focused slot after dwellDelayMs. */
  dwellActivation?: boolean;
  /** Dwell activation duration in milliseconds (clamped to 250–2000 ms). */
  dwellDelayMs?: number;
  /** Editor-mode drag-and-drop callback to swap two ring slot indices directly on the ring preview. */
  onSwapSlots?: (fromIndex: number, toIndex: number) => void;
  /** Optional externally driven hovered slot index (e.g., hovering a card in the editor slot strip). */
  externalHoveredIndex?: number | null;
  /** Optional callback notifying parent when hover changes directly inside the radial ring. */
  onHoverSlotChange?: (index: number | null) => void;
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
  onQuickSearchType,
  learningHint = null,
  dwellActivation = false,
  dwellDelayMs = 650,
  onSwapSlots,
  externalHoveredIndex = null,
  onHoverSlotChange,
}: RadialMenuProps) {
  const { language, l } = useLanguage();
  const defaultSlots = useMemo(() => createDefaultSlots(), []);
  const activeSlots = useMemo(
    () => (slots && slots.length === slotCount ? slots : defaultSlots.slice(0, slotCount)),
    [slots, slotCount, defaultSlots],
  );
  const angles = useMemo(() => getSlotAngles(slotCount), [slotCount]);
  const resolvedDwellDelayMs = clampDwellDelayMs(dwellDelayMs);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [confirmedIndex, setConfirmedIndex] = useState<number | null>(null);
  const [pendingConfirmIndex, setPendingConfirmIndex] = useState<number | null>(null);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [cancelledFlash, setCancelledFlash] = useState(false);
  const [isCenterHovered, setIsCenterHovered] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [dwellTargetIndex, setDwellTargetIndex] = useState<number | null>(null);
  const [dwellSeq, setDwellSeq] = useState(0);
  const [editorDraggedIndex, setEditorDraggedIndex] = useState<number | null>(null);
  const [editorDragOverIndex, setEditorDragOverIndex] = useState<number | null>(null);

  const ringRef = useRef<HTMLDivElement | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const confirmedIndexRef = useRef<number | null>(null);
  const prevContinuousAngleRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const dwellTimerRef = useRef<number | null>(null);

  hoveredIndexRef.current = hoveredIndex;
  confirmedIndexRef.current = confirmedIndex;

  useEffect(() => {
    onHoverSlotChange?.(hoveredIndex);
  }, [hoveredIndex, onHoverSlotChange]);

  const tooltipBaseId = useId();
  const resolvedOpacity = clampRadialOpacity(opacity, 1);
  const isEditor = variant === "editor";
  const ringSize = isEditor ? RADIAL_METRICS.editorRingSize : RADIAL_METRICS.overlayRingSize;
  const slotMetrics = useMemo(
    () => getRadialSlotMetrics(slotCount, variant),
    [slotCount, variant],
  );
  const center = ringSize / 2;
  const windowCenter = isEditor ? center : RADIAL_METRICS.overlayWindowSize / 2;
  const safeCenterRadius =
    (isEditor ? RADIAL_METRICS.editorSafeCenter : RADIAL_METRICS.overlaySafeCenter) / 2;
  const orbitRadius = slotMetrics.orbitRadius;
  const arcRadius = isEditor ? RADIAL_METRICS.editorArcRadius : RADIAL_METRICS.overlayArcRadius;
  const maxRingRadius = center + 15;

  const clearDwellTimer = useCallback(() => {
    if (dwellTimerRef.current !== null) {
      window.clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
    setDwellTargetIndex(null);
  }, []);

  const resetSelection = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    clearDwellTimer();
    confirmedIndexRef.current = null;
    hoveredIndexRef.current = null;
    setConfirmedIndex(null);
    setPendingConfirmIndex(null);
    setErrorIndex(null);
    setErrorDetail(null);
    setHoveredIndex(null);
    setCancelledFlash(false);
  }, [clearDwellTimer]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (dwellTimerRef.current !== null) {
        window.clearTimeout(dwellTimerRef.current);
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
        setErrorDetail(
          l("Posição livre — configure em Meus anéis", "Empty slot — configure in My Rings"),
        );
        setHoveredIndex(index);
        return;
      }

      if (!slot.enabled) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail(l("Ação desabilitada", "Action disabled"));
        setHoveredIndex(index);
        return;
      }

      if (slot.locked) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail(l("Ação bloqueada", "Action locked"));
        setHoveredIndex(index);
        return;
      }

      const validation = validateActionConfig(slot, language);
      if (!validation.valid) {
        triggerSelectionHaptic("error", { pointerType });
        setErrorIndex(index);
        setErrorDetail(validation.issues[0]?.message ?? l("Configuração inválida", "Invalid configuration"));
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
    [activeSlots, isEditor, l, language, onExecute, onSelectSlot, pendingConfirmIndex, resetSelection],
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

  // Accessibility dwell activation timer (cancels automatically on leave, blur, error, or confirm)
  useEffect(() => {
    if (hoveredIndex === null) {
      clearDwellTimer();
      return;
    }
    const candidate = activeSlots[hoveredIndex];
    const hasErr =
      !candidate ||
      errorIndex === hoveredIndex ||
      (candidate.type !== "empty" && !validateActionConfig(candidate).valid);

    const eligible = canDwellActivateSlot({
      enabled: dwellActivation,
      isEditor,
      slotType: candidate?.type ?? "empty",
      slotEnabled: Boolean(candidate?.enabled),
      slotLocked: Boolean(candidate?.locked),
      hasValidationError: hasErr,
      alreadyConfirmed: confirmedIndex !== null,
      awaitingManualConfirm: pendingConfirmIndex === hoveredIndex,
    });

    if (!eligible) {
      clearDwellTimer();
      return;
    }

    setDwellTargetIndex(hoveredIndex);
    setDwellSeq((s) => s + 1);
    const target = hoveredIndex;
    dwellTimerRef.current = window.setTimeout(() => {
      dwellTimerRef.current = null;
      setDwellTargetIndex(null);
      if (hoveredIndexRef.current === target && confirmedIndexRef.current === null) {
        triggerSlot(target, "dwell");
      }
    }, resolvedDwellDelayMs);

    return () => {
      if (dwellTimerRef.current !== null) {
        window.clearTimeout(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
    };
  }, [
    activeSlots,
    clearDwellTimer,
    confirmedIndex,
    dwellActivation,
    errorIndex,
    hoveredIndex,
    isEditor,
    pendingConfirmIndex,
    resolvedDwellDelayMs,
    triggerSlot,
  ]);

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

  // Numeric quick-keys 1..8 and Saturnus Quick type-to-search (letter) when overlay is focused
  const handleRingKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isEditor) return;
    const num = Number(e.key);
    if (Number.isInteger(num) && num >= 1 && num <= slotCount) {
      e.preventDefault();
      triggerSlot(num - 1);
      return;
    }
    if (
      onQuickSearchType &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey &&
      e.key.length === 1 &&
      /[a-zA-ZÀ-ÿ]/.test(e.key)
    ) {
      e.preventDefault();
      onQuickSearchType(e.key);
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

  const effectiveHoveredIndex = hoveredIndex ?? externalHoveredIndex;

  const activeIdx =
    confirmedIndex ??
    errorIndex ??
    effectiveHoveredIndex ??
    (isEditor ? selectedSlotIndex : null);

  const activeSlot = activeIdx !== null ? activeSlots[activeIdx] ?? null : null;
  const activeAngleDeg = activeIdx !== null ? angles[activeIdx] ?? null : null;
  const continuousAngleDeg = computeContinuousRotationAngle(
    prevContinuousAngleRef.current,
    activeAngleDeg,
  );

  useLayoutEffect(() => {
    prevContinuousAngleRef.current = continuousAngleDeg;
  }, [continuousAngleDeg]);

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
    if (!validateActionConfig(slot, language).valid) return "error";
    if (isEditor && selectedSlotIndex === index) return "selected";
    if (effectiveHoveredIndex === index) return "hover";
    return "idle";
  };

  const isForcedError =
    isEditor && forcedPreviewState === "error" && selectedSlotIndex !== null;
  const isForcedConfirmed =
    isEditor && forcedPreviewState === "confirmed" && selectedSlotIndex !== null;

  const activeSlotValidation = activeSlot
    ? validateActionConfig(activeSlot, language)
    : { valid: true, issues: [] };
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

  const activeLocalized = activeSlot
    ? getLocalizedDefaultActionText(activeSlot.label, activeSlot.hint, language)
    : null;
  const activeDisplayLabel = activeLocalized?.label ?? activeSlot?.label ?? "";
  const activeDisplayHint = activeLocalized?.hint ?? activeSlot?.hint ?? "";

  let centerTitle = "Saturnus Actio";
  let centerHint = isEditor
    ? l("Escolha um slot", "Select a slot")
    : l("Solte ou clique", "Release or click");

  if (confirmedIndex !== null || isForcedConfirmed) {
    centerTitle = activeDisplayLabel || l("Executado", "Executed");
    centerHint = l("Confirmado", "Confirmed");
  } else if (pendingConfirmIndex !== null && activeSlot) {
    centerTitle = l(`Confirmar ${activeDisplayLabel}?`, `Confirm ${activeDisplayLabel}?`);
    centerHint = l("Clique novamente para executar", "Click again to run");
  } else if (activeHasError && activeSlot) {
    centerTitle = activeDisplayLabel || l("Ação com erro", "Action error");
    centerHint =
      errorDetail ??
      activeSlotValidation.issues[0]?.message ??
      l("Verifique os parâmetros", "Check parameters");
  } else if (isCenterHovered && !isEditor && hoveredIndex === null) {
    centerTitle = l("Cancelar", "Cancel");
    centerHint = l("Clique ou pressione Esc", "Click or press Esc");
  } else if (activeSlot) {
    if (activeSlot.type === "empty") {
      centerTitle = `${getSlotClockLabel(activeIdx ?? 0, slotCount)} · ${l("Livre", "Empty")}`;
      centerHint = isEditor
        ? l("Clique para adicionar ação", "Click to assign action")
        : l("Posição sem ação", "Unassigned slot");
    } else if (!activeSlot.enabled) {
      centerTitle = activeDisplayLabel;
      centerHint = l("Ação indisponível", "Action unavailable");
    } else if (activeSlot.locked) {
      centerTitle = activeDisplayLabel;
      centerHint = l("Posição bloqueada", "Slot locked");
    } else {
      centerTitle = activeDisplayLabel;
      centerHint =
        dwellTargetIndex === activeIdx && dwellActivation && !isEditor
          ? l(
              `Permanência · ${resolvedDwellDelayMs} ms`,
              `Dwell · ${resolvedDwellDelayMs} ms`,
            )
          : activeDisplayHint || activeSlot.target || getSlotClockLabel(activeIdx ?? 0, slotCount);
    }
  }

  return (
    <div
      className={`orbit-backdrop ${isEditor ? "orbit-backdrop--editor" : ""}`}
      role="presentation"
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
        data-slot-count={slotCount}
        data-cancelled={cancelledFlash}
        data-has-hover={effectiveHoveredIndex !== null && confirmedIndex === null ? "true" : undefined}
        data-opacity={resolvedOpacity.toFixed(2)}
        data-reduced-motion={reducedMotion ? "true" : undefined}
        data-testid={isEditor ? "radial-editor-preview" : "radial-overlay-menu"}
        role={isEditor ? "listbox" : "menu"}
        aria-label={
          isEditor
            ? l(
                `Prévia interativa do anel com ${slotCount} posições`,
                `Interactive ring preview with ${slotCount} slots`,
              )
            : l("Menu radial Saturnus Actio", "Saturnus Actio radial menu")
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
          activeAngleDeg={continuousAngleDeg}
          activeSlotIndex={activeIdx}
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
              angleDeg={angleDeg}
              visualState={visualState}
              variant={variant}
              slotMetrics={slotMetrics}
              showLabel={showLabels}
              editorSelected={isEditor && selectedSlotIndex === index}
              tooltipId={isTooltipTarget ? tooltipBaseId : undefined}
              dwellActive={!isEditor && dwellActivation && dwellTargetIndex === index && confirmedIndex === null}
              dwellDelayMs={resolvedDwellDelayMs}
              dwellKey={dwellSeq}
              draggable={isEditor && Boolean(onSwapSlots)}
              dragOver={isEditor && editorDragOverIndex === index}
              onDragStart={
                isEditor && onSwapSlots
                  ? (e) => {
                      setEditorDraggedIndex(index);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(index));
                    }
                  : undefined
              }
              onDragOver={
                isEditor && onSwapSlots
                  ? (e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (editorDragOverIndex !== index) {
                        setEditorDragOverIndex(index);
                      }
                    }
                  : undefined
              }
              onDragLeave={
                isEditor && onSwapSlots
                  ? (e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setEditorDragOverIndex((prev) => (prev === index ? null : prev));
                      }
                    }
                  : undefined
              }
              onDrop={
                isEditor && onSwapSlots
                  ? (e) => {
                      e.preventDefault();
                      const raw = e.dataTransfer.getData("text/plain");
                      const parsed = raw !== "" ? Number(raw) : Number.NaN;
                      const from =
                        editorDraggedIndex !== null
                          ? editorDraggedIndex
                          : Number.isInteger(parsed)
                            ? parsed
                            : null;
                      setEditorDraggedIndex(null);
                      setEditorDragOverIndex(null);
                      if (from !== null && from !== index && from >= 0 && from < slotCount) {
                        onSwapSlots(from, index);
                      }
                    }
                  : undefined
              }
              onDragEnd={
                isEditor && onSwapSlots
                  ? () => {
                      setEditorDraggedIndex(null);
                      setEditorDragOverIndex(null);
                    }
                  : undefined
              }
              onHighlight={() => setHoveredIndex(index)}
              onClearHighlight={() => setHoveredIndex((prev) => (prev === index ? null : prev))}
              onSelect={(pointerType) => {
                clearDwellTimer();
                triggerSlot(index, pointerType);
              }}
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
          variant={variant}
          tone={centerTone}
          errorActionLabel={
            activeHasError && onEditAction && activeIdx !== null
              ? l("Editar ação", "Edit action")
              : undefined
          }
          onErrorAction={
            activeHasError && onEditAction && activeIdx !== null
              ? () => onEditAction(activeIdx)
              : undefined
          }
          onHoverStart={() => setIsCenterHovered(true)}
          onHoverEnd={() => setIsCenterHovered(false)}
          onCancel={handleCancel}
        />

        {hoveredIndex !== null && confirmedIndex === null && activeSlots[hoveredIndex] && (() => {
          const hoveredSlot = activeSlots[hoveredIndex];
          const tooltipContent = getSlotTooltipContent(hoveredSlot, language);
          const normCmd = (tooltipContent.command ?? "").toLowerCase().replace(/\s+/g, "");
          const normHint = centerHint.toLowerCase().replace(/\s+/g, "");
          const hasComplementaryInfo = Boolean(tooltipContent.command) && normCmd !== normHint;
          if (showLabels && !hasComplementaryInfo) {
            return null;
          }
          const hoveredAngle = angles[hoveredIndex] ?? -90;
          const hoveredPos = polarToCartesian(center, center, orbitRadius, hoveredAngle);
          const tooltipPos = computeTooltipPosition(
            hoveredPos.x,
            hoveredPos.y,
            ringSize,
            slotMetrics.height,
          );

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
              {!showLabels && (
                <span className="orbit-slot-tooltip-title">{tooltipContent.title}</span>
              )}
              {tooltipContent.command && (
                <span className="orbit-slot-tooltip-command mono-tabular">
                  {tooltipContent.command}
                </span>
              )}
            </div>
          );
        })()}
        {learningHint && !isEditor && (
          <div
            role="note"
            style={{
              position: "absolute",
              bottom: -26,
              left: "50%",
              transform: "translateX(-50%)",
              whiteSpace: "nowrap",
              fontSize: 11,
              color: "var(--orbit-secondary)",
              pointerEvents: "none",
            }}
          >
            {learningHint}
          </div>
        )}
      </div>
    </div>
  );
}
