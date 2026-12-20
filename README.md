# Orbit Actions

> **Your actions. Within reach.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/orbit-actions-transparent.png" width="360">
  <img alt="Official Orbit Actions logo" src="src/assets/brand/orbit-actions-icon-transparent.png" width="96">
</picture>

[Brand assets and icon generation](docs/BRANDING.md)

[Português (Brasil)](README.pt-BR.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

![Stage](https://img.shields.io/badge/stage-v0.2.0--alpha.2-A78BFA?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20(x64)-121212?style=flat-square)
![Stack](https://img.shields.io/badge/stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%20%C2%B7%20TypeScript-1A1A1A?style=flat-square)
[![License](https://img.shields.io/badge/license-Apache--2.0-D9A441?style=flat-square)](LICENSE)
[![Windows CI](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml/badge.svg)](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml)

Orbit Actions is an open source radial launcher for Windows 10 and 11 (x64). Press `Ctrl + Alt + Space` to open the menu. In the default layout, Copy is at the top and Paste is at the bottom. Press `Esc` to cancel.

[Install or build from source](docs/INSTALLATION.md) · [Explore the architecture](docs/ARCHITECTURE.md) · [Contribute](CONTRIBUTING.md)

---

## Why Orbit Actions?

Switching windows, reaching for repetitive keyboard chords, or hunting through menus interrupts focus. **Orbit Actions** opens a solid, distraction-free radial menu centered right under your cursor so common actions stay within a short directional flick — while preserving spatial muscle memory.

- **100% free & open source** — no subscriptions, ads, paywalls, or telemetry.
- **Offline & local-first** — zero cloud dependencies; bundled styles, SVG icons, and `%APPDATA%\OrbitActions\config.json` storage work completely offline.
- **Lightweight native footprint** — built with Tauri v2, Rust, React, and WebView2 without embedding a separate Chromium runtime.

---

## Features (`v0.2.0-alpha.2`)

- **Solid Opaque Radial Dial (`380 × 380 px`):** matte circular disc with `148 px` **Safe Center** (cancels cleanly), configurable `4` (`90°`), `6` (`60°`), or `8` (`45°`) orbital positions, non-destructive `slotArchive`, and full keyboard navigation (`Arrow` keys, `Home`, `End`, `1–8`, `Esc`).
- **Desktop Settings Window (`Configurações...`):** on-demand Tauri window (`1120 × 760 px`) accessed from the system tray with five sections:
  - **Meu anel:** interactive `360 × 360 px` preview, slot reordering, `4/6/8` layout selector, `Testar 380 px` modal, action inspector (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`, `empty`), built-in local SVG icon picker, and sanitized custom icon upload.
  - **Ativação:** configurable trigger method (`Teclado`, `Mouse`, `Ambos`), dynamic global keyboard shortcut (`Ctrl + Alt + Space` default), mouse trigger selection (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`), adjustable hold threshold (`120–600 ms`) & drag tolerance (`4–32 px`), cancellation rules, and interactive hold test pad.
  - **Preferências:** live **Lunar** / **Alchemy** themes, independent **Silent** mode, **Reduzir movimento**, slot labels, radial opacity (`0.1–1.0`), adaptive monitor/DPI preview (`100%`, `125%`, `150%`), synchronized Windows autostart, and optional 4-step offline **Onboarding**.
  - **Sobre:** verified metadata and the official Orbit Actions logo.
  - **Desenvolvedor / Developer:** portfolio, verified author profile, project links, and a PT-BR/English page language switch.
- **Native Windows Input & Focus Preservation:** mouse-only Win32 `WH_MOUSE_LL` hook with `SendInput` replay so quick right-clicks (`< 240 ms`) and right-drags (`> 10 px`) behave natively, plus foreground `HWND` capture & focus restoration before sending keyboard chords.
- **System Integration:** single-instance guard (`CreateMutexW`), windowless GUI release binary, atomic local JSON persistence, and optional per-user Windows startup (`HKCU\...\Run` with silent `--autostart`).

### Default 8-Action Clockwise Sequence

| Clock Position | Action | Windows Behavior |
| :--- | :--- | :--- |
| **12:00** (`-90°`) | **Copiar** *(Copy)* | Restores target window focus and sends `Ctrl + C` |
| **1:30** (`-45°`) | **Buscar** *(Search)* | Sends `Ctrl + F` in active app (or `Win + S` on Desktop) |
| **3:00** (`0°`) | **Capturar** *(Capture)* | Launches Windows Snipping (`ms-screenclip:` / `Win + Shift + S`) |
| **4:30** (`45°`) | **Nova nota** *(New note)* | Opens Notepad (`notepad.exe`) |
| **6:00** (`90°`) | **Colar** *(Paste)* | Restores target window focus and sends `Ctrl + V` |
| **7:30** (`135°`) | **Pasta** *(Folder)* | Opens `%USERPROFILE%\Downloads` in File Explorer |
| **9:00** (`180°`) | **Desfazer** *(Undo)* | Restores target window focus and sends `Ctrl + Z` |
| **10:30** (`225°`) | **Abrir link** *(Open link)* | Validates `http(s)`/`www` URL from clipboard and opens in browser (safe Google fallback) |

---

## System Requirements

- **OS:** Windows 10 (1803+) or Windows 11 (64-bit). *(Other operating systems are not yet tested or supported.)*
- **Runtime:** Microsoft Edge WebView2 Runtime (built into Windows 11 and modern Windows 10).

## Installation & Usage

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for Windows NSIS setup, SHA-256 verification, building from source, unsigned alpha SmartScreen notes, and clean uninstall instructions. For local setup, architecture, testing, and release details, see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md), and [docs/RELEASE.md](docs/RELEASE.md).

## Security & Privacy

- **Local-first & least privilege:** no telemetry, no analytics, no remote execution, and **no keyboard logging** (the low-level mouse hook processes mouse button/move messages only and ignores injected events).
- **Strict URL, Icon & Command Validation:** `open-url` allows validated `http://` / `https://` targets only; `custom-command` spawns executables directly without a shell and blocks `cmd`, `powershell`, `pwsh`, `wscript`, `cscript`, `mshta`, and shell metacharacters; custom SVGs are statically sanitized.
- **Scoped Capabilities & CSP:** Tauri capabilities are limited to `["radial", "settings"]` and CSP restricts scripts, styles, fonts, and IPC connections.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Current Limitations (`v0.2.0-alpha.2`)

- Windows-only (`x86_64`) in this alpha stage.
- Most UI strings are currently in Brazilian Portuguese (`pt-BR`); the Developer page also supports English (`en-US`). Broader English localization remains planned on the [ROADMAP.md](ROADMAP.md).
- Alpha binaries are currently **unsigned** (Windows SmartScreen may display an unrecognized publisher warning), and `.msi` packages are omitted while product versions carry `-alpha.x` pre-release suffixes.
- Interactive live-desktop validation across multi-monitor/DPI setups and the NSIS installer wizard is tracked in [docs/TESTING.md](docs/TESTING.md).

## Contributing & Community

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request.

## License

Orbit Actions is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Attribution notices are provided in [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Credits

Created and maintained by **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)).

Developer identity: [toliveiralima.dev](https://toliveiralima.pages.dev/).

Professional email: [toliveiralima.dev@outlook.com](mailto:toliveiralima.dev@outlook.com) · [LinkedIn](https://www.linkedin.com/in/thiagooliveiralima94/).

Visual identity defined in [DESIGN.md](DESIGN.md) (**Saturn Design System**) and [docs/BRANDING.md](docs/BRANDING.md).

## Developer

Orbit Actions is developed by **Thiago Oliveira Lima**, an independent developer working across software engineering, industrial experience, automation, and open source.

- Portfolio: [toliveiralima.pages.dev](https://toliveiralima.pages.dev/)
- GitHub: [github.com/toliveiralima](https://github.com/toliveiralima)
- Orbit Actions source: [github.com/toliveiralima/orbit-actions](https://github.com/toliveiralima/orbit-actions)
- Report an issue: [github.com/toliveiralima/orbit-actions/issues](https://github.com/toliveiralima/orbit-actions/issues)
- License: [Apache License 2.0](LICENSE)
