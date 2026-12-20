import { formatShortcutForDisplay } from "./actionValidation";
import type { RingActionConfig } from "./types";

export type HapticFeedbackKind = "select" | "confirm" | "error";

export interface HapticEnvironment {
  maxTouchPoints?: number;
  hasOnTouchStart?: boolean;
  isCoarsePointer?: boolean;
  vibrate?: (pattern: number | number[]) => boolean;
}

const HAPTIC_PATTERNS: Record<HapticFeedbackKind, number | number[]> = {
  select: 12,
  confirm: [14, 28, 18],
  error: [22, 36, 22],
};

function readBrowserHapticEnv(): HapticEnvironment {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {};
  }

  const isCoarsePointer =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)").matches
      : false;

  const vibrate =
    typeof navigator.vibrate === "function"
      ? (pattern: number | number[]) => navigator.vibrate(pattern)
      : undefined;

  return {
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    hasOnTouchStart: "ontouchstart" in window,
    isCoarsePointer,
    vibrate,
  };
}

/**
 * Returns true when the current device exposes touch input capabilities
 * or when the interaction originated from a touch/pen pointer.
 */
export function hasTouchInputSupport(
  env: HapticEnvironment = readBrowserHapticEnv(),
  pointerType?: string | null,
): boolean {
  if (pointerType === "touch") return true;
  if ((env.maxTouchPoints ?? 0) > 0) return true;
  if (env.isCoarsePointer) return true;
  if (env.hasOnTouchStart) return true;
  return false;
}

/**
 * Triggers a subtle haptic pulse via the Vibration API exclusively on devices
 * with touch input support. Fails silently when unsupported or blocked.
 */
export function triggerSelectionHaptic(
  kind: HapticFeedbackKind = "select",
  options?: {
    pointerType?: string | null;
    env?: HapticEnvironment;
  },
): boolean {
  const env = options?.env ?? readBrowserHapticEnv();
  if (!hasTouchInputSupport(env, options?.pointerType)) {
    return false;
  }
  if (typeof env.vibrate !== "function") {
    return false;
  }

  try {
    return Boolean(env.vibrate(HAPTIC_PATTERNS[kind]));
  } catch {
    return false;
  }
}

export interface SlotTooltipContent {
  title: string;
  command: string | null;
}

/**
 * Formats the floating tooltip text for a radial slot, showing the configured
 * action name along with its shortcut, target command, URL, or directory.
 */
export function getSlotTooltipContent(
  slot: RingActionConfig,
  lang: "pt-BR" | "en-US" = "pt-BR",
): SlotTooltipContent {
  if (slot.type === "empty") {
    return {
      title: lang === "en-US" ? "Empty slot" : "Posição livre",
      command: lang === "en-US" ? "Click to configure" : "Clique para configurar",
    };
  }

  const title = slot.label.trim() || (lang === "en-US" ? "Unnamed action" : "Ação sem nome");
  const rawTarget = slot.target.trim();

  if (!rawTarget) {
    return {
      title,
      command: slot.hint.trim() || null,
    };
  }

  switch (slot.type) {
    case "keyboard-shortcut":
      return {
        title,
        command: formatShortcutForDisplay(rawTarget),
      };
    case "open-url":
    case "open-directory":
    case "custom-command":
    case "system-tool":
    case "global-search": {
      const params = slot.parameters.trim();
      const combined = params ? `${rawTarget} ${params}` : rawTarget;
      return {
        title,
        command: combined,
      };
    }
    default:
      return {
        title,
        command: rawTarget,
      };
  }
}

export interface TooltipPosition {
  left: number;
  top: number;
  placement: "above" | "below";
}

/**
 * Computes a clamped floating tooltip anchor relative to a radial slot
 * so the tooltip never clips outside the radial ring boundaries.
 */
export function computeTooltipPosition(
  slotX: number,
  slotY: number,
  ringSize: number,
  slotSize: number,
): TooltipPosition {
  const center = ringSize / 2;
  const halfSlot = slotSize / 2;
  const gap = 6;
  const horizontalInset = 76;

  const left = Math.max(horizontalInset, Math.min(ringSize - horizontalInset, slotX));
  const isTopHalf = slotY < center - 24;
  const isDiagonalBottom = slotY > center + 24 && Math.abs(slotX - center) > 40;

  if (isTopHalf || isDiagonalBottom) {
    return {
      left,
      top: Math.round(slotY + halfSlot + gap),
      placement: "below",
    };
  }

  return {
    left,
    top: Math.round(slotY - halfSlot - gap),
    placement: "above",
  };
}
