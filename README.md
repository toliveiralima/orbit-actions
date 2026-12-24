# Saturnus Actio

> **Your actions. Within reach.**

<img alt="Saturnus Actio horizontal logo" src="src/assets/brand/saturnus/saturnus-actio-logo-horizontal.svg" width="320">

[Português (Brasil)](README.pt-BR.md) · [Latest Release v0.5.1 (NSIS + MSI)](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1) · [Rebranding](docs/REBRANDING.md) · [Migration](docs/MIGRATION.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

[![Release](https://img.shields.io/badge/release-v0.5.1-7B50F7?style=flat-square)](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1)
![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20(x64)-121212?style=flat-square)
![Stack](https://img.shields.io/badge/stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%20%C2%B7%20TypeScript-1A1A1A?style=flat-square)
[![License](https://img.shields.io/badge/license-Apache--2.0-D9A441?style=flat-square)](LICENSE)
[![Windows CI](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml/badge.svg)](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml)

**Saturnus Actio** *(formerly Orbit Actions)* is a free, open-source, **local-first** radial action launcher for Windows 10 and 11 (x64). Press `Ctrl + Alt + Space` (or hold the configured mouse button) to open a solid radial menu right under your cursor — keeping Copy at 12 o'clock, Paste at 6 o'clock, and your favorite workflows within a short flick.

> **Identity & Compatibility Notice:** The repository URL, permanent Tauri identifier, and `%APPDATA%\OrbitActions\` path are intentionally preserved during the transition to protect existing users until a breaking release is approved. See [docs/MIGRATION.md](docs/MIGRATION.md).

[Install or build from source](docs/INSTALLATION.md) · [Explore the architecture](docs/ARCHITECTURE.md) · [Brand assets](docs/BRANDING.md) · [Contribute](CONTRIBUTING.md)

---

## Screenshots & Demo (`v0.4.0`)

<p align="center">
  <img src="docs/screenshots/orbit-radial-demo.gif" alt="Animated demo of the Saturnus Actio radial menu sweeping through all 8 slots, Contextual Assistant, and Saturnus Ring" width="420">
</p>
<p align="center">
  <img src="docs/screenshots/radial-overlay-lunar.png" alt="Saturnus Actio 380px radial menu overlay in Lunar theme" width="49%">
  <img src="docs/screenshots/ring-editor-lunar.png" alt="My Rings editor with 8 orbital slots in Lunar theme" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/appearance-alchemy.png" alt="Appearance settings in Alchemy gold theme with live preview and edge simulator" width="49%">
  <img src="docs/screenshots/library-recipes.png" alt="Library recipes with side-by-side ring diff comparison" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/assistant-studio.png" alt="Local offline Prompt Assistant Studio" width="76%">
</p>
<p align="center">
  <sub><em>The 5 static PNG captures and the animated GIF demo above were refreshed in headless Chromium web preview (<code>Saturnus Actio v0.4.0</code>, simulated runtime — not native Windows captures).</em></sub>
</p>

---

## Why Saturnus Actio?

Switching windows, reaching for repetitive keyboard chords, or hunting through menus interrupts focus. **Saturnus Actio** opens a solid, distraction-free radial menu centered right under your cursor so common actions stay within a short directional flick — while preserving spatial muscle memory.

- **100% free & open source** — no subscriptions, ads, paywalls, or telemetry.
- **Offline & local-first** — zero cloud dependencies; bundled `Geist` / `JetBrains Mono` fonts, SVG icons, and `%APPDATA%\OrbitActions\config.json` storage work completely offline.
- **Lightweight native footprint** — built with Tauri v2, Rust, React, and WebView2 without embedding a separate Chromium runtime. Strictly guarded bundle budget (`entryCSS <= 25 KB`, `totalCSS <= 100 KB`).

---

## Features (`v0.4.0`)

- **Solid Opaque Radial Dial (`380 × 380 px`):** matte circular disc with `148 px` **Safe Center** (cancels cleanly), configurable `4` (`90°`), `6` (`60°`), or `8` (`45°`) orbital positions with scaled slot geometry, non-destructive `slotArchive`, and full keyboard navigation (`Arrow` keys, `Home`, `End`, `1–8`, `Esc`).
- **Unified 5-Area Settings Workspace (`pt-BR` / `en-US`):** on-demand Tauri window opened from the system tray:
  - **My Rings (`Meus anéis`):** interactive `360 × 360 px` preview, slot reordering, `4/6/8` layout selector, safe `380 px` radial test modal, action inspector (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`, `empty`), local SVG icon picker, and sanitized custom icon upload.
  - **Library (`Biblioteca`):** 31 searchable preset actions, 11 neutral **Saturnus Recipes** with side-by-side diff preview, and ring snapshots.
  - **Automations (`Automações`):** multi-step local workflow builder with 8 neutral templates, drag-and-drop ordering, and safe simulation.
  - **Assistant (`Assistente`):** 100% offline prompt builder, 25 templates, 10 guided flows, local history/projects, and manual copy-to-browser integration (zero API keys, zero telemetry).
  - **Settings (`Configurações`):** 13 sub-sections covering **General**, **Mouse & Keyboard**, **Gestures**, **Saturnus Ring**, **Appearance** (5 themes: `Lunar`, `Alchemy`, `Light`, `System`, `High contrast`), **Accessibility** (functional `100%`/`115%`/`130%` text scaling, reduced motion), **Integrations**, **Privacy**, **Backup**, **Performance**, **Diagnostics**, **About**, and **Developer**.
- **Saturnus Quick (`Ctrl + K`):** instant palette across actions, recipes, templates, settings, and a safe recursive-descent calculator/unit converter (`src/core/safeCalc.ts`, zero `eval`).
- **Native Windows Input & Focus Preservation:** mouse-only Win32 `WH_MOUSE_LL` hook with `SendInput` replay so quick right-clicks (`< 240 ms`) and right-drags (`> 10 px`) behave natively, plus foreground `HWND` capture & focus restoration before sending keyboard chords.
- **System Integration:** single-instance guard (`CreateMutexW`), windowless GUI release binary, atomic local JSON persistence, and optional per-user Windows startup (`HKCU\...\Run` with silent `--autostart`).

### Default 8-Action Clockwise Sequence

| Clock Position | Action | Windows Behavior |
| :--- | :--- | :--- |
| **12:00** (`-90°`) | **Copy** (`Copiar`) | Restores target window focus and sends `Ctrl + C` |
| **1:30** (`-45°`) | **Search** (`Buscar`) | Sends `Ctrl + F` in active app (or `Win + S` on Desktop) |
| **3:00** (`0°`) | **Capture** (`Capturar`) | Launches Windows Snipping (`ms-screenclip:` / `Win + Shift + S`) |
| **4:30** (`45°`) | **New note** (`Nova nota`) | Opens Notepad (`notepad.exe`) |
| **6:00** (`90°`) | **Paste** (`Colar`) | Restores target window focus and sends `Ctrl + V` |
| **7:30** (`135°`) | **Folder** (`Pasta`) | Opens `%USERPROFILE%\Downloads` in File Explorer |
| **9:00** (`180°`) | **Undo** (`Desfazer`) | Restores target window focus and sends `Ctrl + Z` |
| **10:30** (`225°`) | **Open link** (`Abrir link`) | Validates `http(s)`/`www` URL from clipboard and opens in browser (safe Google fallback) |

---

## Download & Installation (`v0.5.1`)

Grab the latest Windows x64 installers from the [v0.5.1 release page](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1):

- `Saturnus.Actio_0.5.1_x64-setup.exe` (**NSIS** installer)
- `Saturnus.Actio_0.5.1_x64_en-US.msi` (**WiX MSI** installer)
- `orbit-actions.exe` (portable Windows executable)
- `SHA256SUMS.txt` (SHA-256 verification checksums)

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for verification commands, SmartScreen notes (the v0.5.1 Windows installers are unsigned), and building from source. For architecture, testing, and release details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md), and [docs/RELEASE.md](docs/RELEASE.md).

## System Requirements

- **OS:** Windows 10 (1803+) or Windows 11 (64-bit).
- **Runtime:** Microsoft Edge WebView2 Runtime (built into Windows 11 and modern Windows 10).

## Security & Privacy

- **Local-first & least privilege:** no telemetry, no analytics, no remote execution, and **no keyboard logging** (the low-level mouse hook processes mouse button/move messages only and ignores injected events).
- **Strict URL, Icon & Command Validation:** `open-url` allows validated `http://` / `https://` targets only; `custom-command` spawns executables directly without a shell and blocks `cmd`, `powershell`, `pwsh`, `wscript`, `cscript`, `mshta`, and shell metacharacters; custom SVGs are statically sanitized; `generateUuidV4` uses `crypto.randomUUID` / `crypto.getRandomValues`.
- **Verified CI Supply Chain:** GitHub Actions pinned to full commit SHAs, SonarCloud **Security Rating A** (`0` open security issues), CodeRabbit automated PR reviews, and `SHA256SUMS.txt` release manifests.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Contributing & Support

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request. Support options are configured via [GitHub Sponsors](.github/FUNDING.yml).

## License

Saturnus Actio *(formerly Orbit Actions)* is licensed under the **Apache License, Version 2.0** ([LICENSE](LICENSE)). Attribution notices are provided in [NOTICE](NOTICE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Developer

Created and maintained by **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)).

- Portfolio: [toliveiralima.pages.dev](https://toliveiralima.pages.dev/)
- GitHub: [github.com/toliveiralima](https://github.com/toliveiralima)
- Email: [toliveiralima.dev@outlook.com](mailto:toliveiralima.dev@outlook.com) · [LinkedIn](https://www.linkedin.com/in/thiagooliveiralima94/)
- Issues: [github.com/toliveiralima/orbit-actions/issues](https://github.com/toliveiralima/orbit-actions/issues)
- Visual identity: [DESIGN.md](DESIGN.md) (**Saturn Design System**) · [docs/BRANDING.md](docs/BRANDING.md)
