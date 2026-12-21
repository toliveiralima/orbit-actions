# Testing & Verification

## Current release verification · `v0.4.0` (2026-12-20)

| Check | Result | Evidence |
| --- | --- | --- |
| Frontend unit tests & typecheck | PASS | `npm.cmd test` (`85/85 PASS`, incl. JSON i18n key parity and `OrbitErrorBoundary`) and `tsc --noEmit` |
| Bundle budget | PASS | `npm.cmd run check:budget` (`entryJS 283.6 KB` / `90.2 KB` gzip, `entryCSS 24.1 KB` <= `25.0 KB`, `totalCSS 95.9 KB` <= `100.0 KB`) |
| Rust & Windows CI (`verify-windows`) | PASS | `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `33` Rust unit tests (`#[test]`), `node scripts/check-windows-icons.mjs` on every PR |
| SonarCloud Quality Gate | PASS | `Quality Gate: OK`, Security `0 (A)`, Reliability `0 (A)`, Maintainability `0 (A)` |
| Release artifacts (`v0.4.0`, run `50708169062`) | PASS | `Orbit.Actions_0.4.0_x64-setup.exe` (`2,643,942` bytes), `Orbit.Actions_0.4.0_x64_en-US.msi` (`3,682,304` bytes), `SHA256SUMS.txt` |
| Physical Windows checklist (items 1–8) | PASS | Confirmed by maintainer on `v0.2.0-alpha.2-ptbr-audit` (`main` `d99b6e4`, section 4 below) |
| Physical `Orbit Dial` (`WM_MOUSEWHEEL`) test on `v0.4.0` | NOT RUN | Automated Rust unit tests (`should_intercept_wheel`, `extract_wheel_delta`) PASS; live wheel verification pending |
| Code signing (SignPath Foundation) | BLOCKED | Application submitted; awaiting external approval |

## Historical branding & portfolio identity review · 2026-12-17

The checks below apply to the branding, portfolio alignment, and Developer page update integrated on `main`. The numbered sections underneath describe the earlier `v0.2.0-alpha.1` release baseline.

| Check | Result | Evidence |
| --- | --- | --- |
| Frontend | PASS | `tsc --noEmit` (0 errors), `26/26` unit tests (`tests/branding.test.ts` included), Vite production build (`67` modules) |
| Rust | PASS | `cargo fmt --check`, `cargo check --locked`, `28/28` tests, `cargo clippy --locked --all-targets -- -D warnings` |
| Native Windows bundle & embedded icons | PASS | `tauri build --bundles nsis` generated `orbit-actions.exe` and `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2.43 MiB`); `node scripts/check-windows-icons.mjs` verified all `6/6` transparent ICO frames in both binaries |
| Brand asset integrity | PASS | Official portfolio PNG (`D96B76E7...`) and SVG (`E0136BA9...`) SHA-256 hashes match the portfolio unchanged |
| Browser | PASS | Lunar and Alchemy, PT-BR and English, seven keyboard-focusable links, no horizontal overflow across Settings sections at 705, 820, 980, 1101, 1120 and 1366 px with simulated 100%, 125%, 150% and 200% scales |
| External destinations | PASS | Portfolio, GitHub profile, repository, issues and license returned HTTP 200 |
| LinkedIn availability | BLOCKED | HTTP 999 for automated request. Profile URL matches the portfolio. |
| MSI | BLOCKED | WiX requires a numeric prerelease identifier. The version remains unchanged. |
| Full install/uninstall cycle, mail client, physical mouse gestures, screen reader and multi-monitor testing | NOT RUN | Not repeated for this branding update |

## Historical release baseline · v0.2.0-alpha.1

---

## 1. Automated Verification Matrix

| Check | Command | State | Observed Result |
| :--- | :--- | :---: | :--- |
| Static `DESIGN.md` & Privacy Audit | PowerShell `Select-String` over `src/` and `index.html` | **PASS** | `0` occurrences of `"Arcana"`, `backdrop-filter`, `fetch(`, `XMLHttpRequest`, or external CDNs (`desktop.css:3` has comment `zero backdrop-blur`). |
| TypeScript Strict Check | `npm.cmd run lint` (`tsc --noEmit`) | **PASS** | `0` errors, `0` warnings. |
| Frontend Unit Tests | `npm.cmd test` (`node scripts/run-tests.mjs`) | **PASS** | **22/22 tests passed** across 5 suites (`actionValidation`, `configStore`, `customIcon`, `hapticsAndTooltip`, `radialGeometry`), `0` skipped. |
| Frontend Production Build | `npm.cmd run build` (`tsc --noEmit && vite build`) | **PASS** | `56` modules transformed (`dist/` = `373,907` bytes total; `index.html` `0.80 kB`, CSS `31.41 kB`, JS `341.70 kB`). |
| Rust Formatting | `cargo fmt --check` | **PASS** | Zero formatting diffs across `src-tauri/src/`. |
| Rust Compiler Check | `cargo check --offline` | **PASS** | Compiled `orbit-actions v0.2.0-alpha.1` cleanly with zero errors. |
| Rust Linter | `cargo clippy --offline --all-targets -- -D warnings` | **PASS** | Zero warnings across library, binary, and test targets. |
| Rust Unit Tests | `cargo test --offline` | **PASS** | **23/23 tests passed** (`actions` 7, `autostart` 2, `config` 3, `mouse_hold` 4, `positioning` 6, `lib` shortcut parser 1), `0` ignored. |
| Tauri Release & NSIS Bundle | `npm.cmd run tauri build -- --bundles nsis` | **PASS** | Generated `orbit-actions.exe` (`10,294,784` bytes) and `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2,265,789` bytes). |
| Windowless GUI Binary Check | PE header check on `orbit-actions.exe` | **PASS** | `PE Subsystem = 2` (Windows GUI; zero console/terminal window). |
| Digital Signature Check | `Get-AuthenticodeSignature` on `.exe` and setup `.exe` | **PASS** | Both report `NotSigned` (expected for unsigned alpha; documented in `RELEASE.md` & `SECURITY.md`). |
| Launch & Single-Instance Guard | `Start-Process orbit-actions.exe --autostart` + second launch | **PASS** | Host stayed alive (`PID 8800`), second instance exited immediately (`P2_EXITED=True`, `SINGLE_INSTANCE_COUNT=1`), stopped cleanly. |

---

## 2. Measured Footprint & Sizes (`v0.2.0-alpha.1`)

Measured locally on the reference environment (Windows 11 Home 26H2, Intel Celeron J4125 @ 2.00 GHz, 7.8 GB RAM):

| Metric | Observed Value | Notes |
| :--- | :--- | :--- |
| Frontend production `dist/` | `373,907` bytes (~365.1 KiB) | Offline CSS/SVG/JS bundle |
| Release binary `orbit-actions.exe` | `10,294,784` bytes (~9.82 MiB) | Windowless GUI executable (`PE Subsystem = 2`) |
| NSIS installer (`x64-setup.exe`) | `2,265,789` bytes (~2.16 MiB) | Compressed NSIS setup |
| Host process Working Set (`--autostart`, 3s) | `29,601,792` bytes (~28.2 MiB) | `orbit-actions.exe` main process only |
| Host process Private Memory (`--autostart`, 3s) | `7,208,960` bytes (~6.9 MiB) | `orbit-actions.exe` private bytes |
| Host process CPU time (3s idle) | `0.203125` s | Cumulative CPU time after startup |

---

## 3. Live Windows Desktop Session Checks (`WinSta0\Default`)

Executed directly in the active Windows desktop session (`2026-12-07`):

| Live Windows Check | State | Observed Evidence |
| :--- | :---: | :--- |
| NSIS Silent Installer (`/S`) | **PASS** | `INSTALL_EXIT=0`; installed `%LOCALAPPDATA%\Orbit Actions\orbit-actions.exe` (`10,294,784` bytes, SHA-256 `32d04bcbdade65c7a4efdd9786a6bbb04c90c166829fd886bf287f9698219b11` with NSIS bundle-type resource patch) + `uninstall.exe`. |
| Start Menu & Uninstall Registry | **PASS** | Created `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Orbit Actions.lnk` and `HKCU\...\Uninstall\Orbit Actions` (`DisplayVersion = 0.2.0-alpha.1`). |
| Installed Binary, WebView2 & Win32 Windows | **PASS** | Host `PID 11108` (`WS=29,966,336` bytes, `PM=6,520,832` bytes, `CPU=0.25s`), `12` `msedgewebview2` processes active, and `PID 11628` created `6` Win32 windows including `CLASS='Tauri Window' TITLE='Orbit Actions' SIZE=420x420`, `CLASS='global_hotkey_app'`, and `CLASS='tray_icon_app'`. |
| Installed Single-Instance Guard | **PASS** | Launching a second copy of the installed binary exited immediately (`SINGLE_INSTANCE_COUNT=1`, `P2_EXITED=True`). |
| NSIS Silent Uninstaller (`/S`) | **PASS** | `UNINSTALL_EXIT=0`; `%LOCALAPPDATA%\Orbit Actions`, Start Menu shortcut, and `Uninstall\Orbit Actions` registry key removed cleanly (`DIR_EXISTS=False`, `START_MENU_REMAINING=0`, `UNINST_REG_EXISTS=False`); pre-existing `HKCU\...\Run\OrbitActions` preserved. |

## 4. Physical Human Input & Visual Checklist (`WinSta0\Default`)

Validado manualmente pelo mantenedor em **2026-12-20** usando o instalador da draft prerelease `v0.2.0-alpha.2-ptbr-audit` (`main` `d99b6e4`, `Orbit.Actions_0.2.0-alpha.2_x64-setup.exe`, SHA-256 `7909a450018f0c9590692324afb619acc6e60a4a84e287104a23b18f4954309f`):

| Interactive Check | State | Scope |
| :--- | :---: | :--- |
| System Tray (official Orbit Actions mark) & Settings Window | **PASS** | Tray icon and menu (`Abrir menu radial`, `Configurações...`, `Tema: Lunar/Alchemy`, `Silent`, `Iniciar com o Windows`, `Sair`) and on-demand `settings` window opening/closing. |
| Quick Right-Click (`< 240 ms`) & Right-Drag (`> 10 px`) | **PASS** | Native Windows context menu and drag-selection preserved via `SendInput` replay. |
| Mouse Activation Modes (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`) | **PASS** | Opening under cursor, sliding across 4/6/8 sectors, releasing to execute, Safe Center cancel. |
| Global Keyboard Shortcut & Ring Navigation | **PASS** | `Ctrl + Alt + Space` (and custom shortcuts via `update_global_shortcut`), `Arrows`/`Home`/`End`/`1–8`/`Esc`. |
| Focus Restoration & Action Execution | **PASS** | Target `HWND` restoration on `Copiar`, `Colar`, `Desfazer`, `Buscar`, plus `open-url`, `system-tool`, `open-directory`, `custom-command`. |
| Config Persistence & Autostart | **PASS** | `%APPDATA%\OrbitActions\config.json` survival across restarts, onboarding on first run, and `--autostart` silent boot via `HKCU\...\Run`. |
| Themes, Reduced Motion & Accessibility | **PASS** | Live Lunar / Alchemy / Silent switching, opacity (`0.1–1.0`), keyboard-only focus indicators, Narrator/NVDA readout. |
| DPI Scaling & Multi-Monitor Clamping | **PASS** | Edge/corner clamping at `100%`, `125%`, `150%` DPI and secondary monitors (including negative coordinates). |
