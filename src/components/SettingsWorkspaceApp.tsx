import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../styles/desktop.css";
import { matchesKeyboardShortcutEvent } from "../core/actionValidation";
import { createDefaultConfig, parseOrbitConfig } from "../core/configStore";
import { isValidWorkspaceCandidate, parseJsonObject } from "../core/legacyMigration";
import {
  applyRecipeToConfig,
  createRingSnapshot,
  prependRingSnapshot,
  removeRingSnapshot,
  type CustomLibraryAction,
  type RingSnapshot,
} from "../core/libraryWorkspace";
import {
  clearDemoConfig,
  clearNativeWorkspaceJson,
  getPlatformCapabilities,
  isTauriRuntime,
  loadInitialConfig,
  loadNativeConfig,
  loadNativeWorkspaceJson,
  persistDemoConfig,
  resetNativeConfig,
  saveNativeConfig,
  saveNativeWorkspaceJson,
  subscribeNativeOverlayEvents,
  syncNativeActivationSuspended,
  syncNativeExcludedApps,
} from "../core/platformAdapter";
import { CONTEXTUAL_ASSISTANT_SLOTS } from "../core/promptEngine";
import type {
  DeveloperLanguage,
  OrbitConfigV1,
  RingActionConfig,
  SettingsSection,
} from "../core/types";
import {
  clearWorkspaceState,
  createInitialWorkspaceState,
  loadWorkspaceState,
  mergeWorkspaceState,
  saveWorkspaceState,
  serializeWorkspaceForPersistence,
  type ExtendedTheme,
  type ImportPreviewResult,
  type OrbitWorkspaceState,
} from "../core/workspaceStore";
import type { OrbitRecipe } from "../data/orbitRecipes";
import { LanguageProvider } from "../locales/LanguageContext";
import { tx } from "../locales/i18n";
import type { SettingsHubSubArea } from "./OrbitSearchModal";
import { RadialMenu } from "./RadialMenu";
import { SettingsShell, type PrimaryV5Section } from "./SettingsShell";

// Lazy-loaded feature modules so each section & modal splits into its own on-demand chunk
const RingEditor = lazy(() => import("./RingEditor").then((m) => ({ default: m.RingEditor })));
const LibraryPanel = lazy(() =>
  import("./LibraryPanel").then((m) => ({ default: m.LibraryPanel })),
);
const AutomationsPanel = lazy(() =>
  import("./AutomationsPanel").then((m) => ({ default: m.AutomationsPanel })),
);
const AssistantPanel = lazy(() =>
  import("./AssistantPanel").then((m) => ({ default: m.AssistantPanel })),
);
const SettingsHubPanel = lazy(() =>
  import("./SettingsHubPanel").then((m) => ({ default: m.SettingsHubPanel })),
);
const OrbitSearchModal = lazy(() =>
  import("./OrbitSearchModal").then((m) => ({ default: m.OrbitSearchModal })),
);
const OnboardingFlow = lazy(() =>
  import("./OnboardingFlow").then((m) => ({ default: m.OnboardingFlow })),
);
const OrbitDialOverlaySimulator = lazy(() =>
  import("./OrbitDialOverlaySimulator").then((m) => ({ default: m.OrbitDialOverlaySimulator })),
);

function shouldOpenOnboardingFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") return false;
  return params.get("onboarding") === "1";
}

function shouldOpenSearchFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("search") === "1";
}

function isAutostartUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("autostart") === "1";
}

function resolveEffectiveTheme(
  extended: ExtendedTheme,
): "lunar" | "alchemy" | "light" | "high-contrast" {
  if (extended === "system") {
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: light)").matches
    ) {
      return "light";
    }
    return "lunar";
  }
  return extended;
}

function mapLegacySectionToV5(
  sec: SettingsSection,
): { section: PrimaryV5Section; settingsSubArea?: SettingsHubSubArea } {
  switch (sec) {
    case "ring":
    case "library":
    case "automations":
    case "assistant":
    case "settings":
      return { section: sec };
    case "controls":
    case "activation":
      return { section: "settings", settingsSubArea: "controls" };
    case "appearance":
    case "preferences":
      return { section: "settings", settingsSubArea: "appearance" };
    case "about":
      return { section: "settings", settingsSubArea: "about" };
    case "developer":
      return { section: "settings", settingsSubArea: "developer" };
    default:
      return { section: "ring" };
  }
}

function PanelFallback({ language }: { language: "pt-BR" | "en-US" }) {
  return (
    <div className="panel surface-enter" role="status" aria-live="polite" style={{ padding: 28 }}>
      <p className="panel-desc" style={{ margin: 0 }}>
        {tx(language, "Carregando módulo...", "Loading module...")}
      </p>
    </div>
  );
}

export function SettingsWorkspaceApp() {
  const capabilities = useMemo(() => getPlatformCapabilities(), []);

  const [config, setConfig] = useState<OrbitConfigV1>(() => loadInitialConfig());
  const [workspace, setWorkspace] = useState<OrbitWorkspaceState>(() => loadWorkspaceState());
  const [activeSection, setActiveSection] = useState<PrimaryV5Section>("ring");
  const [settingsSubArea, setSettingsSubArea] = useState<SettingsHubSubArea>("general");
  const [settingsSearchQuery, setSettingsSearchQuery] = useState("");
  const [libraryInitialTab, setLibraryInitialTab] = useState<"actions" | "recipes" | "snapshots">(
    "actions",
  );
  const [libraryCreateSignal, setLibraryCreateSignal] = useState(0);
  const [recipeUndoSnapshot, setRecipeUndoSnapshot] = useState<OrbitConfigV1 | null>(null);

  // Contextual header triggers for Automations & Assistant
  const [automationCreateSignal, setAutomationCreateSignal] = useState(0);
  const [automationSimulateSignal, setAutomationSimulateSignal] = useState(0);
  const [assistantNewPromptSignal, setAssistantNewPromptSignal] = useState(0);

  const [assistantTemplateId, setAssistantTemplateId] = useState<string | null>(null);
  const [developerLanguage, setDeveloperLanguage] = useState<DeveloperLanguage>(
    () => workspace.language,
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveNoticeAction, setSaveNoticeAction] = useState<{
    label: string;
    onClick: () => void;
  } | null>(null);
  const [showSearchModal, setShowSearchModal] = useState<boolean>(() => shouldOpenSearchFromUrl());
  const [searchInitialQuery, setSearchInitialQuery] = useState("");
  const [showOverlayModal, setShowOverlayModal] = useState(false);
  const [overlayMode, setOverlayMode] = useState<"main" | "assistant" | "dial">("main");
  const [overlayModalFeedback, setOverlayModalFeedback] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() =>
    shouldOpenOnboardingFromUrl(),
  );

  // Undo / Redo stacks for Ring edits
  const [undoStack, setUndoStack] = useState<OrbitConfigV1[]>([]);
  const [redoStack, setRedoStack] = useState<OrbitConfigV1[]>([]);

  const [openToken, setOpenToken] = useState(0);
  const noticeTimerRef = useRef<number | null>(null);
  const revision = useRef(0);
  const workspaceRevision = useRef(0);
  const writes = useRef(Promise.resolve());
  const workspaceWrites = useRef(Promise.resolve());
  const saveTimerRef = useRef<number | null>(null);
  const latestWorkspaceRef = useRef<OrbitWorkspaceState>(workspace);
  latestWorkspaceRef.current = workspace;

  const lang = workspace.language;
  const effectiveTheme = useMemo(
    () => resolveEffectiveTheme(workspace.appearanceExtras.extendedTheme),
    [workspace.appearanceExtras.extendedTheme],
  );
  const activeProfile =
    workspace.profiles.find((p) => p.id === workspace.activeProfileId) ?? workspace.profiles[0];

  // Sync window mode, theme, language, text scale, left-handed mode, and reduced-motion on document root
  useEffect(() => {
    document.body.dataset.windowMode = "settings";
    document.documentElement.dataset.theme = effectiveTheme;
    document.documentElement.lang = lang;
    document.documentElement.dataset.reducedMotion = String(config.appearance.reducedMotion);
    document.documentElement.dataset.textScale = String(workspace.accessibility.textScale);
    document.documentElement.dataset.leftHanded = String(workspace.accessibility.leftHandedMode);
  }, [
    effectiveTheme,
    lang,
    config.appearance.reducedMotion,
    workspace.accessibility.textScale,
    workspace.accessibility.leftHandedMode,
  ]);

  // Keep Developer panel language synced with global workspace language
  useEffect(() => {
    setDeveloperLanguage(lang);
  }, [lang]);

  // Sync excluded apps and temporary suspension state to native Tauri host
  useEffect(() => {
    if (!isTauriRuntime()) return;
    void syncNativeActivationSuspended(workspace.suspended);
    void syncNativeExcludedApps(workspace.privacy.excludedApps);
  }, [workspace.suspended, workspace.privacy.excludedApps]);

  // Hydrate persisted config & workspace state from native Rust backend when running inside Tauri
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    const configRevAtStart = revision.current;
    const wsRevAtStart = workspaceRevision.current;
    void loadNativeConfig().then((loaded) => {
      if (!active || revision.current !== configRevAtStart) return;
      setConfig(loaded);
      if (
        !isAutostartUrl() &&
        loaded.preferences.showOnboardingOnFirstRun &&
        !loaded.preferences.onboardingCompleted
      ) {
        setShowOnboarding(true);
      }
    });
    void loadNativeWorkspaceJson().then((raw) => {
      if (!active || !raw || workspaceRevision.current !== wsRevAtStart) return;
      try {
        const parsed = parseJsonObject(raw);
        if (parsed && isValidWorkspaceCandidate(parsed)) {
          const merged = mergeWorkspaceState(latestWorkspaceRef.current, parsed as Partial<OrbitWorkspaceState>);
          latestWorkspaceRef.current = merged;
          setWorkspace(merged);
        }
      } catch {
        // Ignore malformed native workspace JSON safely
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const flashNotice = useCallback(
    (text?: string, action?: { label: string; onClick: () => void } | null) => {
      if (!text) return;
      setSaveNotice(text);
      setSaveNoticeAction(action ?? null);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(
        () => {
          setSaveNotice(null);
          setSaveNoticeAction(null);
        },
        action ? 5200 : 3200,
      );
    },
    [],
  );

  const navigateTo = useCallback(
    (section: SettingsSection, subArea?: SettingsHubSubArea) => {
      const mapped = mapLegacySectionToV5(section);
      setActiveSection(mapped.section);
      if (subArea) {
        setSettingsSubArea(subArea);
      } else if (mapped.settingsSubArea) {
        setSettingsSubArea(mapped.settingsSubArea);
      }
    },
    [],
  );

  const persistWorkspace = useCallback(
    (
      next: OrbitWorkspaceState,
      options?: {
        notice?: string;
        undoAction?: () => void;
        reportSuccess?: boolean;
      },
    ): Promise<boolean> => {
      latestWorkspaceRef.current = next;
      setWorkspace(next);
      const localOk = saveWorkspaceState(next);
      const wsVersion = ++workspaceRevision.current;

      const reportFailure = () => {
        if (wsVersion !== workspaceRevision.current) return;
        flashNotice(
          tx(next.language, "Falha ao gravar dados locais.", "Failed to persist local data."),
        );
      };

      if (isTauriRuntime()) {
        const sanitizedPayload = serializeWorkspaceForPersistence(next);
        const operation = workspaceWrites.current.then(async () => {
          if (wsVersion !== workspaceRevision.current) return false;
          const nativeOk = await saveNativeWorkspaceJson(sanitizedPayload);
          if (!nativeOk) {
            reportFailure();
          } else if (options?.reportSuccess !== false && options?.notice && wsVersion === workspaceRevision.current) {
            flashNotice(
              options.notice,
              options.undoAction
                ? { label: tx(next.language, "Desfazer", "Undo"), onClick: options.undoAction }
                : null,
            );
          }
          return nativeOk && wsVersion === workspaceRevision.current;
        });
        workspaceWrites.current = operation.then(() => undefined);
        return operation;
      }

      if (localOk) {
        if (options?.reportSuccess !== false && options?.notice) {
          flashNotice(
            options.notice,
            options.undoAction
              ? { label: tx(next.language, "Desfazer", "Undo"), onClick: options.undoAction }
              : null,
          );
        }
      } else {
        reportFailure();
      }
      return Promise.resolve(localOk);
    },
    [flashNotice],
  );

  const handleUpdateWorkspace = useCallback(
    (next: OrbitWorkspaceState, notice?: string, undoAction?: () => void) => {
      persistWorkspace(next, { notice, undoAction });
    },
    [persistWorkspace],
  );

  const handleTogglePrivateMode = useCallback(() => {
    const nextPrivate = !workspace.privacy.privateMode;
    handleUpdateWorkspace(
      {
        ...workspace,
        privacy: {
          ...workspace.privacy,
          privateMode: nextPrivate,
        },
      },
      nextPrivate
        ? tx(
            lang,
            "Modo privado (Saturnus Private) ativado.",
            "Private mode (Saturnus Private) enabled.",
          )
        : tx(lang, "Modo privado desativado.", "Private mode disabled."),
    );
  }, [workspace, lang, handleUpdateWorkspace]);

  const persistConfig = useCallback(
    (next: OrbitConfigV1, notice?: string, extraWorkspace?: OrbitWorkspaceState, undoAction?: () => void) => {
      setConfig(next);
      const baseWs = extraWorkspace ?? latestWorkspaceRef.current;
      const updatedWs: OrbitWorkspaceState = {
        ...baseWs,
        profiles: baseWs.profiles.map((p) =>
          p.id === baseWs.activeProfileId
            ? { ...p, slotCount: next.slotCount, slots: next.slots }
            : p,
        ),
      };
      const workspaceSaved = persistWorkspace(updatedWs, { reportSuccess: false });

      const version = ++revision.current;
      setSaveNotice(null);
      const report = async (configOk: boolean) => {
        const workspaceOk = await workspaceSaved;
        if (version !== revision.current) return;
        if (configOk && workspaceOk) flashNotice(notice, undoAction
          ? { label: tx(lang, "Desfazer", "Undo"), onClick: undoAction }
          : null);
        else {
          if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
          setSaveNotice(
            tx(
              lang,
              "Falha ao salvar. Revise os campos e tente editar novamente.",
              "Failed to save. Check the fields and try again.",
            ),
          );
        }
      };
      if (isTauriRuntime()) {
        if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          saveTimerRef.current = null;
          writes.current = writes.current.then(async () => {
            if (version === revision.current) await report(await saveNativeConfig(next));
          });
        }, 120);
      } else {
        void report(persistDemoConfig(next));
      }
    },
    [flashNotice, lang, persistWorkspace],
  );

  const handleUpdateConfig = useCallback(
    (next: OrbitConfigV1, notice?: string) => {
      setUndoStack((prev) => [...prev.slice(-19), config]);
      setRedoStack([]);
      persistConfig(next, notice);
    },
    [config, persistConfig],
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-19), config]);
      persistConfig(previous, tx(lang, "Alteração desfeita.", "Change undone."));
      return prev.slice(0, -1);
    });
  }, [config, lang, persistConfig]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-19), config]);
      persistConfig(next, tx(lang, "Alteração refeita.", "Change redone."));
      return prev.slice(0, -1);
    });
  }, [config, lang, persistConfig]);

  const handleSelectProfile = useCallback(
    (profileId: string) => {
      const target = workspace.profiles.find((p) => p.id === profileId);
      if (!target) return;
      const nextWs = { ...workspace, activeProfileId: profileId };
      handleUpdateWorkspace(nextWs);
      persistConfig(
        {
          ...config,
          slotCount: target.slotCount,
          slots: target.slots,
        },
        tx(lang, `Perfil ativo: ${target.name}.`, `Active profile: ${target.name}.`),
      );
    },
    [workspace, config, lang, handleUpdateWorkspace, persistConfig],
  );

  const handleUndoRecipe = useCallback(() => {
    if (!recipeUndoSnapshot) return;
    persistConfig(
      recipeUndoSnapshot,
      tx(lang, "Aplicação do pacote desfeita.", "Recipe application undone."),
    );
    setRecipeUndoSnapshot(null);
  }, [recipeUndoSnapshot, lang, persistConfig]);

  const handleApplyRecipe = useCallback(
    (recipe: OrbitRecipe) => {
      const previousConfig = config;
      setRecipeUndoSnapshot(previousConfig);
      const snapshot = createRingSnapshot(
        previousConfig,
        workspace.activeProfileId,
        activeProfile?.name ?? tx(lang, "Uso geral", "General"),
        "before-recipe",
        tx(
          lang,
          `Antes de "${recipe.namePt}"`,
          `Before "${recipe.nameEn}"`,
        ),
      );
      const nextWorkspace: OrbitWorkspaceState = {
        ...workspace,
        ringSnapshots: prependRingSnapshot(workspace.ringSnapshots, snapshot),
      };

      const nextConfig = applyRecipeToConfig(previousConfig, recipe, lang);
      setUndoStack((prev) => [...prev.slice(-19), previousConfig]);
      setRedoStack([]);
      persistConfig(nextConfig, undefined, nextWorkspace);
      flashNotice(
        tx(
          lang,
          `Pacote "${recipe.namePt}" aplicado. Snapshot salvo.`,
          `Pack "${recipe.nameEn}" applied. Snapshot saved.`,
        ),
        {
          label: tx(lang, "Desfazer", "Undo"),
          onClick: () => {
            persistConfig(
              previousConfig,
              tx(lang, "Aplicação do pacote desfeita.", "Recipe application undone."),
            );
            setRecipeUndoSnapshot(null);
          },
        },
      );
    },
    [config, workspace, activeProfile, lang, persistConfig, flashNotice],
  );

  const handleSaveCustomAction = useCallback(
    (action: CustomLibraryAction, isEdit: boolean) => {
      const nextList = isEdit
        ? workspace.customLibraryActions.map((item) => (item.id === action.id ? action : item))
        : [action, ...workspace.customLibraryActions];
      handleUpdateWorkspace(
        {
          ...workspace,
          customLibraryActions: nextList,
        },
        isEdit
          ? tx(lang, `Comando "${action.label}" atualizado.`, `Command "${action.label}" updated.`)
          : tx(lang, `Comando "${action.label}" criado.`, `Command "${action.label}" created.`),
      );
    },
    [workspace, lang, handleUpdateWorkspace],
  );

  const handleDeleteCustomAction = useCallback(
    (actionId: string, label: string) => {
      const previousList = workspace.customLibraryActions;
      handleUpdateWorkspace(
        {
          ...workspace,
          customLibraryActions: previousList.filter((item) => item.id !== actionId),
        },
      );
      flashNotice(
        tx(lang, `Comando "${label}" excluído.`, `Command "${label}" deleted.`),
        {
          label: tx(lang, "Desfazer", "Undo"),
          onClick: () => {
            const restored: OrbitWorkspaceState = {
              ...latestWorkspaceRef.current,
              customLibraryActions: previousList,
            };
            persistWorkspace(restored, {
              notice: tx(lang, "Comando restaurado.", "Command restored."),
            });
          },
        },
      );
    },
    [workspace, lang, handleUpdateWorkspace, persistWorkspace, flashNotice],
  );

  const handleSaveSnapshot = useCallback(
    (label: string) => {
      const fallbackLabel = tx(
        lang,
        `Snapshot de ${activeProfile?.name ?? "Uso geral"}`,
        `Snapshot of ${activeProfile?.name ?? "General"}`,
      );
      const snapshot = createRingSnapshot(
        config,
        workspace.activeProfileId,
        activeProfile?.name ?? tx(lang, "Uso geral", "General"),
        "manual",
        label || fallbackLabel,
      );
      handleUpdateWorkspace(
        {
          ...workspace,
          ringSnapshots: prependRingSnapshot(workspace.ringSnapshots, snapshot),
        },
        tx(lang, `Snapshot "${snapshot.label}" salvo.`, `Snapshot "${snapshot.label}" saved.`),
      );
    },
    [config, workspace, activeProfile, lang, handleUpdateWorkspace],
  );

  const handleRestoreSnapshot = useCallback(
    (snapshot: RingSnapshot) => {
      const previousConfig = config;
      const safetySnapshot = createRingSnapshot(
        previousConfig,
        workspace.activeProfileId,
        activeProfile?.name ?? tx(lang, "Uso geral", "General"),
        "before-restore",
        tx(
          lang,
          `Antes de restaurar "${snapshot.label}"`,
          `Before restoring "${snapshot.label}"`,
        ),
      );
      const nextWorkspace: OrbitWorkspaceState = {
        ...workspace,
        ringSnapshots: prependRingSnapshot(workspace.ringSnapshots, safetySnapshot),
      };

      const restoredConfig: OrbitConfigV1 = {
        ...previousConfig,
        slotCount: snapshot.slotCount,
        slots: snapshot.slots.map((s) => ({ ...s })),
      };
      setUndoStack((prev) => [...prev.slice(-19), previousConfig]);
      setRedoStack([]);
      persistConfig(restoredConfig, undefined, nextWorkspace);
      flashNotice(
        tx(
          lang,
          `Snapshot "${snapshot.label}" restaurado.`,
          `Snapshot "${snapshot.label}" restored.`,
        ),
        {
          label: tx(lang, "Desfazer", "Undo"),
          onClick: () => {
            persistConfig(
              previousConfig,
              tx(lang, "Restauração desfeita.", "Restore undone."),
            );
          },
        },
      );
    },
    [config, workspace, activeProfile, lang, persistConfig, flashNotice],
  );

  const handleDeleteSnapshot = useCallback(
    (snapshot: RingSnapshot) => {
      const previousSnapshots = workspace.ringSnapshots;
      handleUpdateWorkspace({
        ...workspace,
        ringSnapshots: removeRingSnapshot(previousSnapshots, snapshot.id),
      });
      flashNotice(
        tx(lang, `Snapshot "${snapshot.label}" excluído.`, `Snapshot "${snapshot.label}" deleted.`),
        {
          label: tx(lang, "Desfazer", "Undo"),
          onClick: () => {
            const restored: OrbitWorkspaceState = {
              ...latestWorkspaceRef.current,
              ringSnapshots: previousSnapshots,
            };
            persistWorkspace(restored, {
              notice: tx(lang, "Snapshot restaurado.", "Snapshot restored."),
            });
          },
        },
      );
    },
    [workspace, lang, handleUpdateWorkspace, persistWorkspace, flashNotice],
  );

  const handleResetDefaults = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    ++revision.current;
    ++workspaceRevision.current;
    await Promise.all([writes.current, workspaceWrites.current]);

    const nativeClearOk = await clearNativeWorkspaceJson();
    if (isTauriRuntime() && !nativeClearOk) {
      flashNotice(
        tx(
          lang,
          "Falha ao limpar os dados persistidos no Windows. Nenhuma alteração local foi aplicada.",
          "Failed to clear persisted Windows data. No local reset was applied.",
        ),
      );
      return;
    }

    const localClearOk = clearWorkspaceState();
    if (!localClearOk) {
      flashNotice(tx(lang,
        "Falha ao limpar o armazenamento local. A redefinição pode estar incompleta; tente novamente.",
        "Failed to clear local storage. Reset may be incomplete; please retry."));
      return;
    }

    const freshWs = createInitialWorkspaceState();
    latestWorkspaceRef.current = freshWs;
    setWorkspace(freshWs);
    setUndoStack([]);
    setRedoStack([]);
    setRecipeUndoSnapshot(null);

    if (isTauriRuntime()) {
      const fresh = await resetNativeConfig();
      if (!fresh) {
        flashNotice(tx(lang,
          "Dados de trabalho limpos, mas a restauração das configurações do Windows falhou.",
          "Workspace cleared, but resetting Windows settings failed."));
        return;
      }
      setConfig(fresh);
      flashNotice(
        tx(lang, "Configurações restauradas para os padrões neutros.", "Settings restored to neutral defaults."),
      );
      return;
    }

    if (!clearDemoConfig()) {
      flashNotice(tx(lang,
        "Dados de trabalho limpos, mas a restauração das configurações falhou.",
        "Workspace cleared, but resetting settings failed."));
      return;
    }
    const fresh = createDefaultConfig();
    setConfig(fresh);
    flashNotice(
      tx(lang, "Dados locais limpos e padrões neutros restaurados.", "Local data cleared and neutral defaults restored."),
    );
  }, [flashNotice, lang]);

  const handleImportBackup = useCallback(
    (preview: ImportPreviewResult) => {
      if (!preview.valid) return;
      const previousConfig = config;
      const previousWorkspace = workspace;
      const safetySnapshot = createRingSnapshot(
        previousConfig,
        previousWorkspace.activeProfileId,
        activeProfile?.name ?? tx(lang, "Uso geral", "General"),
        "before-restore",
        tx(lang, "Antes de importar backup", "Before importing backup"),
      );

      let nextWorkspace = previousWorkspace;
      if (preview.parsedWorkspace) {
        const merged = mergeWorkspaceState(createInitialWorkspaceState(), preview.parsedWorkspace);
        nextWorkspace = {
          ...merged,
          ringSnapshots: prependRingSnapshot(merged.ringSnapshots, safetySnapshot),
        };
      } else {
        nextWorkspace = {
          ...previousWorkspace,
          ringSnapshots: prependRingSnapshot(previousWorkspace.ringSnapshots, safetySnapshot),
        };
      }

      const notice = tx(lang, "Backup importado com snapshot de segurança.", "Backup imported with safety snapshot.");
      const undoAction = () => {
        persistConfig(
          previousConfig,
          tx(lang, "Importação de backup desfeita.", "Backup import undone."),
          previousWorkspace,
        );
      };
      if (preview.parsedConfig && typeof preview.parsedConfig === "object") {
        const nextConfig = parseOrbitConfig(JSON.stringify(preview.parsedConfig));
        setUndoStack((prev) => [...prev.slice(-19), previousConfig]);
        setRedoStack([]);
        persistConfig(nextConfig, notice, nextWorkspace, undoAction);
      } else {
        void persistWorkspace(nextWorkspace, { notice, undoAction });
      }
    },
    [config, workspace, activeProfile, lang, persistConfig, persistWorkspace, flashNotice],
  );

  // Global keyboard shortcuts: Escape, Ctrl+K (Saturnus Quick), Ctrl+Z/Y (Undo/Redo), Ring Shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showSearchModal) {
          event.preventDefault();
          setShowSearchModal(false);
          setSearchInitialQuery("");
        } else if (showOverlayModal) {
          if (config.activation.cancelOnEscape) {
            event.preventDefault();
            setShowOverlayModal(false);
            setOverlayModalFeedback(null);
          }
        } else if (showOnboarding) {
          event.preventDefault();
          setShowOnboarding(false);
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchInitialQuery("");
        setShowSearchModal((prev) => !prev);
        return;
      }

      const target = event.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isEditingField) return;

      if (activeSection === "ring" && (event.ctrlKey || event.metaKey) && !event.altKey) {
        if (event.key.toLowerCase() === "z" && !event.shiftKey) {
          event.preventDefault();
          handleUndo();
          return;
        }
        if (
          event.key.toLowerCase() === "y" ||
          (event.key.toLowerCase() === "z" && event.shiftKey)
        ) {
          event.preventDefault();
          handleRedo();
          return;
        }
      }

      const keyboardEnabled =
        config.activation.method === "keyboard" || config.activation.method === "both";
      if (!keyboardEnabled || workspace.suspended) return;

      const isRecordingShortcut = Boolean(
        document.querySelector('.shortcut-box[data-recording="true"]'),
      );
      if (isRecordingShortcut) return;

      if (matchesKeyboardShortcutEvent(event, config.activation.globalShortcut)) {
        event.preventDefault();
        setOverlayModalFeedback(null);
        setOpenToken((n) => n + 1);
        setShowOverlayModal((prev) => !prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showSearchModal,
    showOverlayModal,
    showOnboarding,
    activeSection,
    workspace.suspended,
    config.activation.cancelOnEscape,
    config.activation.method,
    config.activation.globalShortcut,
    handleUndo,
    handleRedo,
  ]);

  // Listen to native config updates, Saturnus Quick triggers, and active-app auto-profile events
  useEffect(() => {
    return subscribeNativeOverlayEvents({
      onOpened: () => undefined,
      onAppearance: () => undefined,
      onCursorMove: () => undefined,
      onHoldReleased: () => undefined,
      onConfigUpdated: (updated) => {
        setConfig(updated);
      },
      onOpenSearch: () => {
        setSearchInitialQuery("");
        setShowSearchModal(true);
      },
      onActiveAppChanged: (processName) => {
        if (!workspace.autoSwitchProfiles) return;
        const lower = processName.toLowerCase();
        const match = workspace.profiles.find((p) =>
          p.executables.some((proc) => proc.toLowerCase() === lower),
        );
        if (match && match.id !== workspace.activeProfileId) {
          handleSelectProfile(match.id);
        }
      },
    });
  }, [
    workspace.autoSwitchProfiles,
    workspace.profiles,
    workspace.activeProfileId,
    handleSelectProfile,
  ]);

  const assistantOverlaySlots = useMemo<RingActionConfig[]>(
    () =>
      CONTEXTUAL_ASSISTANT_SLOTS.map((slot) => ({
        id: slot.id,
        label: slot.label,
        hint: slot.description.slice(0, 26),
        type: "keyboard-shortcut",
        icon: slot.id === "library" ? "bookmark" : "bolt",
        target: "Ctrl+Alt+P",
        parameters: "",
        restoreFocus: true,
        requireConfirmation: false,
        enabled: true,
      })),
    [],
  );

  // V5.0 Section 08: Contextual page header actions per primary area (never show "Testar anel" outside Meus anéis)
  const contextualHeaderActions = useMemo(() => {
    switch (activeSection) {
      case "ring":
        return (
          <>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => navigateTo("settings", "controls")}
            >
              {tx(lang, "+ Novo perfil", "+ New profile")}
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => {
                setOverlayMode("main");
                setOverlayModalFeedback(null);
                setOpenToken((n) => n + 1);
                setShowOverlayModal(true);
              }}
            >
              {tx(lang, "Testar anel", "Test ring")}
            </button>
          </>
        );
      case "library":
        return (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              setLibraryInitialTab("actions");
              setLibraryCreateSignal((n) => n + 1);
            }}
          >
            {tx(lang, "Criar ação", "Create action")}
          </button>
        );
      case "automations":
        return (
          <>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setAutomationCreateSignal((n) => n + 1)}
            >
              {tx(lang, "+ Nova automação", "+ New automation")}
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => setAutomationSimulateSignal((n) => n + 1)}
            >
              {tx(lang, "Simular", "Simulate")}
            </button>
          </>
        );
      case "assistant":
        return (
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setAssistantNewPromptSignal((n) => n + 1)}
          >
            {tx(lang, "Novo prompt", "New prompt")}
          </button>
        );
      case "settings":
        return (
          <input
            id="settings-workspace-app-field-1"
            type="search"
            className="input"
            style={{ width: 220, padding: "6px 10px", fontSize: 13 }}
            aria-label={tx(lang, "Pesquisar configurações", "Search settings")}
            placeholder={tx(lang, "Pesquisar configurações...", "Search settings...")}
            value={settingsSearchQuery}
            onChange={(e) => setSettingsSearchQuery(e.target.value)}
          />
        );
    }
  }, [activeSection, lang, libraryInitialTab, navigateTo, settingsSearchQuery]);

  return (
    <LanguageProvider language={lang}>
      <div
        data-theme={effectiveTheme}
        data-reduced-motion={String(config.appearance.reducedMotion)}
      >
        <SettingsShell
          activeSection={activeSection}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            if (sec !== "settings") setSettingsSearchQuery("");
          }}
          language={lang}
          developerLanguage={developerLanguage}
          sidebarCollapsed={workspace.sidebarCollapsed}
          onToggleSidebar={() =>
            handleUpdateWorkspace({
              ...workspace,
              sidebarCollapsed: !workspace.sidebarCollapsed,
            })
          }
          suspended={workspace.suspended}
          privateMode={workspace.privacy.privateMode}
          onTogglePrivateMode={handleTogglePrivateMode}
          capabilities={capabilities}
          saveNotice={saveNotice}
          saveNoticeAction={saveNoticeAction}
          onOpenSearch={() => {
            setSearchInitialQuery("");
            setShowSearchModal(true);
          }}
          onOpenOnboarding={() => setShowOnboarding(true)}
          headerActions={contextualHeaderActions}
        >
          <Suspense fallback={<PanelFallback language={lang} />}>
            {activeSection === "ring" && (
              <RingEditor
                config={config}
                profiles={workspace.profiles}
                activeProfileId={workspace.activeProfileId}
                gestures={workspace.gestures}
                onSelectProfile={handleSelectProfile}
                onManageProfiles={() => navigateTo("settings", "controls")}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onUpdateConfig={handleUpdateConfig}
                onOpenOverlayTest={() => {
                  setOverlayMode("main");
                  setOverlayModalFeedback(null);
                  setOpenToken((n) => n + 1);
                  setShowOverlayModal(true);
                }}
              />
            )}

            {activeSection === "library" && (
              <LibraryPanel
                config={config}
                profiles={workspace.profiles}
                activeProfileId={workspace.activeProfileId}
                favoriteTargets={workspace.favoriteActionTargets}
                recentTargets={workspace.recentActionTargets}
                customActions={workspace.customLibraryActions}
                ringSnapshots={workspace.ringSnapshots}
                initialTab={libraryInitialTab}
                activeTab={libraryInitialTab}
                onTabChange={setLibraryInitialTab}
                createCustomSignal={libraryCreateSignal}
                onCreateSignalConsumed={() => setLibraryCreateSignal(0)}
                onSelectProfile={handleSelectProfile}
                onToggleFavorite={(target) => {
                  const exists = workspace.favoriteActionTargets.includes(target);
                  handleUpdateWorkspace(
                    {
                      ...workspace,
                      favoriteActionTargets: exists
                        ? workspace.favoriteActionTargets.filter((t) => t !== target)
                        : [target, ...workspace.favoriteActionTargets],
                    },
                    exists
                      ? tx(lang, "Removido dos favoritos.", "Removed from favorites.")
                      : tx(lang, "Adicionado aos favoritos.", "Added to favorites."),
                  );
                }}
                onAssignToSlot={(slotIndex, nextSlot, targetId) => {
                  const previousConfig = config;
                  const nextSlots = [...config.slots];
                  nextSlots[slotIndex] = nextSlot;
                  const nextConfig = { ...config, slots: nextSlots };
                  setUndoStack((prev) => [...prev.slice(-19), previousConfig]);
                  setRedoStack([]);
                  const baseWs = latestWorkspaceRef.current;
                  const updatedWs: OrbitWorkspaceState = {
                    ...baseWs,
                    recentActionTargets: [
                      targetId,
                      ...baseWs.recentActionTargets.filter((t) => t !== targetId),
                    ].slice(0, 12),
                  };
                  persistConfig(nextConfig, undefined, updatedWs);
                  flashNotice(
                    tx(
                      lang,
                      `"${nextSlot.label}" adicionada à posição ${slotIndex + 1}.`,
                      `"${nextSlot.label}" assigned to slot ${slotIndex + 1}.`,
                    ),
                    {
                      label: tx(lang, "Desfazer", "Undo"),
                      onClick: () => {
                        persistConfig(
                          previousConfig,
                          tx(lang, "Atribuição desfeita.", "Assignment undone."),
                        );
                      },
                    },
                  );
                }}
                onSaveCustomAction={handleSaveCustomAction}
                onDeleteCustomAction={handleDeleteCustomAction}
                onApplyRecipe={handleApplyRecipe}
                onSaveSnapshot={handleSaveSnapshot}
                onRestoreSnapshot={handleRestoreSnapshot}
                onDeleteSnapshot={handleDeleteSnapshot}
                canUndoRecipe={recipeUndoSnapshot !== null}
                onUndoRecipe={handleUndoRecipe}
                canUndoRing={undoStack.length > 0}
                onUndoRing={handleUndo}
              />
            )}

            {activeSection === "automations" && (
              <AutomationsPanel
                workspace={workspace}
                capabilities={capabilities}
                createFlowSignal={automationCreateSignal}
                simulateSignal={automationSimulateSignal}
                onUpdateWorkspace={handleUpdateWorkspace}
              />
            )}

            {activeSection === "assistant" && (
              <AssistantPanel
                workspace={workspace}
                activeProfileName={activeProfile?.name ?? "Geral"}
                initialTemplateId={assistantTemplateId}
                newPromptSignal={assistantNewPromptSignal}
                onUpdateWorkspace={handleUpdateWorkspace}
                onNavigateAutomations={() => setActiveSection("automations")}
                onOpenIntegrationsSettings={() => navigateTo("settings", "integrations")}
              />
            )}

            {activeSection === "settings" && (
              <SettingsHubPanel
                config={config}
                workspace={workspace}
                capabilities={capabilities}
                initialSubArea={settingsSubArea}
                searchQuery={settingsSearchQuery}
                developerLanguage={developerLanguage}
                onDeveloperLanguageChange={setDeveloperLanguage}
                onUpdateConfig={handleUpdateConfig}
                onUpdateWorkspace={handleUpdateWorkspace}
                onSelectProfile={(id) => {
                  handleSelectProfile(id);
                  setActiveSection("ring");
                }}
                onImportBackup={handleImportBackup}
                onResetAllData={() => void handleResetDefaults()}
                onOpenOnboarding={() => setShowOnboarding(true)}
              />
            )}
          </Suspense>
        </SettingsShell>

        {/* Saturnus Quick Floating Command Palette (Ctrl+K or type-to-search while radial is open) */}
        {showSearchModal && (
          <Suspense fallback={null}>
            <OrbitSearchModal
              open={showSearchModal}
              initialQuery={searchInitialQuery}
              config={config}
              profiles={workspace.profiles}
              automations={workspace.automations}
              workspaces={workspace.workspaces}
              customActions={workspace.customLibraryActions}
              ringSnapshots={workspace.ringSnapshots}
              activeTheme={workspace.appearanceExtras.extendedTheme}
              privateMode={workspace.privacy.privateMode}
              onClose={() => {
                setShowSearchModal(false);
                setSearchInitialQuery("");
              }}
              onNavigateSection={(sec, sub) => navigateTo(sec, sub)}
              onSelectProfile={handleSelectProfile}
              onRestoreSnapshot={handleRestoreSnapshot}
              onTogglePrivateMode={handleTogglePrivateMode}
              onSelectTheme={(nextTheme) => {
                const resolved = resolveEffectiveTheme(nextTheme);
                const labelMap: Record<ExtendedTheme, [string, string]> = {
                  lunar: ["Lunar", "Lunar"],
                  alchemy: ["Alchemy", "Alchemy"],
                  light: ["Claro", "Light"],
                  system: ["Sistema", "System"],
                  "high-contrast": ["Alto contraste", "High contrast"],
                };
                const [ptName, enName] = labelMap[nextTheme];
                const nativeTheme = resolved === "alchemy" ? "alchemy" : "lunar";
                handleUpdateConfig({
                  ...config,
                  appearance: {
                    ...config.appearance,
                    theme: nativeTheme,
                  },
                });
                handleUpdateWorkspace(
                  {
                    ...workspace,
                    appearanceExtras: {
                      ...workspace.appearanceExtras,
                      extendedTheme: nextTheme,
                    },
                  },
                  tx(
                    lang,
                    `Tema alterado para ${ptName}.`,
                    `Theme switched to ${enName}.`,
                  ),
                );
              }}
              onAssignActionToFreeSlot={(slotIdx, nextSlot) => {
                const nextSlots = [...config.slots];
                nextSlots[slotIdx] = nextSlot;
                handleUpdateConfig(
                  { ...config, slots: nextSlots },
                  tx(
                    lang,
                    `"${nextSlot.label}" adicionada à posição ${slotIdx + 1}.`,
                    `"${nextSlot.label}" assigned to slot ${slotIdx + 1}.`,
                  ),
                );
              }}
              onExecuteSimulatedAction={(label, target) => {
                flashNotice(
                  tx(
                    lang,
                    `Simulação Saturnus Quick · ${label} (${target}).`,
                    `Saturnus Quick simulation · ${label} (${target}).`,
                  ),
                );
              }}
              onOpenPromptTemplate={(tplId) => {
                setAssistantTemplateId(tplId);
              }}
            />
          </Suspense>
        )}

        {/* Compact Solid Matte Radial Overlay Test Modal */}
        {showOverlayModal && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget && config.activation.cancelOnOutsideClick) {
                setShowOverlayModal(false);
                setOverlayModalFeedback(null);
              }
            }}
          >
            <div
              className="modal-card modal-card--overlay-test"
              role="dialog"
              aria-modal="true"
              aria-labelledby="overlay-test-title"
            >
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <h2 className="panel-title" id="overlay-test-title">
                  {tx(
                    lang,
                    `Menu radial compacto (${workspace.appearanceExtras.ringSizePx} px)`,
                    `Compact radial menu (${workspace.appearanceExtras.ringSizePx} px)`,
                  )}
                </h2>
                <div
                  className="segmented"
                  role="group"
                  aria-label={tx(lang, "Alternar anel de teste", "Switch test ring")}
                >
                  <button
                    type="button"
                    className="segmented-btn"
                    aria-pressed={overlayMode === "main"}
                    onClick={() => {
                      setOverlayMode("main");
                      setOverlayModalFeedback(null);
                    }}
                  >
                    {tx(lang, `Anel principal (${config.slotCount})`, `Main ring (${config.slotCount})`)}
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    aria-pressed={overlayMode === "assistant"}
                    onClick={() => {
                      setOverlayMode("assistant");
                      setOverlayModalFeedback(null);
                    }}
                  >
                    {tx(lang, "Assistente contextual (8)", "Contextual assistant (8)")}
                  </button>
                  <button
                    type="button"
                    className="segmented-btn"
                    aria-pressed={overlayMode === "dial"}
                    onClick={() => {
                      setOverlayMode("dial");
                      setOverlayModalFeedback(null);
                    }}
                  >
                    {tx(lang, "Saturnus Ring", "Saturnus Ring")}
                  </button>
                </div>
                <p className="panel-desc">
                  {overlayMode === "dial"
                    ? tx(
                        lang,
                        "Role a roda do mouse sobre o mostrador, use as setas ou os botões − / + para ajustar. Clique no centro para silenciar.",
                        "Scroll over the dial, use arrow keys, or click − / + to adjust. Click the center to mute.",
                      )
                    : tx(
                        lang,
                        `Use setas, teclas 1–${overlayMode === "main" ? config.slotCount : 8} ou digite uma letra para abrir o Saturnus Quick. Clique no centro seguro (Saturno) ou Esc para cancelar.${workspace.accessibility.dwellActivation ? ` Permanência ativa (${workspace.accessibility.dwellDelayMs} ms).` : ""}`,
                        `Use arrows, keys 1–${overlayMode === "main" ? config.slotCount : 8}, or type a letter to open Saturnus Quick. Click the Saturn safe center or Esc to cancel.${workspace.accessibility.dwellActivation ? ` Dwell active (${workspace.accessibility.dwellDelayMs} ms).` : ""}`,
                      )}
                </p>
              </div>

              {overlayMode === "dial" ? (
                <Suspense fallback={<PanelFallback language={lang} />}>
                  <OrbitDialOverlaySimulator
                    dialConfig={workspace.dial}
                    onModeChange={(nextMode) =>
                      handleUpdateWorkspace({
                        ...workspace,
                        dial: { ...workspace.dial, activeMode: nextMode },
                      })
                    }
                    onFeedback={(msg) => setOverlayModalFeedback(msg)}
                  />
                </Suspense>
              ) : (
                <RadialMenu
                  variant="overlay"
                  silent={config.appearance.silent}
                  theme={config.appearance.theme}
                  showLabels={config.appearance.showLabels}
                  opacity={config.appearance.opacity}
                  reducedMotion={config.appearance.reducedMotion}
                  dwellActivation={workspace.accessibility.dwellActivation}
                  dwellDelayMs={workspace.accessibility.dwellDelayMs}
                  openToken={openToken}
                  slots={overlayMode === "main" ? config.slots : assistantOverlaySlots}
                  slotCount={overlayMode === "main" ? config.slotCount : 8}
                  learningHint={
                    workspace.accessibility.learningHintsEnabled
                      ? tx(
                          lang,
                          `Dica · 1–${overlayMode === "main" ? config.slotCount : 8} executa · letra abre Saturnus Quick · Esc cancela`,
                          `Tip · 1–${overlayMode === "main" ? config.slotCount : 8} runs · letter opens Saturnus Quick · Esc cancels`,
                        )
                      : null
                  }
                  onQuickSearchType={(char) => {
                    setShowOverlayModal(false);
                    setSearchInitialQuery(char);
                    setShowSearchModal(true);
                  }}
                  onExecute={(id, slot) => {
                    setOverlayModalFeedback(
                      overlayMode === "main"
                        ? tx(
                            lang,
                            `Simulação · ${slot?.label ?? id}. Nenhum comando real do Windows foi disparado.`,
                            `Simulation · ${slot?.label ?? id}. No real Windows command was executed.`,
                          )
                        : tx(
                            lang,
                            `Assistente contextual · ${slot?.label ?? id} selecionado. Abra o Assistente para editar o prompt.`,
                            `Contextual assistant · ${slot?.label ?? id} selected. Open Assistant to edit the prompt.`,
                          ),
                    );
                  }}
                  onEditAction={() => {
                    setShowOverlayModal(false);
                    setActiveSection("ring");
                  }}
                  onCancel={() => {
                    if (config.activation.cancelOnSafeCenter) {
                      setOverlayModalFeedback(
                        tx(lang, "Cancelado pelo centro seguro.", "Cancelled via safe center."),
                      );
                    } else {
                      setOverlayModalFeedback(
                        tx(
                          lang,
                          "Cancelamento pelo centro seguro está desativado nas opções de Controles.",
                          "Cancel on safe center is disabled in Controls settings.",
                        ),
                      );
                    }
                  }}
                />
              )}

              {overlayModalFeedback && (
                <div
                  className="notice notice--success surface-enter"
                  role="status"
                  aria-live="polite"
                  style={{ width: "100%", textAlign: "left" }}
                >
                  <span className="notice-title">
                    {tx(lang, "Retorno do teste", "Test feedback")}
                  </span>
                  <span>{overlayModalFeedback}</span>
                </div>
              )}

              <div className="modal-footer" style={{ width: "100%" }}>
                <span className="field-hint">
                  {capabilities.runtime === "tauri"
                    ? tx(lang, "Host Tauri v2 conectado.", "Tauri v2 native host connected.")
                    : tx(
                        lang,
                        "Simulação segura no navegador — nenhuma ação do Windows é executada.",
                        "Safe browser simulation — no real Windows actions are executed.",
                      )}
                </span>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    setShowOverlayModal(false);
                    setOverlayModalFeedback(null);
                  }}
                >
                  {tx(lang, "Fechar teste", "Close test")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4-Step 60s Onboarding Flow */}
        {showOnboarding && (
          <Suspense fallback={null}>
            <OnboardingFlow
              config={config}
              activeProfileId={workspace.activeProfileId}
              onSelectInitialProfile={handleSelectProfile}
              onSelectActivationMethod={(method) =>
                handleUpdateConfig({
                  ...config,
                  activation: { ...config.activation, method },
                })
              }
              onNavigateSection={(section) => navigateTo(section)}
              onClose={(completed) => {
                setShowOnboarding(false);
                if (completed) {
                  handleUpdateConfig(
                    {
                      ...config,
                      preferences: {
                        ...config.preferences,
                        onboardingCompleted: true,
                        showOnboardingOnFirstRun: false,
                      },
                    },
                    tx(lang, "Guia inicial concluído.", "Getting started guide completed."),
                  );
                }
              }}
            />
          </Suspense>
        )}
      </div>
    </LanguageProvider>
  );
}
