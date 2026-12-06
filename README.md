# Orbit Actions

> **Your actions. Within reach.**

[Português (Brasil)](README.pt-BR.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

![Stage](https://img.shields.io/badge/stage-v0.1.0--alpha.1-AEBBC9?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20(x64)-20252C?style=flat-square)
![Stack](https://img.shields.io/badge/stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%20%C2%B7%20TypeScript-2A3039?style=flat-square)
![License](https://img.shields.io/badge/license-Pending%20Approval%20(Apache--2.0%20proposed)-39424E?style=flat-square)
[![Windows CI](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml/badge.svg)](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml)

A free and open-source Windows radial action launcher designed to streamline workflows, reduce unnecessary clicks, and improve everyday productivity.

---

## Why Orbit Actions?

Switching windows, reaching for repetitive keyboard chords, or hunting through menus interrupts focus. **Orbit Actions** opens a solid, distraction-free radial menu centered right under your cursor so common actions stay within a short directional flick — while preserving spatial muscle memory.

- **100% free & open source** — no subscriptions, ads, paywalls, or telemetry.
- **Offline & local-first** — zero cloud dependencies; bundled fonts and SVG icons work completely offline.
- **Lightweight native footprint** — built with Tauri v2, Rust, React, and WebView2 without embedding a separate Chromium runtime.

---

## Current Features (`v0.1.0-alpha.1`)

- **Solid Opaque Radial Dial (`380 × 380 px`):** matte circular disc with `148 px` **Safe Center** (cancels cleanly) and `76 × 76 px` action targets in 45° sectors.
- **Right-Button Hold Activation (`240 ms`):** hold the right mouse button briefly to open, slide to any action and release (or release in the center and click). Quick right-clicks (`< 240 ms`) and right-drags (`> 10 px`) are preserved natively via Win32 `SendInput`.
- **Keyboard & Tray Alternatives:** global shortcut `Ctrl + Alt + Space` and Saturn `Orbit Sigil` system tray icon.
- **Target Window Focus Restoration:** captures the active foreground window (`HWND`) before opening and restores focus before sending keyboard chords.
- **System Integration:** single-instance guard (`CreateMutexW`), windowless GUI release binary, and optional Windows startup registration (`HKCU\...\Run` with silent `--autostart` tray launch).
- **Saturn Design System:** **Lunar** (default matte graphite & silver), **Alchemy** (optional obsidian & antique gold), and independent **Silent** mode (reduced ornamentation).

### Default 8-Action Clockwise Sequence

| Clock Position | Action | Windows Behavior |
| :--- | :--- | :--- |
| **12:00** (`-90°`) | **Copiar** *(Copy)* | Restores target window focus and sends `Ctrl + C` |
| **1:30** (`-45°`) | **Buscar** *(Search)* | Sends `Ctrl + F` in active app (or `Win + S` on Desktop) |
| **3:00** (`0°`) | **Capturar** *(Capture)* | Launches Windows Snipping (`ms-screenclip:` / `Win + Shift + S`) |
| **4:30** (`45°`) | **Nova nota** *(New note)* | Opens Notepad (`notepad.exe`) |
| **6:00** (`90°`) | **Colar** *(Paste)* | Restores target window focus and sends `Ctrl + V` |
| **7:30** (`135°`) | **Pasta** *(Folder)* | Opens user `Downloads` folder in File Explorer |
| **9:00** (`180°`) | **Desfazer** *(Undo)* | Restores target window focus and sends `Ctrl + Z` |
| **10:30** (`225°`) | **Abrir link** *(Open link)* | Validates `http(s)`/`www` URL from clipboard and opens in browser (safe Google fallback) |

---

## System Requirements

- **OS:** Windows 10 (1803+) or Windows 11 (64-bit). *(Other operating systems are not yet tested or supported.)*
- **Runtime:** Microsoft Edge WebView2 Runtime (built into Windows 11 and modern Windows 10).

## Installation & Usage

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for system requirements, building from source, unsigned alpha SmartScreen notes, and clean uninstall instructions. For local setup and architecture details, see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Security & Privacy

- **Local-first & least privilege:** no telemetry, no analytics, no remote execution, and **no keyboard logging** (the low-level mouse hook processes mouse button/move messages only and ignores injected events).
- **Strict URL & IPC validation:** only allowlisted action IDs and validated `http://` / `https://` URLs are executed.
- **Tauri CSP enabled:** scripts, styles, and IPC connections are restricted in `src-tauri/tauri.conf.json`.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Current Limitations (`v0.1.0-alpha.1`)

- Windows-only (`x86_64`) in this alpha stage.
- The 8 actions, `240 ms` hold threshold, and `Ctrl + Alt + Space` shortcut are currently fixed defaults; the visual **Settings** editor (`Meu anel`, `Ativação`, `Preferências`) is planned for the next milestone (see [ROADMAP.md](ROADMAP.md)).
- Alpha binaries are currently **unsigned** (Windows SmartScreen may display an unrecognized app warning).

## Contributing & Community

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request.

## License

License selection is **pending final maintainer approval** (`Apache-2.0` recommended and verified compatible with all direct and transitive dependencies in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). Public redistribution should await final `LICENSE` creation.

## Credits

Created and maintained by **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)).  
Visual identity defined in [DESIGN.md](DESIGN.md) (**Saturn Design System**).
