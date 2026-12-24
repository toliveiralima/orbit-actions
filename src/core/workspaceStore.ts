import { createDefaultSlots } from "./configStore";
import {
  isValidWorkspaceCandidate,
  clearMigratedStorage,
  isValidOrbitConfigCandidate,
  parseJsonObject,
  readWithLegacyMigration,
  STORAGE_KEYS,
} from "./legacyMigration";
import { DEVELOPER_LINK_URLS } from "./developerLinks";
import type { CustomLibraryAction, RingSnapshot } from "./libraryWorkspace";
import type { RingActionConfig, RingSlotCount } from "./types";

export type ExtendedTheme = "lunar" | "alchemy" | "light" | "system" | "high-contrast";

export type RingDiameterPx = 280 | 340 | 380 | 440 | 500;

export interface RingProfile {
  id: string;
  name: string;
  category: "global" | "app" | "group" | "manual";
  executables: string[];
  description: string;
  enabled: boolean;
  inheritFromGlobal: boolean;
  slotCount: RingSlotCount;
  slots: RingActionConfig[];
  pinnedUniversalSlotIds: string[];
}

export type AutomationStepType =
  | "open-app"
  | "open-file"
  | "open-folder"
  | "open-url"
  | "run-shortcut"
  | "insert-text"
  | "wait-delay"
  | "wait-window"
  | "check-condition"
  | "repeat-limit"
  | "ask-input"
  | "set-variable"
  | "adjust-volume"
  | "arrange-windows"
  | "show-notification"
  | "request-confirmation";

export interface AutomationStep {
  id: string;
  type: AutomationStepType;
  label: string;
  target: string;
  parameters: string;
  enabled: boolean;
  timeoutMs: number;
  condition?: string;
  onFailure?: "stop" | "continue" | "ask";
  requireConfirmation?: boolean;
}

export interface AutomationFlow {
  id: string;
  name: string;
  description: string;
  stopOnError: boolean;
  favorite?: boolean;
  templateOriginId?: string;
  steps: AutomationStep[];
}

export interface WorkspaceAppEntry {
  id: string;
  kind: "app" | "folder" | "url" | "project";
  name: string;
  target: string;
  monitor: "Monitor 1" | "Monitor 2";
  layout: "Esquerda 50%" | "Direita 50%" | "Maximizada" | "Centro";
}

export interface OrbitWorkspacePreset {
  id: string;
  name: string;
  category:
    | "Desenvolvimento"
    | "Trabalho"
    | "Estudos"
    | "Reuniões"
    | "Design"
    | "Engenharia"
    | "Pessoal";
  summary: string;
  avoidDuplicates: boolean;
  entries: WorkspaceAppEntry[];
}

export type GestureDirection = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export type GestureMode = "visual" | "quick" | "hybrid";

export interface GestureAssignment {
  direction: GestureDirection;
  label: string;
  actionName: string;
  shortcut: string;
  requireConfirmation: boolean;
  enabled: boolean;
}

export interface GesturesConfig {
  enabled: boolean;
  mode: GestureMode;
  minDistancePx: number;
  sensitivity: number;
  cancelZonePx: number;
  showTrail: boolean;
  assignments: Record<GestureDirection, GestureAssignment>;
}

export type DialModeId =
  | "volume"
  | "zoom"
  | "tabs"
  | "windows"
  | "horizontal-scroll"
  | "brightness"
  | "media"
  | "desktops";

export interface OrbitDialConfig {
  enabled: boolean;
  activeMode: DialModeId;
  onlyWhenOrbitActive: boolean;
  stepSize: number;
  clickToMuteOrReset: boolean;
  reducedInstructions?: boolean;
}

export interface PrivacyConfig {
  privateMode: boolean; // Saturnus Private (V5.0 Section 14)
  savePromptHistory: boolean; // OFF by default
  saveClipboardHistory: boolean; // OFF by default (explicit opt-in)
  useSelectionOnDemandOnly: boolean; // ON by default
  reviewBeforeSharing: boolean; // ON by default
  localInsightsEnabled: boolean; // OFF by default
  excludedApps: string[];
  allowBrowserAiHandoff: boolean;
}

export interface AccessibilityConfig {
  leftHandedMode: boolean;
  dwellActivation: boolean;
  dwellDelayMs: number;
  textScale: 100 | 115 | 130;
  learningHintsEnabled: boolean;
  trainingModeEnabled: boolean;
}

export interface PromptProjectProfile {
  id: string;
  name: string;
  summary: string;
  instructions: string;
  createdAt: string;
}

export interface ClipboardSnippet {
  id: string;
  title: string;
  content: string;
  kind: "text" | "link" | "template";
  pinned: boolean;
  updatedAt: string;
}

export interface AppearanceExtras {
  extendedTheme: ExtendedTheme;
  ringSizePx: RingDiameterPx;
  iconSizePx: number;
  showShortcuts: boolean;
  ringThicknessPx: number;
  safeCenterPx: number;
  soundsEnabled: boolean;
}

export interface OrbitWorkspaceState {
  version: 2;
  sidebarCollapsed: boolean;
  language: "pt-BR" | "en-US";
  suspended: boolean;
  fullscreenPause: boolean;
  autoSwitchProfiles: boolean;
  activeProfileId: string;
  profiles: RingProfile[];
  favoriteActionTargets: string[];
  recentActionTargets: string[];
  customLibraryActions: CustomLibraryAction[];
  ringSnapshots: RingSnapshot[];
  automations: AutomationFlow[];
  workspaces: OrbitWorkspacePreset[];
  gestures: GesturesConfig;
  dial: OrbitDialConfig;
  privacy: PrivacyConfig;
  accessibility: AccessibilityConfig;
  appearanceExtras: AppearanceExtras;
  clipboardSnippets: ClipboardSnippet[];
  clipboardHistory: ClipboardSnippet[];
  clipboardHistoryPaused: boolean;
  promptHistory: Array<{ id: string; title: string; content: string; createdAt: string }>;
  promptProjects: PromptProjectProfile[];
  customPromptTemplates: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    template: string;
  }>;
  preferredAiDestinationId: string;
  customAiDestinations: Array<{ id: string; name: string; url: string }>;
  personalPromptInstructions: string;
  projectPromptContext: string;
  legacyReviewPending?: boolean;
  deprecatedIntegrationsRemoved?: boolean;
  localInsights: {
    simulatedTriggers: number;
    promptsPrepared: number;
    automationsSimulated: number;
  };
}

const WORKSPACE_STORAGE_KEY = STORAGE_KEYS.workspaceCurrent;
const WORKSPACE_BACKUP_KEY = STORAGE_KEYS.workspaceBackupCurrent;

export function detectSystemLanguage(): "pt-BR" | "en-US" {
  if (typeof navigator === "undefined" || !navigator.language) return "pt-BR";
  return navigator.language.toLowerCase().startsWith("en") ? "en-US" : "pt-BR";
}

function makeProfileSlots(overrides: Array<Partial<RingActionConfig>>): RingActionConfig[] {
  const base = createDefaultSlots();
  return base.map((slot, idx) => ({
    ...slot,
    ...(overrides[idx] ?? {}),
  }));
}

export function createInitialProfiles(): RingProfile[] {
  const defaults = createDefaultSlots();
  return [
    {
      id: "global",
      name: "Uso geral",
      category: "global",
      executables: [],
      description: "Perfil padrão universal herdado quando nenhum aplicativo específico corresponde.",
      enabled: true,
      inheritFromGlobal: false,
      slotCount: 8,
      slots: defaults,
      pinnedUniversalSlotIds: ["copy", "paste"],
    },
    {
      id: "browsers",
      name: "Navegadores",
      category: "group",
      executables: [],
      description: "Navegação rápida por abas, busca, reabrir aba fechada e favoritos.",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 6,
      slots: makeProfileSlots([
        { id: "new-tab", label: "Nova aba", hint: "Ctrl + T", type: "keyboard-shortcut", target: "Ctrl+T", icon: "new-note" },
        { id: "next-tab", label: "Próx. aba", hint: "Ctrl + Tab", type: "keyboard-shortcut", target: "Ctrl+Tab", icon: "globe" },
        { id: "reopen-tab", label: "Reabrir aba", hint: "Ctrl + Shift + T", type: "keyboard-shortcut", target: "Ctrl+Shift+T", icon: "undo" },
        { id: "reload", label: "Recarregar", hint: "Ctrl + R", type: "keyboard-shortcut", target: "Ctrl+R", icon: "bolt" },
        { id: "bookmark", label: "Favorito", hint: "Ctrl + D", type: "keyboard-shortcut", target: "Ctrl+D", icon: "bookmark" },
        { id: "prev-tab", label: "Voltar", hint: "Alt + Left", type: "keyboard-shortcut", target: "Alt+Left", icon: "undo" },
      ]).slice(0, 6),
      pinnedUniversalSlotIds: ["copy"],
    },
    {
      id: "dev",
      name: "Programação",
      category: "manual",
      executables: [],
      description: "Paleta de comandos, terminal, busca global e salvar (associe seu editor quando desejar).",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 8,
      slots: makeProfileSlots([
        { label: "Paleta", hint: "Ctrl + Shift + P", type: "keyboard-shortcut", target: "Ctrl+Shift+P", icon: "code" },
        { label: "Buscar tudo", hint: "Ctrl + Shift + F", type: "keyboard-shortcut", target: "Ctrl+Shift+F", icon: "search" },
        { label: "Terminal", hint: "Ctrl + J", type: "keyboard-shortcut", target: "Ctrl+J", icon: "terminal" },
        { label: "Salvar", hint: "Ctrl + S", type: "keyboard-shortcut", target: "Ctrl+S", icon: "file" },
      ]),
      pinnedUniversalSlotIds: ["copy", "paste"],
    },
    {
      id: "office",
      name: "Escritório",
      category: "manual",
      executables: [],
      description: "Colar sem formatação, filtros rápidos, localizar e salvar documentos ou planilhas.",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 6,
      slots: makeProfileSlots([
        { label: "Copiar", hint: "Ctrl + C", type: "keyboard-shortcut", target: "Ctrl+C", icon: "copy" },
        { label: "Colar texto", hint: "Ctrl + Shift + V", type: "keyboard-shortcut", target: "Ctrl+Shift+V", icon: "paste" },
        { label: "Localizar", hint: "Ctrl + F", type: "keyboard-shortcut", target: "Ctrl+F", icon: "search" },
        { label: "Salvar", hint: "Ctrl + S", type: "keyboard-shortcut", target: "Ctrl+S", icon: "file" },
      ]).slice(0, 6),
      pinnedUniversalSlotIds: ["copy", "paste"],
    },
    {
      id: "design",
      name: "Design",
      category: "manual",
      executables: [],
      description: "Capturar tela, desfazer, duplicar e abrir pasta de recursos.",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 8,
      slots: defaults,
      pinnedUniversalSlotIds: ["copy", "paste"],
    },
    {
      id: "studies",
      name: "Estudos",
      category: "manual",
      executables: [],
      description: "Nova nota, capturar trecho, localizar e abrir pasta de documentos.",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 6,
      slots: defaults.slice(0, 6),
      pinnedUniversalSlotIds: ["copy"],
    },
    {
      id: "meetings",
      name: "Reuniões",
      category: "manual",
      executables: [],
      description: "Anel enxuto de 4 posições para ata rápida, captura e atalhos básicos.",
      enabled: true,
      inheritFromGlobal: true,
      slotCount: 4,
      slots: defaults.slice(0, 4),
      pinnedUniversalSlotIds: [],
    },
  ];
}

/**
 * Fresh installations start with zero personal/pre-filled automations.
 * Users customize reusable neutral templates in the Automations screen (V5.0 Sections 03 & 10).
 */
export function createInitialAutomations(): AutomationFlow[] {
  return [];
}

export function createInitialWorkspaces(): OrbitWorkspacePreset[] {
  return [
    {
      id: "ws-default",
      name: "Meu ambiente",
      category: "Trabalho",
      summary: "Configure seus aplicativos, pastas ou endereços para abrir lado a lado.",
      avoidDuplicates: true,
      entries: [
        {
          id: "w-doc-1",
          kind: "folder",
          name: "Documentos do sistema",
          target: "%USERPROFILE%\\Documents",
          monitor: "Monitor 1",
          layout: "Esquerda 50%",
        },
        {
          id: "w-app-1",
          kind: "app",
          name: "Escolher aplicativo",
          target: "",
          monitor: "Monitor 1",
          layout: "Direita 50%",
        },
      ],
    },
    {
      id: "ws-studies",
      name: "Estudos",
      category: "Estudos",
      summary: "Pasta de materiais + aplicativo de notas configurável.",
      avoidDuplicates: true,
      entries: [
        {
          id: "s-dir-1",
          kind: "folder",
          name: "Selecionar pasta",
          target: "%USERPROFILE%\\Documents",
          monitor: "Monitor 1",
          layout: "Esquerda 50%",
        },
        {
          id: "s-app-1",
          kind: "app",
          name: "Escolher aplicativo",
          target: "",
          monitor: "Monitor 1",
          layout: "Direita 50%",
        },
      ],
    },
    {
      id: "ws-meetings",
      name: "Reuniões",
      category: "Reuniões",
      summary: "Aplicativo de chamada + bloco de ata rápida.",
      avoidDuplicates: true,
      entries: [
        {
          id: "mt-app-1",
          kind: "app",
          name: "Escolher aplicativo",
          target: "",
          monitor: "Monitor 1",
          layout: "Esquerda 50%",
        },
        {
          id: "mt-note-1",
          kind: "app",
          name: "Bloco de Notas",
          target: "notepad.exe",
          monitor: "Monitor 1",
          layout: "Direita 50%",
        },
      ],
    },
  ];
}

export function createInitialGestures(): GesturesConfig {
  return {
    enabled: true,
    mode: "visual",
    minDistancePx: 42,
    sensitivity: 65,
    cancelZonePx: 24,
    showTrail: true,
    assignments: {
      N: { direction: "N", label: "Cima", actionName: "Nova aba", shortcut: "Ctrl+T", requireConfirmation: false, enabled: true },
      NE: { direction: "NE", label: "Cima direita", actionName: "Capturar tela", shortcut: "Win+Shift+S", requireConfirmation: false, enabled: true },
      E: { direction: "E", label: "Direita", actionName: "Avançar", shortcut: "Alt+Right", requireConfirmation: false, enabled: true },
      SE: { direction: "SE", label: "Baixo direita", actionName: "Saturnus Quick", shortcut: "Ctrl+K", requireConfirmation: false, enabled: true },
      S: { direction: "S", label: "Baixo", actionName: "Colar sem formato", shortcut: "Ctrl+Shift+V", requireConfirmation: false, enabled: true },
      SW: { direction: "SW", label: "Baixo esquerda", actionName: "Explorador", shortcut: "Win+E", requireConfirmation: false, enabled: true },
      W: { direction: "W", label: "Esquerda", actionName: "Voltar", shortcut: "Alt+Left", requireConfirmation: false, enabled: true },
      NW: { direction: "NW", label: "Cima esquerda", actionName: "Refazer", shortcut: "Ctrl+Y", requireConfirmation: false, enabled: true },
    },
  };
}

/**
 * Classifies a pointer drag delta `(dx, dy)` into one of 8 compass gesture directions
 * or `null` when inside the cancel zone / below minimum distance.
 */
export function classifyGestureVector(
  dx: number,
  dy: number,
  minDistancePx: number,
  cancelZonePx: number,
): GestureDirection | null {
  const dist = Math.hypot(dx, dy);
  if (dist <= cancelZonePx || dist < minDistancePx) {
    return null;
  }
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const normalized = (angle + 360 + 22.5) % 360;
  const sector = Math.floor(normalized / 45);
  const dirs: readonly GestureDirection[] = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
  return dirs[sector % 8] ?? null;
}

export function createInitialWorkspaceState(): OrbitWorkspaceState {
  return {
    version: 2,
    sidebarCollapsed: false,
    language: detectSystemLanguage(),
    suspended: false,
    fullscreenPause: true,
    autoSwitchProfiles: false,
    activeProfileId: "global",
    profiles: createInitialProfiles(),
    favoriteActionTargets: [],
    recentActionTargets: [],
    automations: createInitialAutomations(),
    workspaces: createInitialWorkspaces(),
    gestures: createInitialGestures(),
    dial: {
      enabled: true,
      activeMode: "volume",
      onlyWhenOrbitActive: true,
      stepSize: 5,
      clickToMuteOrReset: true,
      reducedInstructions: false,
    },
    privacy: {
      privateMode: false,
      savePromptHistory: false,
      saveClipboardHistory: false,
      useSelectionOnDemandOnly: true,
      reviewBeforeSharing: true,
      localInsightsEnabled: false,
      excludedApps: [],
      allowBrowserAiHandoff: true,
    },
    accessibility: {
      leftHandedMode: false,
      dwellActivation: false,
      dwellDelayMs: 650,
      textScale: 100,
      learningHintsEnabled: true,
      trainingModeEnabled: false,
    },
    appearanceExtras: {
      extendedTheme: "lunar",
      ringSizePx: 380,
      iconSizePx: 20,
      showShortcuts: true,
      ringThicknessPx: 1,
      safeCenterPx: 148,
      soundsEnabled: false,
    },
    clipboardSnippets: [],
    clipboardHistory: [],
    clipboardHistoryPaused: false,
    customLibraryActions: [],
    ringSnapshots: [],
    promptHistory: [],
    promptProjects: [],
    customPromptTemplates: [],
    preferredAiDestinationId: "chatgpt",
    customAiDestinations: [],
    personalPromptInstructions: "",
    projectPromptContext: "",
    legacyReviewPending: false,
    deprecatedIntegrationsRemoved: false,
    localInsights: {
      simulatedTriggers: 0,
      promptsPrepared: 0,
      automationsSimulated: 0,
    },
  };
}

/**
 * Checks whether a persisted workspace from an older version may contain
 * legacy auto-seeded entries so we preserve user data while offering local review (V5.0 Section 02).
 */
function detectLegacySeededContent(candidate: Partial<OrbitWorkspaceState>): boolean {
  if (candidate.legacyReviewPending === false) return false;
  const snippets = candidate.clipboardSnippets ?? [];
  const hasLegacySnippetId = snippets.some((s) => s.id === "snip-1" || s.id === "snip-2");
  const flows = candidate.automations ?? [];
  const hasLegacyFlowId = flows.some((f) => f.id === "auto-start-work");
  return hasLegacySnippetId || hasLegacyFlowId;
}

export function loadWorkspaceState(): OrbitWorkspaceState {
  const fallback = createInitialWorkspaceState();
  if (typeof window === "undefined") return fallback;
  try {
    const result = readWithLegacyMigration(window.localStorage, {
      targetKey: WORKSPACE_STORAGE_KEY,
      legacyKey: STORAGE_KEYS.workspaceLegacy,
      backupKey: WORKSPACE_BACKUP_KEY,
      recoveryKey: STORAGE_KEYS.workspaceRecovery,
      validate: isValidWorkspaceCandidate,
      transformLegacy: (raw) => {
        const parsed = JSON.parse(raw) as Partial<OrbitWorkspaceState>;
        return parsed.privacy?.privateMode === true
          ? JSON.stringify({ ...parsed, promptHistory: [], clipboardHistory: [] })
          : raw;
      },
    });
    if (result.source === "invalid-current") {
      // Preserve the corrupted target payload untouched and attempt safe recovery from backup.
      const backupRaw = window.localStorage.getItem(WORKSPACE_BACKUP_KEY);
      const backupParsed = backupRaw ? parseJsonObject(backupRaw) : null;
      if (backupParsed && isValidWorkspaceCandidate(backupParsed)) {
        return mergeWorkspaceState(fallback, backupParsed as Partial<OrbitWorkspaceState>);
      }
      return fallback;
    }
    if (!result.raw) return fallback;
    const parsed = parseJsonObject(result.raw);
    if (!parsed || !isValidWorkspaceCandidate(parsed)) return fallback;
    return mergeWorkspaceState(fallback, parsed as Partial<OrbitWorkspaceState>);
  } catch {
    return fallback;
  }
}

function stripLegacyProviderFields(raw: Record<string, unknown>): {
  hadDeprecated: boolean;
  sanitizedRoot: Record<string, unknown>;
  sanitizedPrivacy: Record<string, unknown>;
} {
  let hadDeprecated = false;
  const sanitizedRoot: Record<string, unknown> = { ...raw };

  if ("localProvider" in sanitizedRoot) {
    const legacyLp = sanitizedRoot.localProvider as Record<string, unknown> | undefined;
    if (
      legacyLp &&
      typeof legacyLp === "object" &&
      (legacyLp.enabled === true ||
        (typeof legacyLp.provider === "string" && legacyLp.provider !== "none") ||
        (typeof legacyLp.endpointUrl === "string" && legacyLp.endpointUrl.trim().length > 0) ||
        (typeof legacyLp.modelName === "string" && legacyLp.modelName.trim().length > 0))
    ) {
      hadDeprecated = true;
    }
    delete sanitizedRoot.localProvider;
  }

  const rawPrivacy =
    raw.privacy && typeof raw.privacy === "object"
      ? (raw.privacy as Record<string, unknown>)
      : {};
  const sanitizedPrivacy: Record<string, unknown> = { ...rawPrivacy };
  if ("allowLocalProviderConnector" in sanitizedPrivacy) {
    if (sanitizedPrivacy.allowLocalProviderConnector === true) hadDeprecated = true;
    delete sanitizedPrivacy.allowLocalProviderConnector;
  }
  if ("allowCustomApiConnector" in sanitizedPrivacy) {
    if (sanitizedPrivacy.allowCustomApiConnector === true) hadDeprecated = true;
    delete sanitizedPrivacy.allowCustomApiConnector;
  }

  return { hadDeprecated, sanitizedRoot, sanitizedPrivacy };
}

function isLegacyDeveloperGithubUrl(raw: string): boolean {
  const trimTrailingSlashes = (value: string): string => {
    let end = value.length;
    while (end > 0 && value.charCodeAt(end - 1) === 47) end -= 1;
    return value.slice(0, end);
  };
  const normalized = trimTrailingSlashes(
    raw
      .trim()
      .replace(/^http:\/\//i, "https://")
      .replace(/^https:\/\/www\./i, "https://"),
  ).toLowerCase();
  const profileBase = trimTrailingSlashes(
    DEVELOPER_LINK_URLS.github
      .trim()
      .replace(/^http:\/\//i, "https://")
      .replace(/^https:\/\/www\./i, "https://"),
  ).toLowerCase();
  if (!normalized || !profileBase) return false;
  return normalized === profileBase || normalized.startsWith(`${profileBase}/`);
}

function sanitizeLegacyAutomations(flows: AutomationFlow[]): AutomationFlow[] {
  return flows.map((flow) => {
    // Only strip from legacy non-timestamped seeded flows; never block user-created flows.
    if (/^auto-\d{10,}$/.test(flow.id)) return flow;
    let changed = false;
    const steps = flow.steps.map((step) => {
      if (step.type === "open-url" && isLegacyDeveloperGithubUrl(step.target)) {
        changed = true;
        return { ...step, target: "" };
      }
      return step;
    });
    return changed ? { ...flow, steps } : flow;
  });
}

function sanitizeLegacyWorkspaces(workspaces: OrbitWorkspacePreset[]): OrbitWorkspacePreset[] {
  return workspaces.map((ws) => {
    if (/^ws-\d{10,}$/.test(ws.id)) return ws;
    let changed = false;
    const entries = ws.entries.map((entry) => {
      if (entry.kind === "url" && isLegacyDeveloperGithubUrl(entry.target)) {
        changed = true;
        return { ...entry, target: "" };
      }
      return entry;
    });
    return changed ? { ...ws, entries } : ws;
  });
}

export function mergeWorkspaceState(
  base: OrbitWorkspaceState,
  candidate: Partial<OrbitWorkspaceState>,
): OrbitWorkspaceState {
  const { hadDeprecated, sanitizedRoot, sanitizedPrivacy } = stripLegacyProviderFields(
    candidate as unknown as Record<string, unknown>,
  );
  const cleanCandidate = sanitizedRoot as Partial<OrbitWorkspaceState>;
  const legacyDetected = detectLegacySeededContent(cleanCandidate);
  return {
    ...base,
    ...cleanCandidate,
    version: 2,
    language:
      cleanCandidate.language === "en-US"
        ? "en-US"
        : cleanCandidate.language === "pt-BR"
          ? "pt-BR"
          : base.language,
    profiles:
      Array.isArray(cleanCandidate.profiles) && cleanCandidate.profiles.length > 0
        ? cleanCandidate.profiles
        : base.profiles,
    automations: Array.isArray(cleanCandidate.automations)
      ? sanitizeLegacyAutomations(cleanCandidate.automations)
      : base.automations,
    workspaces:
      Array.isArray(cleanCandidate.workspaces) && cleanCandidate.workspaces.length > 0
        ? sanitizeLegacyWorkspaces(cleanCandidate.workspaces)
        : base.workspaces,
    promptProjects: Array.isArray(cleanCandidate.promptProjects)
      ? cleanCandidate.promptProjects
      : base.promptProjects,
    promptHistory: Array.isArray(cleanCandidate.promptHistory)
      ? cleanCandidate.promptHistory
      : base.promptHistory,
    customPromptTemplates: Array.isArray(cleanCandidate.customPromptTemplates)
      ? cleanCandidate.customPromptTemplates
      : base.customPromptTemplates,
    customLibraryActions: Array.isArray(cleanCandidate.customLibraryActions)
      ? cleanCandidate.customLibraryActions
      : base.customLibraryActions,
    ringSnapshots: Array.isArray(cleanCandidate.ringSnapshots)
      ? cleanCandidate.ringSnapshots
      : base.ringSnapshots,
    clipboardSnippets: Array.isArray(cleanCandidate.clipboardSnippets)
      ? cleanCandidate.clipboardSnippets
      : base.clipboardSnippets,
    gestures: {
      ...base.gestures,
      ...(cleanCandidate.gestures ?? {}),
      assignments: {
        ...base.gestures.assignments,
        ...(cleanCandidate.gestures?.assignments ?? {}),
      },
    },
    dial: {
      ...base.dial,
      ...(cleanCandidate.dial ?? {}),
    },
    privacy: {
      ...base.privacy,
      ...(sanitizedPrivacy as Partial<PrivacyConfig>),
      excludedApps: Array.isArray(sanitizedPrivacy.excludedApps)
        ? (sanitizedPrivacy.excludedApps as string[])
        : base.privacy.excludedApps,
    },
    accessibility: {
      ...base.accessibility,
      ...(cleanCandidate.accessibility ?? {}),
    },
    appearanceExtras: {
      ...base.appearanceExtras,
      ...(cleanCandidate.appearanceExtras ?? {}),
    },
    legacyReviewPending:
      typeof cleanCandidate.legacyReviewPending === "boolean"
        ? cleanCandidate.legacyReviewPending
        : legacyDetected,
    deprecatedIntegrationsRemoved:
      hadDeprecated || cleanCandidate.deprecatedIntegrationsRemoved === true,
  };
}

/**
 * Single source of truth for stripping private histories (promptHistory / clipboardHistory)
 * before persisting locally, sending to the native Tauri host, or exporting backups.
 */
export function sanitizeWorkspaceForPersistence(
  state: OrbitWorkspaceState,
  options?: { alwaysStripHistories?: boolean },
): OrbitWorkspaceState {
  const shouldStrip = options?.alwaysStripHistories === true || state.privacy.privateMode === true;
  if (!shouldStrip) {
    return state;
  }
  return {
    ...state,
    promptHistory: [],
    clipboardHistory: [],
  };
}

/**
 * Serializes workspace state after applying centralized privacy sanitization.
 */
export function serializeWorkspaceForPersistence(state: OrbitWorkspaceState): string {
  return JSON.stringify(sanitizeWorkspaceForPersistence(state));
}

export function saveWorkspaceState(state: OrbitWorkspaceState): boolean {
  if (typeof window === "undefined") return false;
  try {
    const toPersist = sanitizeWorkspaceForPersistence(state);
    const existing = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (existing !== null) {
      const existingParsed = parseJsonObject(existing);
      if (existingParsed && isValidWorkspaceCandidate(existingParsed)) {
        const safeBackup = state.privacy.privateMode
          ? JSON.stringify({
              ...existingParsed,
              promptHistory: [],
              clipboardHistory: [],
            })
          : existing;
        window.localStorage.setItem(WORKSPACE_BACKUP_KEY, safeBackup);
      } else if (window.localStorage.getItem(STORAGE_KEYS.workspaceRecovery) === null) {
        // Never overwrite a valid backup with corrupted JSON; preserve it in recovery.
        window.localStorage.setItem(STORAGE_KEYS.workspaceRecovery, existing);
      }
    }
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(toPersist));
    return true;
  } catch {
    return false;
  }
}

export function clearWorkspaceState(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return clearMigratedStorage(window.localStorage, WORKSPACE_STORAGE_KEY, WORKSPACE_BACKUP_KEY);
  } catch {
    return false;
  }
}

/**
 * Strips any potentially sensitive fields before exporting JSON backup (V5.0 Sections 01 & 14).
 */
export function buildSafeExportPayload(
  config: unknown,
  workspace: OrbitWorkspaceState,
): string {
  const sanitizedState = sanitizeWorkspaceForPersistence(workspace, {
    alwaysStripHistories: true,
  });
  const { sanitizedRoot, sanitizedPrivacy } = stripLegacyProviderFields(
    sanitizedState as unknown as Record<string, unknown>,
  );
  const sanitizedWorkspace = {
    ...sanitizedRoot,
    privacy: sanitizedPrivacy,
    promptHistory: [],
    clipboardHistory: [],
    deprecatedIntegrationsRemoved: false,
  };
  return JSON.stringify(
    {
      saturnusBackupVersion: 2,
      orbitBackupVersion: 2,
      exportedAt: new Date().toISOString(),
      config,
      workspace: sanitizedWorkspace,
    },
    null,
    2,
  );
}

export interface ImportPreviewResult {
  valid: boolean;
  error?: string;
  profileCount?: number;
  automationCount?: number;
  workspaceCount?: number;
  customActionCount?: number;
  snapshotCount?: number;
  deprecatedIntegrationsDetected?: boolean;
  parsedConfig?: unknown;
  parsedWorkspace?: Partial<OrbitWorkspaceState>;
}

export function previewImportedBackup(rawJson: string): ImportPreviewResult {
  try {
    const parsed = parseJsonObject(rawJson);
    if (!parsed) {
      return { valid: false, error: "Arquivo JSON inválido." };
    }
    const ws = "workspace" in parsed ? parseJsonObject(JSON.stringify(parsed.workspace)) : null;
    const config = "config" in parsed ? parseJsonObject(JSON.stringify(parsed.config)) : null;
    if ((!ws && !config) ||
      ("workspace" in parsed && (!ws || !isValidWorkspaceCandidate(ws))) ||
      ("config" in parsed && (!config || !isValidOrbitConfigCandidate(config)))) {
      return { valid: false, error: "Estrutura de backup inválida ou incompatível com o Saturnus Actio." };
    }
    const stripped = ws
      ? stripLegacyProviderFields(ws)
      : { hadDeprecated: false, sanitizedRoot: undefined, sanitizedPrivacy: undefined };
    const cleanWs = stripped.sanitizedRoot
      ? ({
          ...stripped.sanitizedRoot,
          ...(ws && "privacy" in ws ? { privacy: stripped.sanitizedPrivacy } : {}),
          // Never resurrect private prompt/clipboard histories from imported backup files.
          promptHistory: [],
          clipboardHistory: [],
        } as Partial<OrbitWorkspaceState>)
      : undefined;
    return {
      valid: true,
      profileCount: Array.isArray(cleanWs?.profiles) ? cleanWs.profiles.length : 0,
      automationCount: Array.isArray(cleanWs?.automations) ? cleanWs.automations.length : 0,
      workspaceCount: Array.isArray(cleanWs?.workspaces) ? cleanWs.workspaces.length : 0,
      customActionCount: Array.isArray(cleanWs?.customLibraryActions)
        ? cleanWs.customLibraryActions.length
        : 0,
      snapshotCount: Array.isArray(cleanWs?.ringSnapshots) ? cleanWs.ringSnapshots.length : 0,
      deprecatedIntegrationsDetected: stripped.hadDeprecated,
      parsedConfig: config ?? undefined,
      parsedWorkspace: cleanWs,
    };
  } catch {
    return { valid: false, error: "Erro de sintaxe ao ler o JSON." };
  }
}

export const AUTOMATION_STEP_META: Record<
  AutomationStepType,
  { label: string; labelEn: string; placeholder: string; placeholderEn: string; safeNote: string; safeNoteEn: string }
> = {
  "open-app": {
    label: "Abrir aplicativo",
    labelEn: "Open application",
    placeholder: "Escolher aplicativo",
    placeholderEn: "Choose application",
    safeNote: "Executável direto sem shell",
    safeNoteEn: "Direct executable without shell",
  },
  "open-file": {
    label: "Abrir arquivo",
    labelEn: "Open file",
    placeholder: "Selecionar arquivo",
    placeholderEn: "Select file",
    safeNote: "Valida caminho local",
    safeNoteEn: "Validates local path",
  },
  "open-folder": {
    label: "Abrir pasta",
    labelEn: "Open folder",
    placeholder: "Selecionar pasta",
    placeholderEn: "Select folder",
    safeNote: "Usa pastas conhecidas ou caminho local",
    safeNoteEn: "Uses known folders or local path",
  },
  "open-url": {
    label: "Abrir endereço HTTP/HTTPS",
    labelEn: "Open HTTP/HTTPS URL",
    placeholder: "https://example.com",
    placeholderEn: "https://example.com",
    safeNote: "Somente http(s)",
    safeNoteEn: "http(s) only",
  },
  "run-shortcut": {
    label: "Executar atalho",
    labelEn: "Run shortcut",
    placeholder: "Ctrl+Shift+S",
    placeholderEn: "Ctrl+Shift+S",
    safeNote: "Via SendInput com restauração de foco",
    safeNoteEn: "Via SendInput with focus restore",
  },
  "insert-text": {
    label: "Inserir texto",
    labelEn: "Insert text",
    placeholder: "Texto ou {{variavel}}",
    placeholderEn: "Text or {{variable}}",
    safeNote: "Sem execução de código",
    safeNoteEn: "No code execution",
  },
  "wait-delay": {
    label: "Aguardar intervalo",
    labelEn: "Wait delay",
    placeholder: "500 ms",
    placeholderEn: "500 ms",
    safeNote: "Intervalo limitado",
    safeNoteEn: "Bounded delay",
  },
  "wait-window": {
    label: "Aguardar abertura de janela",
    labelEn: "Wait for window",
    placeholder: "Nome da janela",
    placeholderEn: "Window title",
    safeNote: "Com tempo máximo configurável",
    safeNoteEn: "With configurable timeout",
  },
  "check-condition": {
    label: "Verificar condição",
    labelEn: "Check condition",
    placeholder: "aplicativo_ativo == editor",
    placeholderEn: "active_app == editor",
    safeNote: "Avaliação determinística",
    safeNoteEn: "Deterministic check",
  },
  "repeat-limit": {
    label: "Repetir com limite",
    labelEn: "Repeat with limit",
    placeholder: "3 vezes (máx. 10)",
    placeholderEn: "3 times (max 10)",
    safeNote: "Limite rígido contra loops",
    safeNoteEn: "Hard loop cap",
  },
  "ask-input": {
    label: "Solicitar informação",
    labelEn: "Ask for input",
    placeholder: "Meu projeto",
    placeholderEn: "My project",
    safeNote: "Diálogo local ao usuário",
    safeNoteEn: "Local user dialog",
  },
  "set-variable": {
    label: "Utilizar variável",
    labelEn: "Set variable",
    placeholder: "projeto = Meu projeto",
    placeholderEn: "project = My project",
    safeNote: "Escopo local do fluxo",
    safeNoteEn: "Flow-local scope",
  },
  "adjust-volume": {
    label: "Ajustar volume",
    labelEn: "Adjust volume",
    placeholder: "65%",
    placeholderEn: "65%",
    safeNote: "Áudio do sistema",
    safeNoteEn: "System audio",
  },
  "arrange-windows": {
    label: "Organizar janelas",
    labelEn: "Arrange windows",
    placeholder: "lado-a-lado",
    placeholderEn: "side-by-side",
    safeNote: "Layout previsível",
    safeNoteEn: "Predictable layout",
  },
  "show-notification": {
    label: "Exibir notificação",
    labelEn: "Show notification",
    placeholder: "Fluxo concluído.",
    placeholderEn: "Flow completed.",
    safeNote: "Aviso local",
    safeNoteEn: "Local notice",
  },
  "request-confirmation": {
    label: "Solicitar confirmação",
    labelEn: "Request confirmation",
    placeholder: "Deseja prosseguir?",
    placeholderEn: "Do you want to continue?",
    safeNote: "Confirmação explícita",
    safeNoteEn: "Explicit confirmation",
  },
};
