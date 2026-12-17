# Orbit Actions — International Project Presentation & Application Kit

> Reusable, strictly verifiable project overview for open-source directories, tool sponsorship applications, developer showcases, and community onboarding. Every statement below reflects observed repository files and implemented behavior only.

---

## 1. Short Description (English)

**One-sentence summary:**  
Orbit Actions is a free, open-source, offline-first radial action launcher for Windows built with Tauri v2, Rust, React, and TypeScript to put everyday shortcuts and tools within a short cursor flick.

**Short card / directory tagline (~35 words):**  
A lightweight, privacy-respecting Windows radial menu (`380 × 380 px`) triggered by right-button hold or global keyboard shortcut, preserving spatial muscle memory with customizable 4, 6, or 8-slot orbital layouts and local configuration.

---

## 2. Full Description

**Orbit Actions** is an open-source (`Apache-2.0`) desktop productivity application for Windows 10 and Windows 11 (`x86_64`) created and maintained by **Thiago Oliveira Lima**.

Instead of interrupting focus to switch windows, hunt through nested menus, or stretch across awkward multi-key chords, Orbit Actions opens a solid, matte, distraction-free radial dial (`380 × 380 px`) centered directly under the user's cursor. The user can briefly hold the right mouse button (default `240 ms`, configurable `120–600 ms`, or switch to middle/side mouse buttons or a customizable global keyboard shortcut such as `Ctrl + Alt + Space`), glide toward any directional sector, and release to trigger the action — while short right-clicks and right-button drags continue working natively in Windows.

Built with **Tauri v2**, **Rust**, **React 19**, **TypeScript**, and the **Saturn Design System**, Orbit Actions uses Windows' native WebView2 runtime rather than bundling a separate browser engine, keeping the application offline, local-first, ad-free, and free of telemetry or cloud dependencies.

---

## 3. Problem It Solves

Desktop workflows involve constant micro-interruptions: repeating `Ctrl+C`, `Ctrl+V`, `Ctrl+Z`, `Ctrl+F`, opening screenshots, switching to folders, launching notes, or opening copied URLs. Traditional launchers and command palettes force users to move their eyes away from their work, type text queries, or memorize inconsistent menus. Context menus grow linearly with distance and vary by application.

Orbit Actions replaces linear menu hunting with **fixed-angle radial muscle memory**: each action stays at a consistent clock position (`12:00`, `1:30`, `3:00`, `4:30`, `6:00`, `7:30`, `9:00`, `10:30` in 8-slot mode, or `4` / `6` sectors) centered right where the user is already pointing, with a `148 px` **Safe Center** to cancel cleanly without accidental triggers.

---

## 4. Target Audience

- **Everyday Windows desktop users** looking for faster access to copy, paste, undo, search, capture, folders, notes, and links with fewer clicks and wrist travel.
- **Developers, writers, designers, and researchers** who switch frequently between editors, browsers, terminals, and file managers and benefit from customizable actions (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`).
- **Users seeking low-strain, pointer-friendly or keyboard-friendly workflows** who prefer short directional movements or single-chord keyboard navigation (`Arrow` keys, `Home`, `End`, `1–8`, `Esc`) over complex multi-modifier chords.
- **Privacy-conscious and low-hardware users** who need an offline, zero-telemetry desktop utility that runs comfortably on entry-level hardware (developed and tested on an Intel Celeron J4125 with 7.8 GB RAM).

---

## 5. Key Differentiators

- **Native Windows Input Preservation:** Uses a mouse-only Win32 low-level hook (`WH_MOUSE_LL`) with `SendInput` replay so quick right-clicks (`< 240 ms`) and right-button drags (`> 10 px`) pass through cleanly without breaking native Windows context menus or drag-selection.
- **Foreground Focus Restoration (`HWND`):** Captures the active target window before displaying the radial overlay and restores focus before sending keyboard chords (`Ctrl+C`, `Ctrl+V`, `Ctrl+Z`, `Ctrl+F`, custom shortcuts).
- **100% Local-First & Zero Telemetry:** No accounts, no cloud sync, no ads, no analytics, no AI APIs in the app runtime, and strict `no keylogging` guarantees (the global hook inspects mouse events only and ignores injected events).
- **Saturn Design System (`DESIGN.md`):** Matte, solid opaque surfaces without heavy `backdrop-blur` or looping animations; **Lunar** (default black & violet), **Alchemy** (obsidian & antique gold), and an independent **Silent** mode (reduced ornamentation).
- **Safety-by-Design Action Execution:** Strict `http://` / `https://` URL validation, local SVG sanitization for custom icons, and direct process spawning for custom commands with shell-interpreter (`cmd`, `powershell`, `pwsh`, `wscript`, `mshta`) and metacharacter blocking.

---

## 6. Productivity Benefits

- Reduces pointer travel distance by centering actions directly around the cursor (`118 px` orbit radius in `380 × 380 px` overlay).
- Preserves spatial muscle memory through deterministic clockwise ordering (e.g., `12:00 Copy` directly opposite `6:00 Paste`) and non-destructive `slotArchive` when switching between `4`, `6`, and `8` slots.
- Supports both rapid **hold-slide-release** gestures and **open-and-click** / **keyboard** interaction from a single unified radial ring.
- Includes a built-in **Settings** desktop window (`Meu anel`, `Ativação`, `Preferências`, `Sobre`), customizable trigger thresholds (`120–600 ms`), monitor-edge clamping, and per-user Windows autostart (`HKCU\...\Run` with silent `--autostart`).

---

## 7. Accessibility Potential

While full screen-reader and multi-monitor testing on live desktop hardware is still ongoing in alpha, accessibility is built into the core interface architecture:

- **Full Keyboard Ring Navigation:** `Arrow` keys, `Home`, `End`, number keys `1–8`, `Enter`/`Space`, and `Esc` operate every slot and the Safe Center without requiring a mouse.
- **Non-Color State Signaling:** All slot states (`idle`, `hover`, `selected`, `confirmed`, `empty`, `unavailable`, `locked`, `error`) are communicated through border geometry, iconography, and text labels — never color alone.
- **Reduced Motion & Reduced Ornamentation:** Independent **Silent** mode removes peripheral orbital marks, and **Reduzir movimento** (`prefers-reduced-motion`) disables expansion transitions while keeping instant focus/contrast feedback.
- **DPI & Edge Clamping:** Physical-to-logical coordinate mapping (`positioning.rs`) clamps the overlay inside monitor boundaries across DPI scales (`100%`, `125%`, `150%`) without moving the user's cursor or reordering slots.
- **Reduced Ergonomic Strain Potential:** Configurable hold-to-open timing and 4-slot (`90°`) wide-sector layouts can reduce precision demands for users with motor fatigue. *(Note: no formal clinical or user accessibility study has been conducted yet.)*

---

## 8. Architecture

- **Host & Native Layer (`src-tauri/src/`):** Rust (`edition 2021`) on Tauri v2 with `windows-sys`, `winreg`, `serde`, `serde_json`, and `tauri-plugin-global-shortcut`:
  - `mouse_hold.rs`: `WH_MOUSE_LL` hook supporting configurable `right-hold`, `middle-click`, `xbutton1`, and `xbutton2`.
  - `actions.rs`: `HWND` capture/restoration, `SendInput` key chords, `ShellExecuteW` for validated URLs/tools/directories, and sanitized direct command spawning.
  - `positioning.rs`: multi-monitor edge clamping and DPI physical/logical conversion.
  - `config.rs`: atomic local JSON persistence (`%APPDATA%\OrbitActions\config.json`) with schema sanitization.
  - `autostart.rs`: single-instance guard (`CreateMutexW`) and HKCU autostart registration.
  - `lib.rs`: tray lifecycle using the official Orbit Actions mark, on-demand `"settings"` window, IPC commands, and runtime sync.
- **Frontend Layer (`src/`):** React 19 + TypeScript (strict mode) + Vite 6 + local CSS tokens (`tokens.css`, `desktop.css`), bundled with zero runtime CDN calls.

---

## 9. License

Licensed under the **Apache License, Version 2.0** (`LICENSE`), with attribution notices in `NOTICE` and `THIRD_PARTY_NOTICES.md`. Free and open source with no commercial paywalls or proprietary dual-licensing.

---

## 10. Current State (`v0.2.0-alpha.1` Development Branch)

- **Public GitHub Repository:** `https://github.com/toliveiralima/orbit-actions` (`PUBLIC`, `Apache-2.0`, Windows CI enabled).
- **Implemented & Verified by Automated Builds/Tests:**
  - Native Windows radial overlay (`380 × 380 px`), 4/6/8 slot layouts, desktop Settings window (`Meu anel`, `Ativação`, `Preferências`, `Sobre`), optional 4-step Onboarding, custom SVG/raster icon validation, atomic local config persistence, dynamic global shortcut & mouse-button configuration, custom action execution, and NSIS Windows installer build (`v0.2.0-alpha.1`).
- **Current Alpha Limitations:**
  - Windows 10/11 (`x86_64`) only; binaries are currently **unsigned** (Windows SmartScreen warning on unknown publishers); UI strings are currently in Brazilian Portuguese (`pt-BR`), with English (`en-US`) i18n planned on the roadmap; interactive live-desktop validation across multi-monitor/DPI setups is tracked in `docs/TESTING.md`.

---

## 11. How to Demonstrate & Verify

1. **Build & Run Locally (Windows 10/11 x64):**
   ```powershell
   npm.cmd install
   npm.cmd test
   npm.cmd run build
   npm.cmd run tauri build -- --bundles nsis
   ```
2. **Test Flows:**
   - Launch `orbit-actions.exe` (windowless GUI binary; the official Orbit Actions system-tray mark appears).
   - Hold right mouse button (`240 ms`) or press `Ctrl + Alt + Space` to summon the `380 × 380 px` dial under the cursor.
   - Right-click the tray icon → **Configurações...** to inspect `Meu anel` (4/6/8 layouts, slot editor, custom SVG/PNG icons, `Testar 380 px`), `Ativação` (shortcut recorder, mouse buttons, thresholds, test pad), and `Preferências` (Lunar/Alchemy, Silent, Reduced Motion, Opacity, DPI positioning preview, Autostart).

---

## 12. Roadmap Summary

- **Current Alpha (`v0.2.0-alpha.1`):** Full Settings UI wired to native Rust config persistence, custom actions, configurable mouse/keyboard triggers, and NSIS installer packaging.
- **Upcoming:** Live multi-monitor/DPI validation, full `en-US` UI localization, community issue/PR triage, and free OSS Windows code signing (e.g., via SignPath Foundation once release history criteria are met).

---

## 13. Development Needs

- Real-world testing across diverse Windows 10/11 hardware, high-DPI displays (`125%`, `150%`, `200%`), and multi-monitor layouts.
- English (`en-US`) localization and community translations.
- Free open-source Windows code-signing support (to eliminate SmartScreen friction for end users).
- Accessibility audits with keyboard-only users and Windows Narrator / NVDA screen readers.
- Sustainable developer tooling and maintainer time (hardware reference is an entry-level Intel Celeron J4125 / 7.8 GB RAM).

---

## 14. Possible Uses of Received Resources (Grants / Sponsorships / Credits)

If Orbit Actions receives financial sponsorship, OSS credits, or developer tooling support in the future, resources would be directed transparently toward:

- **Code Signing & Distribution Reliability:** Eligible code-signing infrastructure (if not covered by SignPath Foundation) and reproducible release automation.
- **Development Hardware & Testing:** Improving build/test speed beyond the current 4-core Celeron J4125 / 7.8 GB RAM machine and testing multi-monitor / high-DPI configurations.
- **Accessibility & Localization:** Supporting screen-reader testing, ergonomic improvements, and multilingual documentation/UI translations.
- **Open-Source Maintenance:** Sustaining independent maintainer time for bug fixes, security reviews, and community support while keeping Orbit Actions 100% free.

---

## 15. Reusable Application Snippets

### A. One-Paragraph Summary (~100 words)
> Orbit Actions is a free, open-source (`Apache-2.0`), offline-first radial action launcher for Windows built with Tauri v2, Rust, React, and TypeScript. Activated by briefly holding a configurable mouse button (`240 ms` right-button hold by default, preserving native quick clicks and drags) or a global keyboard shortcut (`Ctrl + Alt + Space`), it opens a solid `380 × 380 px` matte dial under the cursor with 4, 6, or 8 customizable positions, a `148 px` Safe Center, foreground window focus restoration, and atomic local configuration storage — with zero telemetry, cloud dependencies, or background bloat.

### B. Medium Application Pitch (~220 words)
> Orbit Actions (`https://github.com/toliveiralima/orbit-actions`) is a free and open-source Windows productivity utility built with Tauri v2, Rust, React 19, and TypeScript under the Apache-2.0 license. It solves the everyday friction of window switching, deep menus, and repetitive keyboard chords by opening a clean, solid-surface radial menu (`380 × 380 px`) directly under the user's cursor.
>
> Designed around spatial muscle memory and minimal resource usage (developed on an Intel Celeron J4125 with 7.8 GB RAM), Orbit Actions uses Windows' native WebView2 runtime and a mouse-only Win32 `WH_MOUSE_LL` hook with `SendInput` replay. Quick right-clicks and right-drags behave natively, while holding the button (`240 ms` default, configurable `120–600 ms`) or pressing `Ctrl + Alt + Space` summons the radial dial. Before dispatching shortcuts or custom actions, the Rust backend captures and restores the target foreground window (`HWND`).
>
> The application is 100% offline and local-first, storing settings in `%APPDATA%\OrbitActions\config.json` with strict URL (`http`/`https`), SVG icon, and command-execution safeguards (blocking shell interpreters and chaining metacharacters). It features Lunar and Alchemy themes, an independent Silent mode, reduced-motion support, full keyboard ring navigation, and customizable 4/6/8-slot layouts. All code and release workflows are developed openly by maintainer Thiago Oliveira Lima.
