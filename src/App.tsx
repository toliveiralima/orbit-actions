import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AboutPanel } from "./components/AboutPanel";
import { ActivationPanel } from "./components/ActivationPanel";
import { DeveloperPanel } from "./components/DeveloperPanel";
import { OnboardingFlow } from "./components/OnboardingFlow";
import { PreferencesPanel } from "./components/PreferencesPanel";
import { RadialMenu, type ReleaseEvent } from "./components/RadialMenu";
import { RingEditor } from "./components/RingEditor";
import { SettingsShell } from "./components/SettingsShell";
import { matchesKeyboardShortcutEvent } from "./core/actionValidation";
import { createDefaultConfig } from "./core/configStore";
import {
  clearDemoConfig,
  dispatchOrbitAction,
  getPlatformCapabilities,
  hideNativeOverlay,
  isTauriRuntime,
  loadInitialConfig,
  loadNativeConfig,
  openNativeSettings,
  persistDemoConfig,
  resetNativeConfig,
  saveNativeConfig,
  subscribeNativeOverlayEvents,
  type CursorPayload,
} from "./core/platformAdapter";
import type {
  DeveloperLanguage,
  OrbitConfigV1,
  RingActionConfig,
  SettingsSection,
} from "./core/types";
import type { OrbitActionId } from "./data/defaultActions";

function resolveInitialWindowMode(): "overlay" | "settings" {
  if (typeof window === "undefined") return "settings";
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get("view");
  const hash = window.location.hash.toLowerCase();

  if (viewParam === "radial" || hash === "#radial") {
    return "overlay";
  }
  if (viewParam === "settings" || hash === "#settings") {
    return "settings";
  }

  // Native Tauri opens the transparent 420x420 radial window by default;
  // browser preview opens the full desktop Settings UI.
  return isTauriRuntime() ? "overlay" : "settings";
}

function shouldOpenOnboardingFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") return false;
  return params.get("onboarding") === "1";
}

function isAutostartUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("autostart") === "1";
}

export function App() {
  const windowMode = useMemo(() => resolveInitialWindowMode(), []);
  const capabilities = useMemo(() => getPlatformCapabilities(), []);

  const [config, setConfig] = useState<OrbitConfigV1>(() => loadInitialConfig());
  const [activeSection, setActiveSection] = useState<SettingsSection>("ring");
  const [developerLanguage, setDeveloperLanguage] = useState<DeveloperLanguage>("pt-BR");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [showOverlayModal, setShowOverlayModal] = useState(false);
  const [overlayModalFeedback, setOverlayModalFeedback] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() =>
    windowMode === "settings" ? shouldOpenOnboardingFromUrl() : false,
  );

  // Native overlay runtime state
  const [openToken, setOpenToken] = useState(0);
  const [pointerPos, setPointerPos] = useState<CursorPayload | null>(null);
  const [releaseEvent, setReleaseEvent] = useState<ReleaseEvent | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const revision = useRef(0);
  const writes = useRef(Promise.resolve());
  const saveTimerRef = useRef<number | null>(null);

  // Sync window mode, theme, and reduced-motion attributes on document root
  useEffect(() => {
    document.body.dataset.windowMode = windowMode;
    document.documentElement.dataset.theme = config.appearance.theme;
    document.documentElement.dataset.reducedMotion = String(config.appearance.reducedMotion);
  }, [windowMode, config.appearance.theme, config.appearance.reducedMotion]);

  // Hydrate persisted configuration from native Rust backend when running inside Tauri
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    void loadNativeConfig().then((loaded) => {
      if (!active) return;
      setConfig(loaded);
      if (
        windowMode === "settings" &&
        !isAutostartUrl() &&
        loaded.preferences.showOnboardingOnFirstRun &&
        !loaded.preferences.onboardingCompleted
      ) {
        setShowOnboarding(true);
      }
    });
    return () => {
      active = false;
    };
  }, [windowMode]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const flashNotice = useCallback((text?: string) => {
    if (!text) return;
    setSaveNotice(text);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setSaveNotice(null);
    }, 3200);
  }, []);

  const handleUpdateConfig = useCallback(
    (next: OrbitConfigV1, notice?: string) => {
      setConfig(next);
      const version = ++revision.current;
      setSaveNotice(null);
      const report = (ok: boolean) => {
        if (version !== revision.current) return;
        if (ok) flashNotice(notice);
        else {
          if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
          setSaveNotice("Falha ao salvar. Revise os campos e tente editar novamente.");
        }
      };
      if (isTauriRuntime()) {
        if (saveTimerRef.current !== null) {
          window.clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = window.setTimeout(() => {
          saveTimerRef.current = null;
          writes.current = writes.current.then(async () => {
            if (version === revision.current) report(await saveNativeConfig(next));
          });
        }, 120);
      } else {
        report(persistDemoConfig(next));
      }
    },
    [flashNotice],
  );

  const handleResetDefaults = useCallback(async () => {
    ++revision.current;
    if (isTauriRuntime()) {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await writes.current;
      const fresh = await resetNativeConfig();
      setConfig(fresh);
      flashNotice("Configurações restauradas para os padrões.");
      return;
    }

    clearDemoConfig();
    const fresh = createDefaultConfig();
    setConfig(fresh);
    flashNotice("Dados demonstrativos limpos e padrões restaurados.");
  }, [flashNotice]);

  // Native overlay Escape handling, modal Escape handling, & preview global shortcut trigger
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (windowMode === "overlay") {
          if (config.activation.cancelOnEscape) {
            event.preventDefault();
            void hideNativeOverlay();
          }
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

      if (windowMode !== "settings") return;
      const keyboardEnabled =
        config.activation.method === "keyboard" || config.activation.method === "both";
      if (!keyboardEnabled) return;

      const target = event.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isEditingField) return;

      const isRecordingShortcut = Boolean(document.querySelector('.shortcut-box[data-recording="true"]'));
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
    windowMode,
    showOverlayModal,
    showOnboarding,
    config.activation.cancelOnEscape,
    config.activation.method,
    config.activation.globalShortcut,
  ]);

  // Subscribe to Tauri v2 backend events when running natively
  useEffect(() => {
    let releaseSeq = 0;
    return subscribeNativeOverlayEvents({
      onOpened: () => {
        setPointerPos(null);
        setOpenToken((n) => n + 1);
      },
      onAppearance: (payload) => {
        setConfig((prev) => ({
          ...prev,
          appearance: {
            ...prev.appearance,
            theme: payload.theme,
            silent: payload.silent,
          },
        }));
      },
      onCursorMove: (payload) => {
        setPointerPos(payload);
      },
      onHoldReleased: (payload) => {
        releaseSeq += 1;
        setReleaseEvent({
          token: releaseSeq,
          x: payload.x,
          y: payload.y,
        });
      },
      onConfigUpdated: (updated) => {
        setConfig(updated);
      },
    });
  }, []);

  const handleOverlayExecute = useCallback(
    async (actionId: OrbitActionId, action?: RingActionConfig) => {
      const targetSlot: RingActionConfig = action ?? {
        id: actionId,
        nativeActionId: actionId,
        label: actionId,
        hint: "",
        type: "keyboard-shortcut",
        icon: actionId,
        target: actionId,
        parameters: "",
        restoreFocus: true,
        requireConfirmation: false,
        enabled: true,
      };
      const outcome = await dispatchOrbitAction(targetSlot);
      if (outcome.status === "unsupported") {
        return outcome.message;
      }
      return undefined;
    },
    [],
  );

  // Pure frameless transparent overlay mode (native Tauri "radial" window or ?view=radial)
  if (windowMode === "overlay") {
    return (
      <main
        data-theme={config.appearance.theme}
        data-reduced-motion={String(config.appearance.reducedMotion)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <RadialMenu
          variant="overlay"
          silent={config.appearance.silent}
          theme={config.appearance.theme}
          showLabels={config.appearance.showLabels}
          opacity={config.appearance.opacity}
          reducedMotion={config.appearance.reducedMotion}
          cancelOnOutsideRelease={config.activation.cancelOnOutsideClick}
          openToken={openToken}
          pointerPos={pointerPos}
          releaseEvent={releaseEvent}
          slots={config.slots}
          slotCount={config.slotCount}
          onExecute={handleOverlayExecute}
          onEditAction={() => void openNativeSettings()}
          onCancel={() => {
            if (config.activation.cancelOnSafeCenter) {
              void hideNativeOverlay();
            }
          }}
        />
      </main>
    );
  }

  return (
    <div
      data-theme={config.appearance.theme}
      data-reduced-motion={String(config.appearance.reducedMotion)}
    >
      <SettingsShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        developerLanguage={developerLanguage}
        capabilities={capabilities}
        saveNotice={saveNotice}
        onOpenOverlayTest={() => {
          setOverlayModalFeedback(null);
          setOpenToken((n) => n + 1);
          setShowOverlayModal(true);
        }}
        onOpenOnboarding={() => setShowOnboarding(true)}
      >
        {activeSection === "ring" && (
          <RingEditor
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onOpenOverlayTest={() => {
              setOverlayModalFeedback(null);
              setOpenToken((n) => n + 1);
              setShowOverlayModal(true);
            }}
          />
        )}

        {activeSection === "activation" && (
          <ActivationPanel
            config={config}
            capabilities={capabilities}
            onUpdateConfig={handleUpdateConfig}
            onOpenOverlayTest={() => {
              setOverlayModalFeedback(null);
              setOpenToken((n) => n + 1);
              setShowOverlayModal(true);
            }}
          />
        )}

        {activeSection === "preferences" && (
          <PreferencesPanel
            config={config}
            capabilities={capabilities}
            onUpdateConfig={handleUpdateConfig}
            onOpenOnboarding={() => setShowOnboarding(true)}
            onResetDemoData={() => void handleResetDefaults()}
          />
        )}

        {activeSection === "about" && <AboutPanel />}
        {activeSection === "developer" && (
          <DeveloperPanel
            language={developerLanguage}
            onLanguageChange={setDeveloperLanguage}
          />
        )}
      </SettingsShell>

      {/* Interactive Full-Size 380x380 Radial Overlay Test Modal */}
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
            <div>
              <h2 className="panel-title" id="overlay-test-title">
                Teste do menu radial (380 × 380 px)
              </h2>
              <p className="panel-desc">
                Simulação sem executar comandos. Use as setas ou teclas 1–{config.slotCount}. Clique no centro
                seguro ou pressione Esc para cancelar.
              </p>
            </div>

            <RadialMenu
              variant="overlay"
              silent={config.appearance.silent}
              theme={config.appearance.theme}
              showLabels={config.appearance.showLabels}
              opacity={config.appearance.opacity}
              reducedMotion={config.appearance.reducedMotion}
              openToken={openToken}
              slots={config.slots}
              slotCount={config.slotCount}
              onExecute={(id, slot) => {
                setOverlayModalFeedback("Simulação · " + (slot?.label ?? id) + ". Nenhum comando enviado.");
              }}
              onEditAction={() => {
                setShowOverlayModal(false);
                setActiveSection("ring");
              }}
              onCancel={() => {
                if (config.activation.cancelOnSafeCenter) {
                  setOverlayModalFeedback("Cancelado pelo centro seguro.");
                } else {
                  setOverlayModalFeedback(
                    "Cancelamento pelo centro seguro está desativado nas opções de Ativação.",
                  );
                }
              }}
            />

            {overlayModalFeedback && (
              <div
                className="notice notice--success"
                role="status"
                aria-live="polite"
                style={{ width: "100%", textAlign: "left" }}
              >
                <span className="notice-title">Retorno do teste</span>
                <span>{overlayModalFeedback}</span>
              </div>
            )}

            <div className="modal-footer" style={{ width: "100%" }}>
              <span className="field-hint">
                {capabilities.runtime === "tauri"
                  ? "Host Tauri conectado."
                  : "Simulação segura no navegador — nenhuma ação do Windows é executada."}
              </span>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setShowOverlayModal(false);
                  setOverlayModalFeedback(null);
                }}
              >
                Fechar teste
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional 4-Step Onboarding Flow */}
      {showOnboarding && (
        <OnboardingFlow
          config={config}
          onNavigateSection={(section) => setActiveSection(section)}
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
                "Guia inicial concluído.",
              );
            }
          }}
        />
      )}
    </div>
  );
}
