import { DEFAULT_ACTIONS, type OrbitActionId } from "../data/defaultActions";
import { isValidCustomIconDataUrl, sanitizeCustomIconName } from "./customIcon";
import type {
  OrbitConfigV1,
  RingActionConfig,
  RingSlotCount,
} from "./types";

export const MIN_RADIAL_OPACITY = 0.1;
export const MAX_RADIAL_OPACITY = 1.0;

/**
 * Clamps radial menu opacity strictly between 0.1 and 1.0 (rounded to 2 decimals).
 */
export function clampRadialOpacity(value: unknown, fallback = MAX_RADIAL_OPACITY): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const clamped = Math.min(MAX_RADIAL_OPACITY, Math.max(MIN_RADIAL_OPACITY, value));
  return Math.round(clamped * 100) / 100;
}

const NATIVE_ACTION_DEFAULTS: Record<
  OrbitActionId,
  Omit<RingActionConfig, "id" | "nativeActionId" | "label" | "hint">
> = {
  copy: {
    type: "keyboard-shortcut",
    icon: "copy",
    target: "Ctrl+C",
    parameters: "",
    restoreFocus: true,
    requireConfirmation: false,
    enabled: true,
  },
  search: {
    type: "global-search",
    icon: "search",
    target: "Janela ativa (Ctrl+F) ou Pesquisa do Windows",
    parameters: "fallback:Win+S",
    restoreFocus: true,
    requireConfirmation: false,
    enabled: true,
  },
  capture: {
    type: "system-tool",
    icon: "capture",
    target: "snipping-tool",
    parameters: "ms-screenclip:",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  },
  "new-note": {
    type: "system-tool",
    icon: "new-note",
    target: "notepad",
    parameters: "notepad.exe",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  },
  paste: {
    type: "keyboard-shortcut",
    icon: "paste",
    target: "Ctrl+V",
    parameters: "",
    restoreFocus: true,
    requireConfirmation: false,
    enabled: true,
  },
  folder: {
    type: "open-directory",
    icon: "folder",
    target: "%USERPROFILE%\\Downloads",
    parameters: "",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  },
  undo: {
    type: "keyboard-shortcut",
    icon: "undo",
    target: "Ctrl+Z",
    parameters: "",
    restoreFocus: true,
    requireConfirmation: false,
    enabled: true,
  },
  "open-link": {
    type: "open-url",
    icon: "open-link",
    target: "clipboard",
    parameters: "fallback:https://www.google.com",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  },
};

export function createDefaultSlots(): RingActionConfig[] {
  return DEFAULT_ACTIONS.map((action) => {
    const preset = NATIVE_ACTION_DEFAULTS[action.id];
    return {
      id: action.id,
      nativeActionId: action.id,
      label: action.label,
      hint: action.hint,
      ...preset,
    };
  });
}

export function createEmptySlot(index: number): RingActionConfig {
  return {
    id: `slot-${index + 1}`,
    label: "Posição livre",
    hint: "Clique para configurar",
    type: "empty",
    icon: "empty",
    target: "",
    parameters: "",
    restoreFocus: false,
    requireConfirmation: false,
    enabled: true,
  };
}

export function createDefaultConfig(): OrbitConfigV1 {
  return {
    schemaVersion: 1,
    slotCount: 8,
    slots: createDefaultSlots(),
    slotArchive: {},
    activation: {
      method: "both",
      globalShortcut: "Ctrl+Alt+Space",
      mouseButton: "right-hold",
      holdThresholdMs: 240,
      dragTolerancePx: 10,
      cancelOnSafeCenter: true,
      cancelOnEscape: true,
      cancelOnOutsideClick: true,
    },
    appearance: {
      theme: "lunar",
      silent: false,
      reducedMotion: false,
      showLabels: true,
      opacity: 1.0,
      previewScale: 100,
    },
    preferences: {
      startWithWindows: false,
      showOnboardingOnFirstRun: true,
      onboardingCompleted: false,
      language: "pt-BR",
    },
  };
}

/**
 * Checks whether a slot differs from the default built-in action at that index.
 */
export function isSlotCustomized(slot: RingActionConfig, index: number): boolean {
  const defaults = createDefaultSlots();
  const base = defaults[index];
  if (!base) {
    return slot.type !== "empty";
  }
  return (
    slot.label !== base.label ||
    slot.hint !== base.hint ||
    slot.type !== base.type ||
    slot.icon !== base.icon ||
    Boolean(slot.customIconDataUrl) ||
    slot.target !== base.target ||
    slot.parameters !== base.parameters ||
    slot.requireConfirmation !== base.requireConfirmation ||
    slot.enabled !== base.enabled
  );
}

/**
 * Counts how many active slots would be hidden if shrinking from `config.slotCount` to `nextCount`.
 */
export function getHiddenSlotsOnResize(
  config: OrbitConfigV1,
  nextCount: RingSlotCount,
): { totalHidden: number; customizedHidden: number; hiddenLabels: string[] } {
  if (nextCount >= config.slotCount) {
    return { totalHidden: 0, customizedHidden: 0, hiddenLabels: [] };
  }

  const hidden = config.slots.slice(nextCount);
  const customized = hidden.filter((slot, offset) =>
    isSlotCustomized(slot, nextCount + offset) || slot.type !== "empty",
  );

  return {
    totalHidden: hidden.length,
    customizedHidden: customized.length,
    hiddenLabels: hidden
      .filter((s) => s.type !== "empty")
      .map((s) => s.label),
  };
}

/**
 * Resizes the ring to 4, 6, or 8 slots while archiving hidden slots in `slotArchive`
 * so user customizations are never silently discarded.
 */
export function resizeRingSlotCount(
  config: OrbitConfigV1,
  nextCount: RingSlotCount,
): OrbitConfigV1 {
  if (nextCount === config.slotCount) {
    return config;
  }

  const nextArchive: Record<number, RingActionConfig> = { ...config.slotArchive };

  if (nextCount < config.slotCount) {
    for (let i = nextCount; i < config.slots.length; i += 1) {
      nextArchive[i] = config.slots[i];
    }
    return {
      ...config,
      slotCount: nextCount,
      slots: config.slots.slice(0, nextCount),
      slotArchive: nextArchive,
    };
  }

  const defaults = createDefaultSlots();
  const nextSlots = [...config.slots];
  for (let i = config.slots.length; i < nextCount; i += 1) {
    if (nextArchive[i]) {
      nextSlots.push(nextArchive[i]);
      delete nextArchive[i];
    } else if (defaults[i]) {
      nextSlots.push(defaults[i]);
    } else {
      nextSlots.push(createEmptySlot(i));
    }
  }

  return {
    ...config,
    slotCount: nextCount,
    slots: nextSlots,
    slotArchive: nextArchive,
  };
}

/**
 * Swaps two slots by index (clockwise / counter-clockwise reorder).
 */
export function swapRingSlots(
  config: OrbitConfigV1,
  fromIndex: number,
  toIndex: number,
): OrbitConfigV1 {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= config.slots.length ||
    toIndex >= config.slots.length
  ) {
    return config;
  }

  const nextSlots = [...config.slots];
  const temp = nextSlots[fromIndex];
  nextSlots[fromIndex] = nextSlots[toIndex];
  nextSlots[toIndex] = temp;

  return {
    ...config,
    slots: nextSlots,
  };
}

/**
 * Safely parses a persisted JSON string into a valid OrbitConfigV1, preserving defaults
 * for missing fields and never throwing on corrupted data.
 */
export function parseOrbitConfig(raw: string | null): OrbitConfigV1 {
  const fallback = createDefaultConfig();
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as Partial<OrbitConfigV1>;
    if (!parsed || parsed.schemaVersion !== 1) {
      return fallback;
    }

    const slotCount: RingSlotCount =
      parsed.slotCount === 4 || parsed.slotCount === 6 || parsed.slotCount === 8
        ? parsed.slotCount
        : 8;

    const defaults = createDefaultSlots();
    const rawSlots = Array.isArray(parsed.slots) ? parsed.slots : defaults;
    const slots: RingActionConfig[] = Array.from({ length: slotCount }, (_, index) => {
      const candidate = rawSlots[index];
      const base = defaults[index] ?? createEmptySlot(index);
      if (!candidate || typeof candidate !== "object") {
        return base;
      }
      const validatedCustomIcon = isValidCustomIconDataUrl(candidate.customIconDataUrl)
        ? candidate.customIconDataUrl
        : undefined;
      return {
        ...base,
        ...candidate,
        label: typeof candidate.label === "string" ? candidate.label : base.label,
        hint: typeof candidate.hint === "string" ? candidate.hint : base.hint,
        customIconDataUrl: validatedCustomIcon,
        customIconName: validatedCustomIcon
          ? sanitizeCustomIconName(candidate.customIconName)
          : undefined,
        target: typeof candidate.target === "string" ? candidate.target : base.target,
        parameters: typeof candidate.parameters === "string" ? candidate.parameters : base.parameters,
        enabled: typeof candidate.enabled === "boolean" ? candidate.enabled : base.enabled,
        requireConfirmation:
          typeof candidate.requireConfirmation === "boolean"
            ? candidate.requireConfirmation
            : base.requireConfirmation,
        restoreFocus:
          typeof candidate.restoreFocus === "boolean"
            ? candidate.restoreFocus
            : base.restoreFocus,
      };
    });

    return {
      schemaVersion: 1,
      slotCount,
      slots,
      slotArchive:
        parsed.slotArchive && typeof parsed.slotArchive === "object"
          ? parsed.slotArchive
          : {},
      activation: {
        ...fallback.activation,
        ...(parsed.activation ?? {}),
        holdThresholdMs:
          typeof parsed.activation?.holdThresholdMs === "number"
            ? Math.min(600, Math.max(120, parsed.activation.holdThresholdMs))
            : fallback.activation.holdThresholdMs,
      },
      appearance: {
        ...fallback.appearance,
        ...(parsed.appearance ?? {}),
        theme: parsed.appearance?.theme === "alchemy" ? "alchemy" : "lunar",
        opacity: clampRadialOpacity(parsed.appearance?.opacity, fallback.appearance.opacity),
      },
      preferences: {
        ...fallback.preferences,
        ...(parsed.preferences ?? {}),
        language: "pt-BR",
      },
    };
  } catch {
    return fallback;
  }
}
