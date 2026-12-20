import { validateActionConfig } from "./actionValidation";
import type {
  ActionIconId,
  ActionType,
  OrbitConfigV1,
  RingActionConfig,
  RingSlotCount,
} from "./types";
import type { OrbitRecipe } from "../data/orbitRecipes";

export const MAX_RING_SNAPSHOTS = 10;

export type CustomLibraryActionType = Exclude<ActionType, "empty">;

export interface CustomLibraryAction {
  id: string;
  label: string;
  target: string;
  type: CustomLibraryActionType;
  category: string;
  icon: ActionIconId;
  parameters: string;
  hint: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomLibraryActionDraft {
  label: string;
  target: string;
  type: CustomLibraryActionType;
  category: string;
  icon: ActionIconId;
  parameters: string;
  hint: string;
}

export interface CustomActionValidationResult {
  valid: boolean;
  errors: string[];
  normalized: CustomLibraryActionDraft;
}

export type RingSnapshotReason = "manual" | "before-recipe" | "before-restore";

export interface RingSnapshot {
  id: string;
  label: string;
  profileId: string;
  profileName: string;
  reason: RingSnapshotReason;
  slotCount: RingSlotCount;
  slots: RingActionConfig[];
  createdAt: string;
}

export type RecipeSlotDiffStatus = "replace" | "unchanged" | "locked" | "keep";

export interface RecipeSlotDiff {
  slotIndex: number;
  currentLabel: string;
  currentTarget: string;
  currentType: ActionType;
  nextLabel: string;
  nextTarget: string;
  nextType: ActionType;
  nextIcon: ActionIconId;
  nextHint: string;
  status: RecipeSlotDiffStatus;
}

export interface RecipeDiffSummary {
  rows: RecipeSlotDiff[];
  replaceCount: number;
  unchangedCount: number;
  lockedCount: number;
  keepCount: number;
  willChangeSlotCount: boolean;
  currentSlotCount: RingSlotCount;
  nextSlotCount: RingSlotCount;
}

export const CUSTOM_ACTION_ICONS: readonly ActionIconId[] = [
  "bolt",
  "keyboard",
  "globe",
  "folder",
  "file",
  "terminal",
  "search",
  "camera",
  "volume",
  "window",
  "bookmark",
  "settings",
  "download",
  "new-note",
];

function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function validateCustomLibraryAction(
  draft: CustomLibraryActionDraft,
  existingActions: readonly CustomLibraryAction[],
  editingId?: string | null,
  lang: "pt-BR" | "en-US" = "pt-BR",
): CustomActionValidationResult {
  const normalized: CustomLibraryActionDraft = {
    label: draft.label.trim(),
    target: draft.target.trim(),
    type: draft.type,
    category: draft.category.trim() || (lang === "en-US" ? "My commands" : "Meus comandos"),
    icon: draft.icon,
    parameters: draft.type === "custom-command" ? draft.parameters.trim() : "",
    hint: draft.hint.trim() || (draft.type === "keyboard-shortcut" ? draft.target.trim() : ""),
  };

  const candidateConfig: RingActionConfig = {
    id: editingId ?? "custom-draft",
    label: normalized.label,
    hint: normalized.hint,
    type: normalized.type,
    icon: normalized.icon,
    target: normalized.target,
    parameters: normalized.parameters,
    enabled: true,
    restoreFocus: normalized.type === "keyboard-shortcut",
    requireConfirmation: false,
  };

  const base = validateActionConfig(candidateConfig, lang);
  const errors = base.issues.map((issue) => issue.message);

  if (normalized.label && normalized.target) {
    const labelNorm = normalizeSearch(normalized.label);
    const targetNorm = normalizeSearch(normalized.target);
    const duplicate = existingActions.find(
      (item) =>
        item.id !== editingId &&
        normalizeSearch(item.label) === labelNorm &&
        normalizeSearch(item.target) === targetNorm &&
        item.type === normalized.type,
    );
    if (duplicate) {
      errors.push(
        lang === "en-US"
          ? "A custom command with this exact label and target already exists."
          : "Já existe um comando personalizado com esse mesmo nome e destino.",
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized,
  };
}

export function createCustomLibraryAction(
  normalized: CustomLibraryActionDraft,
  existing?: CustomLibraryAction | null,
  nowIso = new Date().toISOString(),
  id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
): CustomLibraryAction {
  return {
    id: existing?.id ?? id,
    label: normalized.label,
    target: normalized.target,
    type: normalized.type,
    category: normalized.category || "Meus comandos",
    icon: normalized.icon,
    parameters: normalized.parameters,
    hint: normalized.hint || (normalized.type === "keyboard-shortcut" ? normalized.target : normalized.category),
    createdAt: existing?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
}

export function customActionToSlot(
  slot: RingActionConfig,
  custom: CustomLibraryAction,
): RingActionConfig {
  if (slot.locked) return slot;
  return {
    id: slot.id,
    label: custom.label,
    icon: custom.icon,
    target: custom.target,
    parameters: custom.parameters,
    type: custom.type,
    hint: custom.hint || (custom.type === "keyboard-shortcut" ? custom.target : custom.category),
    enabled: true,
    restoreFocus: custom.type === "keyboard-shortcut",
    requireConfirmation: slot.requireConfirmation,
  };
}

export function filterCustomLibraryActions(
  actions: readonly CustomLibraryAction[],
  query: string,
  category: string,
): CustomLibraryAction[] {
  const cleaned = normalizeSearch(query.trim());
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  return actions.filter((item) => {
    if (category !== "Todas" && category !== "Meus comandos" && item.category !== category) {
      return false;
    }
    if (words.length === 0) return true;
    const haystack = normalizeSearch(
      `${item.label} ${item.target} ${item.category} ${item.hint} ${item.type} personalizado custom`,
    );
    return words.every((word) => haystack.includes(word));
  });
}

export function computeRecipeDiff(
  currentConfig: Pick<OrbitConfigV1, "slotCount" | "slots">,
  recipe: OrbitRecipe,
  lang: "pt-BR" | "en-US",
): RecipeDiffSummary {
  const rows: RecipeSlotDiff[] = [];
  let replaceCount = 0;
  let unchangedCount = 0;
  let lockedCount = 0;
  let keepCount = 0;

  for (let idx = 0; idx < currentConfig.slots.length; idx += 1) {
    const existing = currentConfig.slots[idx];
    const spec = recipe.suggestedActions[idx];
    const currentLabel =
      existing.type === "empty" ? (lang === "en-US" ? "Empty" : "Livre") : existing.label;

    if (!spec) {
      keepCount += 1;
      rows.push({
        slotIndex: idx,
        currentLabel,
        currentTarget: existing.target,
        currentType: existing.type,
        nextLabel: currentLabel,
        nextTarget: existing.target,
        nextType: existing.type,
        nextIcon: existing.icon,
        nextHint: existing.hint,
        status: "keep",
      });
      continue;
    }

    const nextLabel = lang === "en-US" ? spec.labelEn : spec.labelPt;

    if (existing.locked) {
      lockedCount += 1;
      rows.push({
        slotIndex: idx,
        currentLabel,
        currentTarget: existing.target,
        currentType: existing.type,
        nextLabel,
        nextTarget: spec.target,
        nextType: spec.type,
        nextIcon: spec.icon,
        nextHint: spec.hint,
        status: "locked",
      });
      continue;
    }

    const normalizeTarget = (type: RingActionConfig["type"], value: string): string => {
      const lowered = value.trim().toLowerCase();
      return type === "keyboard-shortcut"
        ? lowered.split("+").map((part) => part.trim()).join("+")
        : lowered;
    };

    const isSame =
      existing.type === spec.type &&
      normalizeTarget(existing.type, existing.target) === normalizeTarget(spec.type, spec.target);

    if (isSame) {
      unchangedCount += 1;
    } else {
      replaceCount += 1;
    }

    rows.push({
      slotIndex: idx,
      currentLabel,
      currentTarget: existing.target,
      currentType: existing.type,
      nextLabel,
      nextTarget: spec.target,
      nextType: spec.type,
      nextIcon: spec.icon,
      nextHint: spec.hint,
      status: isSame ? "unchanged" : "replace",
    });
  }

  return {
    rows,
    replaceCount,
    unchangedCount,
    lockedCount,
    keepCount,
    willChangeSlotCount: currentConfig.slotCount !== recipe.slotCount,
    currentSlotCount: currentConfig.slotCount,
    nextSlotCount: recipe.slotCount,
  };
}

export function applyRecipeToConfig(
  config: OrbitConfigV1,
  recipe: OrbitRecipe,
  lang: "pt-BR" | "en-US",
): OrbitConfigV1 {
  const nextSlots: RingActionConfig[] = config.slots.map((existing, idx) => {
    if (idx >= recipe.suggestedActions.length || existing.locked) return existing;
    const spec = recipe.suggestedActions[idx];
    return {
      ...existing,
      id: `recipe-${recipe.id}-${idx + 1}`,
      label: lang === "en-US" ? spec.labelEn : spec.labelPt,
      hint: spec.hint,
      type: spec.type,
      icon: spec.icon,
      target: spec.target,
      parameters: "",
      enabled: true,
    };
  });

  return {
    ...config,
    slotCount: recipe.slotCount,
    slots: nextSlots,
  };
}

export function createRingSnapshot(
  config: Pick<OrbitConfigV1, "slotCount" | "slots">,
  profileId: string,
  profileName: string,
  reason: RingSnapshotReason,
  label: string,
  nowIso = new Date().toISOString(),
  id = `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
): RingSnapshot {
  return {
    id,
    label: label.trim() || profileName || "Snapshot",
    profileId,
    profileName,
    reason,
    slotCount: config.slotCount,
    slots: config.slots.map((slot) => ({ ...slot })),
    createdAt: nowIso,
  };
}

export function prependRingSnapshot(
  history: readonly RingSnapshot[],
  snapshot: RingSnapshot,
  limit = MAX_RING_SNAPSHOTS,
): RingSnapshot[] {
  const safeLimit = Math.max(1, limit);
  return [snapshot, ...history.filter((item) => item.id !== snapshot.id)].slice(0, safeLimit);
}

export function removeRingSnapshot(
  history: readonly RingSnapshot[],
  snapshotId: string,
): RingSnapshot[] {
  return history.filter((item) => item.id !== snapshotId);
}
