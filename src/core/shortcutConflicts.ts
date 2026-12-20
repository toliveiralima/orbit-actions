import { canonicalizeShortcut } from "./actionValidation";
import type { OrbitConfigV1 } from "./types";
import type { GestureDirection, GesturesConfig } from "./workspaceStore";

export type ShortcutSourceKind = "global" | "slot" | "gesture";

export interface ShortcutUsage {
  kind: ShortcutSourceKind;
  id: string;
  label: string;
}

export interface InternalShortcutConflict {
  shortcut: string;
  usages: ShortcutUsage[];
}

const GESTURE_ORDER: readonly GestureDirection[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/**
 * Finds duplicate canonical shortcuts across the global activation trigger,
 * enabled ring slots, and enabled directional gestures.
 */
export function detectInternalShortcutConflicts(
  config: Pick<OrbitConfigV1, "activation" | "slotCount" | "slots">,
  gestures?: GesturesConfig | null,
): InternalShortcutConflict[] {
  const buckets = new Map<string, ShortcutUsage[]>();

  const register = (raw: string, usage: ShortcutUsage) => {
    const canonical = canonicalizeShortcut(raw);
    if (!canonical || !canonical.includes("+")) return;
    const list = buckets.get(canonical);
    if (list) list.push(usage);
    else buckets.set(canonical, [usage]);
  };

  if (
    (config.activation.method === "keyboard" || config.activation.method === "both") &&
    config.activation.globalShortcut.trim()
  ) {
    register(config.activation.globalShortcut, {
      kind: "global",
      id: "global-activation",
      label: "Atalho global",
    });
  }

  config.slots.slice(0, config.slotCount).forEach((slot, idx) => {
    if (!slot.enabled || slot.type !== "keyboard-shortcut" || !slot.target.trim()) return;
    register(slot.target, {
      kind: "slot",
      id: `slot-${idx}`,
      label: `Slot ${idx + 1}: ${slot.label}`,
    });
  });

  if (gestures?.enabled) {
    for (const dir of GESTURE_ORDER) {
      const assign = gestures.assignments[dir];
      if (!assign?.enabled || !assign.shortcut.trim()) continue;
      register(assign.shortcut, {
        kind: "gesture",
        id: `gesture-${dir}`,
        label: `${assign.label}: ${assign.actionName}`,
      });
    }
  }

  const conflicts: InternalShortcutConflict[] = [];
  for (const [shortcut, usages] of buckets.entries()) {
    if (usages.length > 1) {
      conflicts.push({ shortcut, usages });
    }
  }
  return conflicts;
}

export function formatConflictUsages(
  conflict: InternalShortcutConflict,
  lang: "pt-BR" | "en-US",
): string {
  return conflict.usages
    .map((u) => {
      if (u.kind === "global") return lang === "en-US" ? "Global shortcut" : "Atalho global";
      return u.label;
    })
    .join(" · ");
}
