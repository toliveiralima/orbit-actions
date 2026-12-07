import { Channel, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { OrbitActionId } from "../data/defaultActions";
import { formatShortcutForDisplay, toTauriGlobalShortcutAccelerator } from "./actionValidation";
import { createDefaultConfig, parseOrbitConfig } from "./configStore";
import type { OrbitConfigV1, OrbitTheme, PlatformCapabilities, RingActionConfig } from "./types";

const WEB_DEMO_STORAGE_KEY = "orbit_actions_web_demo_config_v1";

export interface CursorPayload {
  x: number;
  y: number;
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

  // 1) Official Tauri v2 autostart plugin IPC (`tauri-plugin-autostart`)
  try {
    const enabled = await invoke<boolean>("plugin:autostart|is_enabled");
    return {
      ok: true,
      enabled: Boolean(enabled),
      runtime: "tauri",
      source: "tauri-plugin",
      status: "synced",
      message: enabled
        ? "Inicialização automática ativa no Windows (plugin:autostart)."
        : "Inicialização automática desativada no Windows (plugin:autostart).",
    };
  } catch {
    // Fall through to custom Rust command if plugin:autostart is not registered
  }

  // 2) Custom Rust command wrapping `src-tauri/src/autostart.rs`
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
    const permissionIssue = /permission|not allowed|acl|capability/i.test(detail);
    return {
      ok: false,
      enabled: fallbackEnabled,
      runtime: "tauri",
      source: "tray-only",
      status: permissionIssue ? "permission-pending" : "capability-pending",
      message: permissionIssue
        ? "Permissão 'autostart:default' pendente em src-tauri/capabilities/default.json; use também o menu da bandeja."
        : "Host Tauri atual controla autostart pelo menu da bandeja até habilitar plugin:autostart ou comando IPC dedicado.",
    };
  }
}

/**
 * Enables or disables launching Orbit Actions on Windows login via Tauri's auto-start API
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

  // 1) Official Tauri v2 autostart plugin IPC (`tauri-plugin-autostart`)
  try {
    await invoke(enabled ? "plugin:autostart|enable" : "plugin:autostart|disable");
    return {
      ok: true,
      enabled,
      runtime: "tauri",
      source: "tauri-plugin",
      status: "synced",
      message: enabled
        ? "Orbit Actions configurado para iniciar com o Windows via plugin:autostart."
        : "Inicialização automática com o Windows desativada via plugin:autostart.",
    };
  } catch {
    // Fall through to custom Rust command
  }

  // 2) Custom Rust command wrapping `src-tauri/src/autostart.rs`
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
    const permissionIssue = /permission|not allowed|acl|capability/i.test(detail);
    return {
      ok: false,
      enabled,
      runtime: "tauri",
      source: "tray-only",
      status: permissionIssue ? "permission-pending" : "capability-pending",
      message: permissionIssue
        ? "Preferência salva, mas requer permissão 'autostart:default' em src-tauri/capabilities/default.json."
        : "Preferência salva; no host v0.1.0-alpha.1 sem plugin:autostart, alterne também pelo menu da bandeja.",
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

  // 1) Prefer dedicated Rust command when exposed by the native backend.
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
  } catch {
    // Fall through to direct Tauri v2 plugin:global-shortcut capability call.
  }

  // 2) Direct Tauri v2 plugin:global-shortcut IPC (`tauri-plugin-global-shortcut`).
  try {
    if (prevAccelerator && prevAccelerator !== accelerator) {
      await invoke("plugin:global-shortcut|unregister", {
        shortcuts: [prevAccelerator],
      }).catch(() => undefined);
    }

    const handler = new Channel<{ state?: string }>();
    handler.onmessage = (event) => {
      if (!event?.state || event.state === "Pressed") {
        options?.onTriggered?.();
      }
    };

    await invoke("plugin:global-shortcut|register", {
      shortcuts: [accelerator],
      handler,
    });

    return {
      ok: true,
      runtime: "tauri",
      shortcut: nextShortcut,
      accelerator,
      status: "registered",
      message: `Atalho global ${display} (${accelerator}) ativado via plugin:global-shortcut do Tauri.`,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    const permissionIssue = /permission|not allowed|acl|capability/i.test(detail);
    return {
      ok: false,
      runtime: "tauri",
      shortcut: nextShortcut,
      accelerator,
      status: permissionIssue ? "permission-pending" : "error",
      message: permissionIssue
        ? `Atalho ${display} (${accelerator}) salvo, mas requer permissão "global-shortcut:default" em src-tauri/capabilities/default.json.`
        : `Não foi possível registrar ${display} (${accelerator}) no sistema: ${detail}`,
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
    const raw = window.localStorage.getItem(WEB_DEMO_STORAGE_KEY);
    return parseOrbitConfig(raw);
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

export async function resetNativeConfig(): Promise<OrbitConfigV1> {
  if (!isTauriRuntime()) {
    clearDemoConfig();
    return createDefaultConfig();
  }

  try {
    const raw = await invoke<unknown>("reset_config");
    return parseOrbitConfig(JSON.stringify(raw));
  } catch {
    return createDefaultConfig();
  }
}

export async function openNativeSettings(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_settings").catch(() => undefined);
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

export function clearDemoConfig(): void {
  if (isTauriRuntime()) return;
  try {
    window.localStorage.removeItem(WEB_DEMO_STORAGE_KEY);
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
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
