# Architecture — Orbit Actions

**Stage:** `v0.2.0-alpha.1` (Windows `x86_64`)

## Overview

Orbit Actions is a **Tauri v2** desktop application combining a **Rust** native host layer with a **React 19 + TypeScript** interface rendered inside Windows **WebView2**.

```text
User Input (Mouse Hold/Click / Global Shortcut / System Tray)
   │
   ▼
Rust Core (src-tauri/src/)
 ├── mouse_hold.rs   -> WH_MOUSE_LL hook (right-hold, middle-click, xbutton1/2) + SendInput replay
 ├── positioning.rs  -> Cursor/monitor clamping & physical <-> logical DPI conversion
 ├── actions.rs      -> Foreground HWND capture/restore, SendInput chords, ShellExecuteW, safe command spawn
 ├── config.rs       -> Atomic local JSON persistence (%APPDATA%\OrbitActions\config.json) + sanitization
 ├── autostart.rs    -> Single-instance CreateMutexW + HKCU\...\Run (--autostart)
 └── lib.rs          -> Radial & on-demand Settings windows, tray lifecycle, IPC commands, event sync
   │
   ▼  (Tauri IPC & Events: orbit://opened, orbit://cursor-move, orbit://hold-released, orbit://appearance, orbit://config-updated)
React UI (src/)
 ├── App.tsx         -> Window mode router (?view=radial vs ?view=settings), state hydration, Escape handling
 ├── core/           -> Pure geometry, action validation, shortcut conflicts, custom icon sanitization, configStore, platformAdapter
 ├── components/     -> RadialMenu (4/6/8 slots), SafeCenter/SaturnCore, OrbitArcFeedback, SettingsShell, RingEditor, ActionInspector, ActivationPanel, PreferencesPanel, OnboardingFlow, AboutPanel
 └── styles/         -> Saturn Design System CSS variables (tokens.css, desktop.css — zero backdrop-blur, 100% offline)
```

## Security & Least Privilege

- **Capabilities (`src-tauri/capabilities/default.json`):** scoped strictly to `["radial", "settings"]` windows with minimal permissions (`core:default`, `core:event:default`, window show/hide/focus/cursor/monitor, global-shortcut).
- **Content Security Policy (`src-tauri/tauri.conf.json`):** restricts scripts, fonts, images (`'self' data:`), and IPC connections (`default-src 'self'`, `connect-src ipc: http://ipc.localhost`).
- **Action & Command Validation:** `execute_ring_action` validates `open-url` (`http://`/`https://` only), `keyboard-shortcut` chords, allowlisted `system-tool` presets, existing directories for `open-directory`, and direct executable spawning for `custom-command` (blocking shell interpreters and metacharacters). Legacy `execute_action` remains allowlisted for backward compatibility.
- **No Keylogging:** `WH_MOUSE_LL` processes mouse messages only and ignores injected events (`LLMHF_INJECTED` and `ORBIT_INJECTED_TAG`).
