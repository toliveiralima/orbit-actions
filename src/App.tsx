import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrbitErrorBoundary } from "./components/OrbitErrorBoundary";
import { RadialMenu, type ReleaseEvent } from "./components/RadialMenu";
import { stepDialValue } from "./core/dialModes";
import { STORAGE_KEYS } from "./core/legacyMigration";
import {
  parseOverlayWorkspacePrefs,
  type OverlayWorkspacePrefs,
} from "./core/overlayPrefs";
import {
  dispatchOrbitAction,
  hideNativeOverlay,
  isTauriRuntime,
  loadInitialConfig,
  loadNativeConfig,
  loadNativeWorkspaceJson,
  openNativeSettings,
  subscribeNativeOverlayEvents,
  type CursorPayload,
} from "./core/platformAdapter";
import type { OrbitConfigV1, RingActionConfig } from "./core/types";
import type { OrbitActionId } from "./data/defaultActions";
import { LanguageProvider } from "./locales/LanguageContext";

function resolveOverlayPrefs(): OverlayWorkspacePrefs {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.workspaceCurrent);
      return parseOverlayWorkspacePrefs(raw);
    } catch {
      // Ignore storage errors in lightweight overlay bootstrap
    }
  }
  return parseOverlayWorkspacePrefs(null);
}

// Lazy-load the entire settings workspace so the always-resident radial overlay
// window (?view=radial) stays ultra-lean on modest hardware (Intel Celeron J4125).
const SettingsWorkspaceApp = lazy(() =>
  import("./components/SettingsWorkspaceApp").then((m) => ({
    default: m.SettingsWorkspaceApp,
  })),
);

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
  // Web preview opens the Settings control panel directly.
  return isTauriRuntime() ? "overlay" : "settings";
}

function RadialOverlayRuntime() {
  const [config, setConfig] = useState<OrbitConfigV1>(() => loadInitialConfig());
  const [openToken, setOpenToken] = useState(0);
  const [pointerPos, setPointerPos] = useState<CursorPayload | null>(null);
  const [releaseEvent, setReleaseEvent] = useState<ReleaseEvent | null>(null);
  const [dialValue, setDialValue] = useState<number | null>(null);
  const dialTimerRef = useRef<number | null>(null);
  const [overlayPrefs, setOverlayPrefs] = useState<OverlayWorkspacePrefs>(() =>
    resolveOverlayPrefs(),
  );

  useEffect(() => {
    document.body.dataset.windowMode = "overlay";
    document.documentElement.dataset.theme = config.appearance.theme;
    document.documentElement.dataset.reducedMotion = String(config.appearance.reducedMotion);
    document.documentElement.lang = overlayPrefs.language;
  }, [config.appearance.theme, config.appearance.reducedMotion, overlayPrefs.language]);

  useEffect(() => {
    setOverlayPrefs(resolveOverlayPrefs());
    if (!isTauriRuntime()) return;
    let active = true;
    void loadNativeWorkspaceJson().then((raw) => {
      if (active && raw) {
        setOverlayPrefs(parseOverlayWorkspacePrefs(raw));
      }
    });
    return () => {
      active = false;
    };
  }, [openToken]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    let active = true;
    void loadNativeConfig().then((loaded) => {
      if (active) setConfig(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && config.activation.cancelOnEscape) {
        event.preventDefault();
        void hideNativeOverlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [config.activation.cancelOnEscape]);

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
      onDialWheel: ({ delta }) => {
        setDialValue((prev) => stepDialValue(prev ?? 50, -delta, 5, 100));
        if (dialTimerRef.current !== null) {
          window.clearTimeout(dialTimerRef.current);
        }
        dialTimerRef.current = window.setTimeout(() => {
          setDialValue(null);
          dialTimerRef.current = null;
        }, 1200);
      },
    });
  }, []);

  useEffect(() => {
    return () => {
      if (dialTimerRef.current !== null) {
        window.clearTimeout(dialTimerRef.current);
      }
    };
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

  return (
    <LanguageProvider language={overlayPrefs.language}>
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
          dwellActivation={overlayPrefs.dwellActivation}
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
        {dialValue !== null && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: "fixed",
              left: "50%",
              bottom: 10,
              transform: "translateX(-50%)",
              padding: "4px 10px",
              borderRadius: 999,
              border: "1px solid var(--orbit-primary)",
              background: "var(--orbit-surface-elevated)",
              color: "var(--orbit-on-bg)",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              fontWeight: 600,
              pointerEvents: "none",
            }}
          >
            Saturnus Ring · {dialValue}%
          </div>
        )}
      </main>
    </LanguageProvider>
  );
}

export function App() {
  const windowMode = useMemo(() => resolveInitialWindowMode(), []);

  if (windowMode === "overlay") {
    return (
      <OrbitErrorBoundary mode="overlay" onRecover={() => void hideNativeOverlay()}>
        <RadialOverlayRuntime />
      </OrbitErrorBoundary>
    );
  }

  return (
    <OrbitErrorBoundary mode="settings">
      <Suspense
        fallback={
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--orbit-bg)",
              color: "var(--orbit-secondary)",
              fontFamily: "var(--font-ui)",
              fontSize: 13,
            }}
          >
            Saturnus Actio...
          </div>
        }
      >
        <SettingsWorkspaceApp />
      </Suspense>
    </OrbitErrorBoundary>
  );
}
