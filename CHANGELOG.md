# Changelog

All notable changes to **Saturnus Actio** *(formerly Orbit Actions)* will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- Migrated inline `l(...)` strings from `OrbitDialOverlaySimulator.tsx`, `ActionLibrary.tsx`, and `SettingsHubPanel.tsx` to external JSON locale catalogs (`src/locales/pt-BR.json` and `src/locales/en-US.json`).
- Migrated inline `l(...)` strings from `RadialMenu.tsx`, `AboutPanel.tsx`, and `ShortcutRecorder.tsx` to external JSON locale catalogs (`src/locales/pt-BR.json` and `src/locales/en-US.json`).

## [0.6.0] - 2026-12-25 (Draft Prerelease)

### Added
- Safe native `open_safe_file` Tauri command (`src-tauri/src/actions.rs`, `src-tauri/src/lib.rs`) blocking UNC paths and executable/script extensions (`.exe`, `.bat`, `.cmd`, `.ps1`, etc.), wired to `openNativeFile` (`src/core/platformAdapter.ts`) and `open-file` automation steps (`src/core/automationRunner.ts`).
- Support for Windows volume/media virtual keys (`VolumeMute`, `VolumeDown`, `VolumeUp`, `MediaNextTrack`, `MediaPrevTrack`, `MediaPlayPause`) in `parse_shortcut_chord` (`src-tauri/src/actions.rs`).
- Native automation executors for `adjust-volume`, `arrange-windows` (`Win+Left/Right/Up/Down`), and `wait-window` (cancelable foreground-process polling) in `src/core/automationRunner.ts`.

## [0.5.1] - 2026-12-24

### Fixed
- Fixed CRLF line-ending matching (`\r?$`) in `.github/workflows/release-draft.yml` when validating `Cargo.toml` version against release tags on Windows runners.

## [0.5.0] - 2026-12-24 (Draft Prerelease)

### Added
- 15 static, mask-free SVG brand variants in `src/assets/brand/saturnus/` plus vector `public/favicon.svg` and theme-aware `SaturnusMark` / `SaturnusLogo` React components (`src/components/SaturnusLogo.tsx`).
- Non-destructive, idempotent legacy migration helper (`src/core/legacyMigration.ts`) migrating `orbit_actions_*` keys to `saturnus_actio_*` with automatic backup while keeping legacy keys intact for safe rollback.
- Native overlay preference sync (`src/core/overlayPrefs.ts`, `src/App.tsx`) connecting `accessibility.dwellActivation` and `language` to `RadialOverlayRuntime` via `loadNativeWorkspaceJson()`.
- Native automation step runner (`src/core/automationRunner.ts`, `src/components/AutomationsPanel.tsx`) executing `open-app`, `open-folder`, `open-url`, `run-shortcut`, `wait-delay`, and `insert-text` sequentially with immediate `AbortController` cancellation and explicit `skipped-unsupported` reporting.
- Regression tests in `tests/saturnusBrandAndMigration.test.ts`, `tests/automationRunner.test.ts`, and `clear_workspace_json_handles_missing_and_io_error` in `src-tauri/src/config.rs`.
- Documentation: `docs/REBRANDING.md`, `docs/MIGRATION.md`, `docs/QA_REPORT.md`, and updated `docs/BRANDING.md` / `docs/DESIGN_SYSTEM.md`.

### Changed
- Standardized user-facing naming across `src/`, `src/locales/pt-BR.json`, `src/locales/en-US.json`, `index.html`, `src-tauri/tauri.conf.json`, `src-tauri/src/lib.rs`, and `src-tauri/capabilities/default.json` while preserving `io.github.toliveiralima.orbit-actions`, `orbit-actions.exe`, and `%APPDATA%\OrbitActions\`.
- Enforced locked Rust checks in CI and verified `release-draft.yml` tag/version parity, bundle budget check, and 1:1 `SHA256SUMS.txt` asset coverage.

### Fixed
- Protected reset markers from storage failures, prevented legacy private histories from being copied into new storage, and closed `Saturnus Private` persistence leaks across all native `saveNativeWorkspaceJson` call sites.
- Forced `NODE_ENV=production` during `vite build` in `vite.config.ts` and replaced `taskkill /F` in `Abrir_Orbit_Actions.bat` with a safe `tasklist` check.


## [0.4.0] - 2026-12-20

### Added
- Lightweight local-first `OrbitErrorBoundary` (`src/components/OrbitErrorBoundary.tsx`) wrapping both overlay and settings runtimes (zero telemetry, zero external CSS/deps, bilingual recovery UI) + unit test `tests/errorBoundary.test.ts` (`85/85 PASS`).
- Live `orbit://dial-wheel` consumer in `RadialOverlayRuntime` using `stepDialValue` with an ephemeral `aria-live="polite"` readout pill.
- Enabled `node scripts/check-windows-icons.mjs` verification on every PR inside `Windows CI` (`.github/workflows/ci.yml`).

## [0.3.0] - 2026-12-20

### Added
- Native **Orbit Dial** `WM_MOUSEWHEEL` interception (`src-tauri/src/mouse_hold.rs`, `src-tauri/src/lib.rs`) strictly gated by `should_intercept_wheel(overlay_active, wheel_enabled, suspended)`, emitting `orbit://dial-wheel` and syncing via `set_dial_wheel_enabled` / `OrbitDialTab.tsx`.
- External JSON i18n catalogs (`src/locales/pt-BR.json`, `src/locales/en-US.json`) wired via `SUPPORTED_LANGUAGES` / `TRANSLATION_CATALOGS`, recursive key-parity test in `tests/i18nAndTabs.test.ts` (`84/84 PASS`), and translation contributor guide in `CONTRIBUTING.md`.
- 5 real `1280×720` screenshots and animated GIF89a radial demo (`docs/screenshots/orbit-radial-demo.gif`) embedded in `README.md` and `README.pt-BR.md`.

### Changed
- Enabled Rust release optimizations (`[profile.release]` with `lto = "thin"`, `strip = "symbols"`, `codegen-units = 1`): `orbit-actions.exe` reduced by `242 KB` (`9.48 MB`), NSIS installer `2.52 MB`.
- Linked all `30/30` `role="switch"` toggles via `aria-labelledby` across 11 components for full Windows Narrator / NVDA accessibility.

### Fixed
- Eliminated all remaining SonarCloud findings (`main` @ `4535921`): **Quality Gate `OK`**, **Security `0 / A`**, **Reliability `0 / A`**, **Maintainability `0 / A`**.

## [0.2.0] - 2026-12-20

### Added
- Full 5-area Settings Hub workspace (My Rings, Library, Automations, Assistant, Settings) with bilingual `pt-BR`/`en-US` UI, 4/6/8 radial slot geometry scaling, Orbit Quick (`Ctrl+K`), and safe offline prompt tools.
- Functional `115%` / `130%` text scaling (`--text-scale`), unique `id` attributes across all 44 form fields, and `scripts/check-bundle-budget.mjs` enforcing `entryCSS <= 25 KB`.
- CodeRabbit Open Source, SonarCloud (`toliveiralima_orbit-actions`, Security `0 / A`, Quality Gate `OK`), `.github/FUNDING.yml`, and submitted SignPath Foundation application.
- Windows `.msi` (WiX) installer bundling enabled alongside NSIS in `release-draft.yml` now that the version uses numeric SemVer (`0.2.0`).

### Fixed
- Resolved all 7 SonarCloud Security findings (`githubactions:S7630`, `githubactions:S7637` pinned SHAs, and `typescript:S2245` using `crypto.getRandomValues`).
- Passed full `pt-BR` visual audit (`1280×720` and `1366×768`) with `0` console errors/warnings/DevTools issues, including unclipped Appearance live preview, aligned 6 px sliders, high-contrast button/disabled states, singularization, and non-truncated labels.
- Passed live Windows manual checklist (items 1–8 in `docs/TESTING.md`).

## [0.2.0-alpha.2] - 2026-12-17

### Added
- Official Orbit Actions logo, compact Saturn mark, and `toliveiralima.dev` developer wordmark sourced directly from the portfolio with transparent UI and native icon derivatives (`16` to `1024 px` PNG, multi-resolution `.ico`, `.icns`, and matching browser favicons).
- New **Desenvolvedor / Developer** section in Settings with PT-BR/EN language switcher, dynamic app version via Tauri API (`useAppVersion`), and allowlisted native link opening (`open_developer_link`) for official channels.
- Local offline Latin variable fonts **Geist** and **JetBrains Mono** in `public/fonts/` with SIL OFL 1.1 notices in `THIRD_PARTY_NOTICES.md`.
- Regression test suite `tests/branding.test.ts` (transparent corners, favicon/native parity, official link allowlist) and post-build verification script `scripts/check-windows-icons.mjs`.
- Documentation for brand assets and icon regeneration in `docs/BRANDING.md`.

### Changed
- Aligned the default **Lunar** theme palette with the portfolio dark identity (`#000000` canvas, `#121212`/`#1A1A1A` surfaces, `#A78BFA` violet primary, `#C4B5FD` focus) while preserving **Alchemy** gold tokens and radial geometry.
- Updated **About** (`Sobre`), **Onboarding**, **SafeCenter**, and **SettingsShell** to use the official transparent brand artwork and reset scroll position when switching Settings sections.
- Configured NSIS `installerIcon` and `uninstallerIcon` in `src-tauri/tauri.conf.json` to embed the transparent multi-resolution `icon.ico`.

### Fixed
- Added `cargo:rerun-if-changed=icons` in `src-tauri/build.rs` so incremental Rust builds always refresh embedded Windows `.ico` resources when artwork changes.
- Prevented radial preview clipping in **Preferências** across narrow and medium desktop window widths (`preferences-layout`).

## [0.2.0-alpha.1] - 2026-12-07

### Added
- Desktop **Settings** window (`Configurações...` from the system tray, `1120 × 760 px`) with four sections: **Meu anel**, **Ativação**, **Preferências**, and **Sobre**.
- Interactive **Meu anel** radial slot editor (`360 × 360 px` preview + `380 × 380 px` test modal), supporting `4` (`90°`), `6` (`60°`), and `8` (`45°`) orbital positions with non-destructive `slotArchive`, clockwise/counter-clockwise reordering, built-in local SVG icon picker, and sanitized custom icon uploads (PNG, SVG, WebP, JPG, ICO).
- Full action configuration and native Windows execution (`execute_ring_action`) for `open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command` (direct process spawn without shell), `global-search`, and `empty` slots.
- Atomic local configuration persistence in `%APPDATA%\OrbitActions\config.json` (`src-tauri/src/config.rs`) with cross-window synchronization (`orbit://config-updated`) and reset-to-defaults (`reset_config`).
- Configurable activation options: dynamic global keyboard shortcut registration (`update_global_shortcut`), mouse trigger mode (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`), adjustable hold threshold (`120–600 ms`), drag tolerance (`4–32 px`), and cancellation rules (Safe Center, `Esc`, outside click).
- **Preferências** live controls for **Lunar** / **Alchemy**, **Silent**, **Reduzir movimento**, slot labels, radial opacity (`0.1–1.0`), adaptive positioning simulator (`100% / 125% / 150%`), and synchronized Windows autostart (`get_autostart_enabled` / `set_autostart_enabled`).
- Optional 4-step offline **Onboarding** flow and offline frontend unit test runner (`npm test`, 22 tests).
- Dynamic system tray tooltip reflecting the active mouse button and global keyboard shortcut, synchronous backend pre-validation (`validate_ring_action`), Safe Center release cancel protection, and Dependabot + Windows draft-release automation workflows.

### Fixed
- Prevented accidental firing of previously hovered slots when releasing mouse hold inside the `148 px` Safe Center (`RadialMenu.tsx`).
- Surfaced synchronous Rust action validation errors directly inside Safe Center when an action cannot be executed.

### Security
- Enforced strict command sanitization for `custom-command` in both frontend (`actionValidation.ts`) and Rust (`actions.rs`), blocking shell interpreters (`cmd`, `powershell`, `pwsh`, `wscript`, `cscript`, `mshta`) and shell chaining metacharacters (`& | ; > < \` $ ^`) in targets and parameters.
- Enforced explicit `http://` / `https://` / `www.` URL validation, static SVG sanitization, and `512 KB` custom icon bounds in both React and Rust.
- Scoped `src-tauri/capabilities/default.json` strictly to `["radial", "settings"]`.

## [0.1.0-alpha.1] - 2026-12-06

### Added
- Native Windows desktop core built with **Tauri v2**, **Rust**, **React 19**, and **TypeScript**.
- Solid opaque `380 × 380 px` radial overlay menu following the **Saturn Design System** (`148 px` Safe Center, `76 × 76 px` action slots, 45° directional sector wedge feedback, zero `backdrop-blur`, 100% offline assets).
- Right-mouse-button hold activation (`240 ms` threshold, `10 px` drag tolerance) with `SendInput` replay preserving native short right-clicks and right-drags.
- Global keyboard shortcut (`Ctrl + Alt + Space`) and `Orbit Sigil` Windows system tray icon with theme switching (**Lunar**, **Alchemy**, **Silent**).
- Target foreground window (`HWND`) capture and focus restoration before sending keyboard chords.
- Eight native Windows actions in ergonomic clockwise sequence from 12:00: `Copiar`, `Buscar`, `Capturar`, `Nova nota`, `Colar`, `Pasta`, `Desfazer`, and `Abrir link` (with `http(s)` clipboard URL validation).
- Single-instance mutex (`CreateMutexW`) and toggleable per-user Windows startup (`HKCU\...\Run` with silent `--autostart`).
- Bilingual documentation, governance templates, and Windows CI workflow.

### Security
- Enforced Tauri Content Security Policy (`default-src 'self'`, restricted `connect-src ipc:`) in `src-tauri/tauri.conf.json`.
