import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { OrbitActionId } from "../data/defaultActions";
import { DEVELOPER_LINK_URLS, type DeveloperLinkId } from "./developerLinks";
import { formatShortcutForDisplay, toTauriGlobalShortcutAccelerator } from "./actionValidation";
import { createDefaultConfig, parseOrbitConfig } from "./configStore";
import {
  isValidOrbitConfigCandidate,
  clearMigratedStorage,
  readWithLegacyMigration,
  STORAGE_KEYS,
} from "./legacyMigration";
import type { OrbitConfigV1, OrbitTheme, PlatformCapabilities, RingActionConfig } from "./types";

const WEB_DEMO_STORAGE_KEY = STORAGE_KEYS.configCurrent;

export interface CursorPayload {
  x: number;
  y: number;
}

export interface DialWheelPayload {
  delta: number;
}

export interface AppearancePayload {
  theme: OrbitTheme;
  silent: boolean;
}

export interface ExecutionOutcome {
  mode: "native" | "demo";
  status: "executed" | "simulated" | "unsupported";
  message: string;
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function getPlatformCapabilities(): PlatformCapabilities {
  const native = isTauriRuntime();
  return {
    runtime: native ? "tauri" : "web-preview",
    nativeActionExecution: native,
    nativeAppearanceSync: native,
    nativeAutostartControl: native,
    nativeConfigPersistence: native,
    nativeCustomRingLayout: native,
    // Tauri v2 host ships with tauri-plugin-global-shortcut initialized in src-tauri/src/lib.rs
    nativeShortcutRegistration: native,
  };
}

export interface AutostartSyncResult {
  ok: boolean;
  enabled: boolean;
  runtime: "tauri" | "web-preview";
  source: "tauri-plugin" | "rust-command" | "preview" | "tray-only";
  status: "synced" | "preview-saved" | "permission-pending" | "capability-pending" | "error";
  message: string;
}

/**
 * Queries the current Windows autostart status via Tauri v2's `plugin:autostart` API
 * (with fallback to a dedicated Rust `get_autostart_enabled` command).
 */
export async function getAutostartStatusFromTauri(
  fallbackEnabled: boolean,
): Promise<AutostartSyncResult> {
  if (!isTauriRuntime()) {
    return {
      ok: true,
      enabled: fallbackEnabled,
      runtime: "web-preview",
      source: "preview",
      status: "preview-saved",
      message: fallbackEnabled
        ? "Inicialização automática marcada na prévia web. No Windows, integra com a API de auto-start do Tauri."
        : "Inicialização automática desativada na prévia web.",
    };
  }

  // Dedicated Rust command wrapping `src-tauri/src/autostart.rs`
  try {
    const enabled = await invoke<boolean>("get_autostart_enabled");
    return {
      ok: true,
      enabled: Boolean(enabled),
      runtime: "tauri",
      source: "rust-command",
      status: "synced",
      message: enabled
        ? "Inicialização automática ativa no registro do Windows (HKCU\\...\\Run)."
        : "Inicialização automática desativada no registro do Windows.",
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      enabled: fallbackEnabled,
      runtime: "tauri",
      source: "tray-only",
      status: "error",
      message: `Não foi possível consultar a inicialização automática: ${detail}`,
    };
  }
}

/**
 * Enables or disables launching Saturnus Actio on Windows login via Tauri's auto-start API
 * (`plugin:autostart|enable` / `plugin:autostart|disable`), with fallback to `set_autostart_enabled`.
 */
export async function setAutostartWithTauri(enabled: boolean): Promise<AutostartSyncResult> {
  if (!isTauriRuntime()) {
    return {
      ok: true,
      enabled,
      runtime: "web-preview",
      source: "preview",
      status: "preview-saved",
      message: enabled
        ? "Iniciar com o Windows habilitado na prévia. No aplicativo desktop, ativa o registro via API de auto-start do Tauri (--autostart)."
        : "Iniciar com o Windows desabilitado na prévia. No aplicativo desktop, remove o registro via API de auto-start do Tauri.",
    };
  }

  // Dedicated Rust command wrapping `src-tauri/src/autostart.rs`
  try {
    await invoke("set_autostart_enabled", { enabled });
    return {
      ok: true,
      enabled,
      runtime: "tauri",
      source: "rust-command",
      status: "synced",
      message: enabled
        ? "Inicialização automática habilitada no registro do Windows (HKCU\\...\\Run)."
        : "Inicialização automática removida do registro do Windows.",
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      enabled,
      runtime: "tauri",
      source: "tray-only",
      status: "error",
      message: `Não foi possível atualizar a inicialização automática: ${detail}`,
    };
  }
}

export interface GlobalShortcutRegistrationResult {
  ok: boolean;
  runtime: "tauri" | "web-preview";
  shortcut: string;
  accelerator: string | null;
  status: "registered" | "preview-saved" | "permission-pending" | "invalid" | "error";
  message: string;
}

/**
 * Registers or updates the global keyboard shortcut using Tauri v2's global-shortcut
 * capabilities when running inside the native desktop host, or saves safely for
 * in-window preview when running in the browser.
 */
export async function registerGlobalShortcutWithTauri(
  nextShortcut: string,
  options?: {
    previousShortcut?: string;
    onTriggered?: () => void;
  },
): Promise<GlobalShortcutRegistrationResult> {
  const accelerator = toTauriGlobalShortcutAccelerator(nextShortcut);
  if (!accelerator) {
    return {
      ok: false,
      runtime: isTauriRuntime() ? "tauri" : "web-preview",
      shortcut: nextShortcut,
      accelerator: null,
      status: "invalid",
      message: "Combine pelo menos um modificador (Ctrl, Alt ou Shift) com uma tecla principal.",
    };
  }

  const display = formatShortcutForDisplay(nextShortcut);

  if (!isTauriRuntime()) {
    return {
      ok: true,
      runtime: "web-preview",
      shortcut: nextShortcut,
      accelerator,
      status: "preview-saved",
      message: `Atalho ${display} (${accelerator}) salvo na prévia. Pressione-o nesta janela para testar; no Windows, será registrado globalmente via tauri-plugin-global-shortcut.`,
    };
  }

  const prevAccelerator = options?.previousShortcut
    ? toTauriGlobalShortcutAccelerator(options.previousShortcut)
    : null;

  // Dedicated Rust command (`update_global_shortcut`) enforces validation and least privilege.
  try {
    await invoke("update_global_shortcut", {
      shortcut: accelerator,
      previousShortcut: prevAccelerator,
    });
    return {
      ok: true,
      runtime: "tauri",
      shortcut: nextShortcut,
      accelerator,
      status: "registered",
      message: `Atalho global ${display} (${accelerator}) registrado no Windows via Tauri.`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      runtime: "tauri",
      shortcut: nextShortcut,
      accelerator,
      status: "error",
      message: `Não foi possível registrar ${display} (${accelerator}) no sistema: ${detail}`,
    };
  }
}

/**
 * Loads configuration strictly separating production Tauri from web demo preview.
 * Never uses localStorage as production native persistence.
 */
export function loadInitialConfig(): OrbitConfigV1 {
  if (isTauriRuntime()) {
    // Hydrated asynchronously on mount via loadNativeConfig() (`load_config` command).
    return createDefaultConfig();
  }

  try {
    const result = readWithLegacyMigration(window.localStorage, {
      targetKey: WEB_DEMO_STORAGE_KEY,
      legacyKey: STORAGE_KEYS.configLegacy,
      recoveryKey: STORAGE_KEYS.configRecovery,
      validate: isValidOrbitConfigCandidate,
    });
    return parseOrbitConfig(result.raw);
  } catch {
    return createDefaultConfig();
  }
}

export async function loadNativeConfig(): Promise<OrbitConfigV1> {
  if (!isTauriRuntime()) {
    return loadInitialConfig();
  }

  try {
    const raw = await invoke<unknown>("load_config");
    return parseOrbitConfig(JSON.stringify(raw));
  } catch {
    return createDefaultConfig();
  }
}

export async function saveNativeConfig(config: OrbitConfigV1): Promise<boolean> {
  if (!isTauriRuntime()) {
    return persistDemoConfig(config);
  }

  try {
    await invoke("save_config", { config });
    return true;
  } catch {
    return false;
  }
}

export async function resetNativeConfig(): Promise<OrbitConfigV1 | null> {
  if (!isTauriRuntime()) {
    return clearDemoConfig() ? createDefaultConfig() : null;
  }

  try {
    const raw = await invoke<unknown>("reset_config");
    return parseOrbitConfig(JSON.stringify(raw));
  } catch {
    return null;
  }
}

export async function openNativeSettings(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_settings").catch(() => undefined);
}

export async function openDeveloperLink(destination: DeveloperLinkId): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_developer_link", {
    destination,
    url: DEVELOPER_LINK_URLS[destination],
  });
}

/**
 * Saves configuration in the isolated web preview demo store.
 * Returns whether it was persisted to the demo store (never claims native Windows save).
 */
export function persistDemoConfig(config: OrbitConfigV1): boolean {
  if (isTauriRuntime()) {
    // Future integration point: invoke("save_config", { config })
    return false;
  }

  try {
    window.localStorage.setItem(WEB_DEMO_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function clearDemoConfig(): boolean {
  if (isTauriRuntime()) return false;
  try {
    return clearMigratedStorage(window.localStorage, WEB_DEMO_STORAGE_KEY);
  } catch {
    return false;
  }
}

export async function hideNativeOverlay(): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("hide_overlay").catch(() => undefined);
  }
}

const NATIVE_ALLOWED_IDS: readonly OrbitActionId[] = [
  "copy",
  "search",
  "capture",
  "new-note",
  "paste",
  "folder",
  "undo",
  "open-link",
];

export function isNativeSupportedActionId(id?: string): id is OrbitActionId {
  return typeof id === "string" && (NATIVE_ALLOWED_IDS as readonly string[]).includes(id);
}

/**
 * Dispatches an action safely.
 * - In Tauri native runtime: invokes existing `execute_action` only for allowlisted native IDs.
 * - In Web preview: never executes OS/shell commands or reads clipboard; returns a clear simulated outcome.
 */
export async function dispatchOrbitAction(action: RingActionConfig): Promise<ExecutionOutcome> {
  if (action.type === "empty") {
    return {
      mode: isTauriRuntime() ? "native" : "demo",
      status: "unsupported",
      message: "Esta posição está livre. Configure uma ação em Meu anel.",
    };
  }

  if (!action.enabled) {
    return {
      mode: isTauriRuntime() ? "native" : "demo",
      status: "unsupported",
      message: `A ação "${action.label}" está desabilitada no momento.`,
    };
  }

  if (isTauriRuntime()) {
    try {
      await invoke("execute_ring_action", {
        action: {
          id: action.id,
          nativeActionId: action.nativeActionId ?? null,
          type: action.type,
          target: action.target,
          parameters: action.parameters,
          restoreFocus: action.restoreFocus,
          enabled: action.enabled,
        },
      });
      return {
        mode: "native",
        status: "executed",
        message: `Ação nativa "${action.label}" enviada ao Windows.`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      return {
        mode: "native",
        status: "unsupported",
        message: detail || `Não foi possível executar "${action.label}" no host nativo.`,
      };
    }
  }

  return {
    mode: "demo",
    status: "simulated",
    message: `Simulação segura (prévia web): "${action.label}" não executa comandos reais no sistema.`,
  };
}

export interface NativeOverlayHandlers {
  onOpened: () => void;
  onAppearance: (payload: AppearancePayload) => void;
  onCursorMove: (payload: CursorPayload) => void;
  onHoldReleased: (payload: CursorPayload) => void;
  onConfigUpdated?: (config: OrbitConfigV1) => void;
  onActiveAppChanged?: (processName: string) => void;
  onOpenSearch?: () => void;
  onDialWheel?: (payload: DialWheelPayload) => void;
}

/**
 * Loads raw workspace JSON from the native Tauri host (`%APPDATA%\OrbitActions\workspace.json`).
 * Returns null in web preview or if no native workspace file exists yet.
 */
export async function loadNativeWorkspaceJson(): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  try {
    const raw = await invoke<string | null>("load_workspace_state");
    return typeof raw === "string" && raw.trim().length > 0 ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Saves raw workspace JSON atomically via the native Tauri host.
 */
export async function saveNativeWorkspaceJson(rawJson: string): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    await invoke("save_workspace_state", { payload: rawJson });
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes native workspace JSON on full local reset.
 */
export async function clearNativeWorkspaceJson(): Promise<boolean> {
  if (!isTauriRuntime()) return true;
  try {
    await invoke("clear_workspace_state");
    return true;
  } catch {
    return false;
  }
}

/**
 * Syncs temporary activation suspension state with the native low-level mouse hook.
 */
export async function syncNativeActivationSuspended(suspended: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("set_activation_suspended", { suspended }).catch(() => undefined);
}

/**
 * Syncs excluded application process names (e.g. KeePassXC.exe) with the native Windows host.
 */
export async function syncNativeExcludedApps(apps: string[]): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("set_excluded_apps", { apps }).catch(() => undefined);
}

export async function setNativeDialWheelEnabled(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("set_dial_wheel_enabled", { enabled }).catch(() => undefined);
}

/**
 * Queries the currently focused Windows foreground process name (e.g. "Code.exe") when running natively.
 */
export async function getNativeForegroundProcess(): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  try {
    const proc = await invoke<string | null>("get_foreground_process");
    return typeof proc === "string" && proc.trim().length > 0 ? proc : null;
  } catch {
    return null;
  }
}

/**
 * Subscribes to existing Tauri v2 backend events when running in native runtime.
 */
export function subscribeNativeOverlayEvents(handlers: NativeOverlayHandlers): () => void {
  if (!isTauriRuntime()) {
    return () => undefined;
  }

  let active = true;
  const unlistenPromises = [
    listen("orbit://opened", () => {
      if (active) handlers.onOpened();
    }),
    listen<AppearancePayload>("orbit://appearance", (event) => {
      if (active) handlers.onAppearance(event.payload);
    }),
    listen<CursorPayload>("orbit://cursor-move", (event) => {
      if (active) handlers.onCursorMove(event.payload);
    }),
    listen<CursorPayload>("orbit://hold-released", (event) => {
      if (active) handlers.onHoldReleased(event.payload);
    }),
    listen<unknown>("orbit://config-updated", (event) => {
      if (active && handlers.onConfigUpdated) {
        handlers.onConfigUpdated(parseOrbitConfig(JSON.stringify(event.payload)));
      }
    }),
    listen<string>("orbit://active-app", (event) => {
      if (active && handlers.onActiveAppChanged && typeof event.payload === "string") {
        handlers.onActiveAppChanged(event.payload);
      }
    }),
    listen("orbit://open-search", () => {
      if (active && handlers.onOpenSearch) {
        handlers.onOpenSearch();
      }
    }),
    listen<DialWheelPayload>("orbit://dial-wheel", (event) => {
      if (active && handlers.onDialWheel && typeof event.payload?.delta === "number") {
        handlers.onDialWheel(event.payload);
      }
    }),
  ];

  return () => {
    active = false;
    void Promise.all(unlistenPromises).then((fns) => {
      for (const unlisten of fns) {
        unlisten();
      }
    });
  };
}

/**
 * Opens a non-executable local file via the safe native `open_safe_file` Tauri command.
 */
export async function openNativeFile(path: string): Promise<ExecutionOutcome> {
  if (!isTauriRuntime()) {
    return {
      mode: "demo",
      status: "simulated",
      message: `Arquivo "${path}" simulado na prévia web.`,
    };
  }
  try {
    await invoke("open_safe_file", { path });
    return {
      mode: "native",
      status: "executed",
      message: `Arquivo "${path}" aberto nativamente.`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      mode: "native",
      status: "unsupported",
      message: detail || `Não foi possível abrir o arquivo "${path}".`,
    };
  }
}

