# Architecture — Saturnus Actio

**Stage:** `v0.4.0` (Windows `x86_64`)

## Overview

**Saturnus Actio** *(formerly Orbit Actions; internal identifiers preserved for compatibility)* is a **Tauri v2** desktop application combining a **Rust** native host layer with a **React 19 + TypeScript** interface rendered inside Windows **WebView2**.

```text
User Input (Mouse Hold/Click / Global Shortcut / System Tray)
   │
   ▼
Rust Core (src-tauri/src/)
 ├── mouse_hold.rs   -> WH_MOUSE_LL hook (right-hold, middle-click, xbutton1/2, gated WM_MOUSEWHEEL for Saturnus Ring) + SendInput replay + active app lookup
 ├── positioning.rs  -> Cursor/monitor clamping & physical <-> logical DPI conversion
 ├── actions.rs      -> Foreground HWND capture/restore, SendInput chords, ShellExecuteW, safe command spawn, allowlisted developer links
 ├── config.rs       -> Atomic local JSON persistence (%APPDATA%\OrbitActions\config.json) + sanitization
 ├── autostart.rs    -> Single-instance CreateMutexW + HKCU\...\Run (--autostart)
 └── lib.rs          -> Radial & on-demand Settings windows, tray lifecycle, IPC commands (incl. set_dial_wheel_enabled, open_developer_link), event sync
   │
   ▼  (Tauri IPC & Events: orbit://opened, orbit://cursor-move, orbit://hold-released, orbit://dial-wheel, orbit://active-app, orbit://appearance, orbit://config-updated)
React UI (src/)
 ├── App.tsx         -> Window mode router (?view=radial vs ?view=settings), OrbitErrorBoundary, state hydration, Escape handling
 ├── core/           -> Pure geometry, action validation, shortcut conflicts, safeCalc, custom icon sanitization, configStore, platformAdapter, dialModes
 ├── locales/        -> External JSON i18n catalogs (pt-BR.json, en-US.json) with parity test
 ├── components/     -> RadialMenu (4/6/8 slots), SafeCenter/SaturnusLogo, OrbitErrorBoundary, SettingsShell (5-area hub), RingEditor, Library, Automations, Assistant, Settings (13 tabs)
 └── styles/         -> Saturn Design System CSS variables (tokens.css <= 25 KB, desktop.css, totalCSS <= 100 KB — zero backdrop-blur, 100% offline)
```

## Security & Least Privilege

- **Capabilities (`src-tauri/capabilities/default.json`):** scoped strictly to `["radial", "settings"]` windows with minimal permissions (`core:default`, `core:event:default`, window show/hide/focus/cursor/monitor, global-shortcut).
- **Content Security Policy (`src-tauri/tauri.conf.json`):** restricts scripts, fonts, images (`'self' data:`), and IPC connections (`default-src 'self'`, `connect-src ipc: http://ipc.localhost`).
- **Action & Command Validation:** `execute_ring_action` validates `open-url` (`http://`/`https://` only), `keyboard-shortcut` chords, allowlisted `system-tool` presets, existing directories for `open-directory`, and direct executable spawning for `custom-command` (blocking shell interpreters and metacharacters). `open_developer_link` enforces an explicit backend allowlist.
- **No Keylogging:** `WH_MOUSE_LL` processes mouse messages only (plus strictly gated `WM_MOUSEWHEEL` while the overlay is active and Saturnus Ring wheel mode is enabled via `should_intercept_wheel`) and ignores injected events (`LLMHF_INJECTED` and `ORBIT_INJECTED_TAG`).
