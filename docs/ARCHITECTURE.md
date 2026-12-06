# Architecture — Orbit Actions

**Stage:** `v0.1.0-alpha.1` (Windows `x86_64`)

## Overview

Orbit Actions is a **Tauri v2** desktop application combining a **Rust** native host layer with a **React 19 + TypeScript** radial interface rendered inside Windows **WebView2**.

```text
User Input (Right-Button Hold 240ms / Ctrl+Alt+Space / Tray)
   │
   ▼
Rust Core (src-tauri/src/)
 ├── mouse_hold.rs   -> WH_MOUSE_LL hook (mouse-only) + SendInput replay for click/drag
 ├── positioning.rs  -> Cursor/monitor clamping & physical <-> logical DPI conversion
 ├── actions.rs      -> Foreground HWND capture/restore, SendInput chords, ShellExecuteW
 ├── autostart.rs    -> Single-instance CreateMutexW + HKCU\...\Run (--autostart)
 └── lib.rs          -> Tauri window lifecycle, FIFO event dispatch, system tray, IPC
   │
   ▼  (Tauri IPC & Events: orbit://opened, orbit://cursor-move, orbit://hold-released, orbit://appearance)
React UI (src/)
 ├── App.tsx         -> Event listeners, Escape handling, IPC invocation
 ├── RadialMenu.tsx  -> 380x380 solid dial, 45° sector hit-testing, wedge & arc feedback
 ├── SaturnCore.tsx  -> 148px Safe Center + static Orbit Sigil SVG (Lunar/Alchemy/Silent)
 └── tokens.css      -> Saturn Design System CSS variables (zero backdrop-blur, 100% offline)
```

## Security & Least Privilege

- **Capabilities (`src-tauri/capabilities/default.json`):** scoped strictly to window `"radial"` with minimal permissions (`core:default`, `core:event:default`, window show/hide/focus/cursor/monitor, global-shortcut).
- **Content Security Policy (`src-tauri/tauri.conf.json`):** restricts scripts, fonts, images, and IPC connections (`default-src 'self'`, `connect-src ipc: http://ipc.localhost`).
- **Action Allowlist:** `execute_action` rejects any unrecognized action ID; clipboard URL opening validates `http://` / `https://` / `www.` schemes before calling `ShellExecuteW`.
- **No Keylogging:** `WH_MOUSE_LL` processes mouse messages only and ignores injected events (`LLMHF_INJECTED` and `ORBIT_INJECTED_TAG`).
