import { useRef } from "react";
import type { RingActionConfig, SlotVisualState } from "../core/types";
import { ActionIcon } from "./ActionIcon";

interface ActionSlotProps {
  action: RingActionConfig;
  index: number;
  clockLabel: string;
  x: number;
  y: number;
  visualState: SlotVisualState;
  variant: "overlay" | "editor";
  showLabel: boolean;
  editorSelected?: boolean;
  tooltipId?: string;
  onHighlight: () => void;
  onClearHighlight: () => void;
  onSelect: (pointerType?: string) => void;
  onKeyNavigate?: (direction: "next" | "prev" | "first" | "last") => void;
}

function getStateSuffix(state: SlotVisualState): string {
  switch (state) {
    case "empty":
      return "Posição livre";
    case "unavailable":
      return "Indisponível";
    case "locked":
      return "Bloqueada";
    case "error":
      return "Com erro de configuração";
    case "confirmed":
      return "Confirmada";
    case "cancelled":
      return "Cancelada";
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
  visualState,
  variant,
  showLabel,
  editorSelected = false,
  tooltipId,
  onHighlight,
  onClearHighlight,
  onSelect,
  onKeyNavigate,
}: ActionSlotProps) {
  const lastPointerTypeRef = useRef<string | undefined>(undefined);
  const isActive = visualState === "hover" || visualState === "selected";
  const isConfirmed = visualState === "confirmed";
  const displayLabel = action.type === "empty" ? "Livre" : action.label || "Sem nome";
  const stateSuffix = getStateSuffix(visualState);
  const ariaDesc = [
    `${clockLabel}: ${displayLabel}`,
    action.hint,
    stateSuffix,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <button
      type="button"
      role={variant === "overlay" ? "menuitem" : "option"}
      aria-selected={variant === "editor" ? editorSelected : undefined}
      aria-disabled={variant === "overlay" && visualState === "unavailable" ? true : undefined}
      aria-describedby={tooltipId}
      className={`orbit-slot ${variant === "editor" ? "orbit-slot--editor" : ""}`}
      style={{ left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px` }}
      data-slot-index={index}
      data-state={visualState}
      data-active={isActive}
      data-confirmed={isConfirmed}
      data-editor-selected={editorSelected}
      aria-label={ariaDesc}
      onPointerDown={(e) => {
        lastPointerTypeRef.current = e.pointerType;
      }}
      onTouchStart={() => {
        lastPointerTypeRef.current = "touch";
      }}
      onMouseEnter={onHighlight}
      onMouseLeave={variant === "editor" ? onClearHighlight : undefined}
      onFocus={onHighlight}
      onBlur={onClearHighlight}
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
      <span className="orbit-slot-index" aria-hidden="true">
        {index + 1}
      </span>

      {visualState === "error" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--error" aria-hidden="true">
          !
        </span>
      )}
      {visualState === "locked" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--locked" aria-hidden="true">
          #
        </span>
      )}
      {visualState === "unavailable" && (
        <span className="orbit-slot-status-mark orbit-slot-status-mark--unavailable" aria-hidden="true">
          ×
        </span>
      )}

      <span className="orbit-slot-icon" aria-hidden="true">
        <ActionIcon
          id={action.type === "empty" ? "empty" : action.icon}
          customIconDataUrl={action.type === "empty" ? undefined : action.customIconDataUrl}
          size={variant === "editor" ? 18 : 20}
        />
      </span>
      {showLabel && <span className="orbit-slot-label">{displayLabel}</span>}
    </button>
  );
}
