import { useRef } from "react";
import type { RadialSlotMetrics } from "../core/radialGeometry";
import type { RingActionConfig, SlotVisualState } from "../core/types";
import { getLocalizedDefaultActionText } from "../data/defaultActions";
import { useLanguage } from "../locales/LanguageContext";
import { ActionIcon } from "./ActionIcon";

interface ActionSlotProps {
  action: RingActionConfig;
  index: number;
  clockLabel: string;
  x: number;
  y: number;
  angleDeg?: number;
  visualState: SlotVisualState;
  variant: "overlay" | "editor";
  slotMetrics?: RadialSlotMetrics;
  showLabel: boolean;
  editorSelected?: boolean;
  tooltipId?: string;
  dwellActive?: boolean;
  dwellDelayMs?: number;
  dwellKey?: number;
  draggable?: boolean;
  dragOver?: boolean;
  onHighlight: () => void;
  onClearHighlight: () => void;
  onSelect: (pointerType?: string) => void;
  onKeyNavigate?: (direction: "next" | "prev" | "first" | "last") => void;
  onDragStart?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragLeave?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLButtonElement>) => void;
  onDragEnd?: () => void;
}

function getStateSuffix(state: SlotVisualState, lang: "pt-BR" | "en-US"): string {
  switch (state) {
    case "empty":
      return lang === "en-US" ? "Empty slot" : "Posição livre";
    case "unavailable":
      return lang === "en-US" ? "Unavailable" : "Indisponível";
    case "locked":
      return lang === "en-US" ? "Locked" : "Bloqueada";
    case "error":
      return lang === "en-US" ? "Configuration error" : "Com erro de configuração";
    case "confirmed":
      return lang === "en-US" ? "Confirmed" : "Confirmada";
    case "cancelled":
      return lang === "en-US" ? "Cancelled" : "Cancelada";
    default:
      return "";
  }
}

export function ActionSlot({
  action,
  index,
  clockLabel,
  x,
  y,
  angleDeg = -90,
  visualState,
  variant,
  slotMetrics,
  showLabel,
  editorSelected = false,
  tooltipId,
  dwellActive = false,
  dwellDelayMs = 650,
  dwellKey = 0,
  draggable = false,
  dragOver = false,
  onHighlight,
  onClearHighlight,
  onSelect,
  onKeyNavigate,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: ActionSlotProps) {
  const { language, l } = useLanguage();
  const lastPointerTypeRef = useRef<string | undefined>(undefined);
  const isActive = visualState === "hover" || visualState === "selected";
  const isConfirmed = visualState === "confirmed";
  const localizedText = getLocalizedDefaultActionText(action.label, action.hint, language);
  const displayLabel =
    action.type === "empty"
      ? l("Livre", "Empty")
      : localizedText.label || l("Sem nome", "Unnamed");
  const stateSuffix = getStateSuffix(visualState, language);
  const ariaDesc = [
    `${clockLabel}: ${displayLabel}`,
    localizedText.hint,
    stateSuffix,
    dwellActive
      ? l(
          `Ativação por permanência (${dwellDelayMs} ms)`,
          `Dwell activation (${dwellDelayMs} ms)`,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" — ");

  const resolvedWidth = slotMetrics?.width ?? (variant === "editor" ? 68 : 76);
  const resolvedHeight = slotMetrics?.height ?? (variant === "editor" ? 68 : 76);
  const resolvedBorderRadius = slotMetrics?.borderRadius ?? (variant === "editor" ? 14 : 16);
  const resolvedLabelMaxWidth = slotMetrics?.labelMaxWidth ?? (variant === "editor" ? 58 : 66);
  const resolvedLabelFontSize = slotMetrics?.labelFontSize ?? (variant === "editor" ? 10.5 : 11);
  const resolvedIconSize = slotMetrics?.iconSize ?? (variant === "editor" ? 18 : 20);

  const dwellStrokeInset = 1.5;
  const dwellRectW = resolvedWidth - dwellStrokeInset * 2;
  const dwellRectH = resolvedHeight - dwellStrokeInset * 2;
  const dwellRectR = Math.max(4, resolvedBorderRadius - dwellStrokeInset);
  const dwellPerimeter =
    2 * (dwellRectW + dwellRectH - 4 * dwellRectR) + 2 * Math.PI * dwellRectR;

  const angleRad = (angleDeg * Math.PI) / 180;
  const nx = Math.cos(angleRad);
  const ny = Math.sin(angleRad);

  const updatePointerOffset = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "touch" || visualState === "unavailable") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const py = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    e.currentTarget.style.setProperty("--orbit-px", px.toFixed(3));
    e.currentTarget.style.setProperty("--orbit-py", py.toFixed(3));
  };

  const resetPointerOffset = (el: HTMLButtonElement) => {
    el.style.setProperty("--orbit-px", "0");
    el.style.setProperty("--orbit-py", "0");
  };

  return (
    <button
      type="button"
      role={variant === "overlay" ? "menuitem" : "option"}
      aria-selected={variant === "editor" ? editorSelected : undefined}
      aria-disabled={variant === "overlay" && visualState === "unavailable" ? true : undefined}
      aria-describedby={tooltipId}
      className={`orbit-slot ${variant === "editor" ? "orbit-slot--editor" : ""}`}
      style={
        {
          left: `${x.toFixed(1)}px`,
          top: `${y.toFixed(1)}px`,
          width: `${resolvedWidth}px`,
          height: `${resolvedHeight}px`,
          marginLeft: `${(-resolvedWidth / 2).toFixed(1)}px`,
          marginTop: `${(-resolvedHeight / 2).toFixed(1)}px`,
          borderRadius: `${resolvedBorderRadius}px`,
          gap: resolvedWidth >= 94 ? "5px" : undefined,
          "--sl-max": `${resolvedLabelMaxWidth}px`,
          "--sl-fs": `${resolvedLabelFontSize}px`,
          "--orbit-nx": nx.toFixed(4),
          "--orbit-ny": ny.toFixed(4),
          "--orbit-px": "0",
          "--orbit-py": "0",
          "--orbit-slot-index": index,
        } as React.CSSProperties
      }
      data-slot-index={index}
      data-state={visualState}
      data-active={isActive}
      data-confirmed={isConfirmed}
      data-editor-selected={editorSelected}
      data-dwelling={dwellActive ? "true" : undefined}
      data-drag-over={dragOver ? "true" : undefined}
      draggable={draggable}
      aria-label={ariaDesc}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onPointerDown={(e) => {
        lastPointerTypeRef.current = e.pointerType;
      }}
      onPointerMove={updatePointerOffset}
      onPointerLeave={(e) => {
        resetPointerOffset(e.currentTarget);
      }}
      onTouchStart={() => {
        lastPointerTypeRef.current = "touch";
      }}
      onMouseEnter={onHighlight}
      onMouseLeave={variant === "editor" ? onClearHighlight : undefined}
      onFocus={onHighlight}
      onBlur={(e) => {
        resetPointerOffset(e.currentTarget);
        onClearHighlight();
      }}
      onClick={() => {
        onSelect(lastPointerTypeRef.current);
        lastPointerTypeRef.current = undefined;
      }}
      onKeyDown={(e) => {
        if (!onKeyNavigate) return;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          onKeyNavigate("next");
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          onKeyNavigate("prev");
        } else if (e.key === "Home") {
          e.preventDefault();
          onKeyNavigate("first");
        } else if (e.key === "End") {
          e.preventDefault();
          onKeyNavigate("last");
        }
      }}
    >
      {dwellActive && (
        <svg
          key={dwellKey}
          className="orbit-slot-dwell-ring"
          viewBox={`0 0 ${resolvedWidth} ${resolvedHeight}`}
          aria-hidden="true"
        >
          <rect
            className="orbit-slot-dwell-track"
            x={dwellStrokeInset}
            y={dwellStrokeInset}
            width={dwellRectW}
            height={dwellRectH}
            rx={dwellRectR}
            ry={dwellRectR}
          />
          <rect
            className="orbit-slot-dwell-progress"
            x={dwellStrokeInset}
            y={dwellStrokeInset}
            width={dwellRectW}
            height={dwellRectH}
            rx={dwellRectR}
            ry={dwellRectR}
            strokeDasharray={dwellPerimeter}
            style={{
              strokeDashoffset: dwellPerimeter,
              animationDuration: `${dwellDelayMs}ms`,
            }}
          />
        </svg>
      )}

      <span className="orbit-slot-index" aria-hidden="true">
        {index + 1}
      </span>

      {visualState === "error" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--error" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5" />
            <path d="M12 16.5h.01" />
          </svg>
        </span>
      )}
      {visualState === "locked" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--locked" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </span>
      )}
      {visualState === "unavailable" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--unavailable" aria-hidden="true">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="m8 16 8-8" />
          </svg>
        </span>
      )}

      <span className="orbit-slot-icon" aria-hidden="true">
        <ActionIcon
          id={action.type === "empty" ? "empty" : action.icon}
          customIconDataUrl={action.type === "empty" ? undefined : action.customIconDataUrl}
          size={resolvedIconSize}
        />
      </span>
      {showLabel && <span className="orbit-slot-label">{displayLabel}</span>}
    </button>
  );
}
