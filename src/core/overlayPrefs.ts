export type OverlayLanguage = "pt-BR" | "en-US";

export interface OverlayWorkspacePrefs {
  language: OverlayLanguage;
  dwellActivation: boolean;
}

const DEFAULT_OVERLAY_PREFS: OverlayWorkspacePrefs = {
  language: "pt-BR",
  dwellActivation: false,
};

/**
 * Lightweight parser for overlay-relevant workspace preferences (`language`, `dwellActivation`).
 * Kept isolated from `workspaceStore.ts` so the resident radial overlay bundle stays minimal.
 */
export function parseOverlayWorkspacePrefs(raw: string | null): OverlayWorkspacePrefs {
  if (!raw) return DEFAULT_OVERLAY_PREFS;
  try {
    const parsed = JSON.parse(raw) as {
      language?: unknown;
      accessibility?: { dwellActivation?: unknown } | null;
    };
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return DEFAULT_OVERLAY_PREFS;
    }
    const language: OverlayLanguage = parsed.language === "en-US" ? "en-US" : "pt-BR";
    const dwellActivation = Boolean(parsed.accessibility?.dwellActivation);
    return { language, dwellActivation };
  } catch {
    return DEFAULT_OVERLAY_PREFS;
  }
}
