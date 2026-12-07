# Testing & Verification

Every check is reported strictly as `PASS`, `FAIL`, `NOT RUN`, or `BLOCKED` based on observed execution after the latest code edit on branch `feat/post-pub-evolution` (`v0.2.0-alpha.1`).

---

## 1. Automated Verification Matrix

| Check | Command | State | Observed Result |
| :--- | :--- | :---: | :--- |
| Static `DESIGN.md` & Privacy Audit | PowerShell `Select-String` over `src/` and `index.html` | **PASS** | `0` occurrences of `"Arcana"`, `backdrop-filter`, `fetch(`, `XMLHttpRequest`, or external CDNs (`desktop.css:3` has comment `zero backdrop-blur`). |
| TypeScript Strict Check | `npm.cmd run lint` (`tsc --noEmit`) | **PASS** | `0` errors, `0` warnings. |
| Frontend Unit Tests | `npm.cmd test` (`node scripts/run-tests.mjs`) | **PASS** | **22/22 tests passed** across 5 suites (`actionValidation`, `configStore`, `customIcon`, `hapticsAndTooltip`, `radialGeometry`), `0` skipped. |
| Frontend Production Build | `npm.cmd run build` (`tsc --noEmit && vite build`) | **PASS** | `56` modules transformed (`dist/` = `372,262` bytes total; `index.html` `0.80 kB`, CSS `31.41 kB`, JS `340.05 kB`). |
| Rust Formatting | `cargo fmt --check` | **PASS** | Zero formatting diffs across `src-tauri/src/`. |
| Rust Compiler Check | `cargo check --offline` | **PASS** | Compiled `orbit-actions v0.2.0-alpha.1` cleanly with zero errors. |
| Rust Linter | `cargo clippy --offline --all-targets -- -D warnings` | **PASS** | Zero warnings across library, binary, and test targets. |
| Rust Unit Tests | `cargo test --offline` | **PASS** | **22/22 tests passed** (`actions` 6, `autostart` 2, `config` 3, `mouse_hold` 4, `positioning` 6, `lib` shortcut parser 1), `0` ignored. |
| Tauri Release & NSIS Bundle | `npm.cmd run tauri build -- --bundles nsis` | **PASS** | Generated `orbit-actions.exe` (`10,291,200` bytes) and `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2,266,606` bytes). |
| Windowless GUI Binary Check | PE header check on `orbit-actions.exe` | **PASS** | `PE Subsystem = 2` (Windows GUI; zero console/terminal window). |
| Digital Signature Check | `Get-AuthenticodeSignature` on `.exe` and setup `.exe` | **PASS** | Both report `NotSigned` (expected for unsigned alpha; documented in `RELEASE.md` & `SECURITY.md`). |
| Launch & Single-Instance Guard | `Start-Process orbit-actions.exe --autostart` + second launch | **PASS** | Host stayed alive (`PID 14772`), second instance exited immediately (`P2_EXITED=True`, `SINGLE_INSTANCE_COUNT=1`), stopped cleanly. |

---

## 2. Measured Footprint & Sizes (`v0.2.0-alpha.1`)

Measured locally on the reference environment (Windows 11 Home 26H2, Intel Celeron J4125 @ 2.00 GHz, 7.8 GB RAM):

| Metric | Observed Value | Notes |
| :--- | :--- | :--- |
| Frontend production `dist/` | `372,262` bytes (~363.5 KiB) | Offline CSS/SVG/JS bundle |
| Release binary `orbit-actions.exe` | `10,291,200` bytes (~9.81 MiB) | Windowless GUI executable (`PE Subsystem = 2`) |
| NSIS installer (`x64-setup.exe`) | `2,266,606` bytes (~2.16 MiB) | Compressed NSIS setup |
| Host process Working Set (`--autostart`, 3s) | `31,551,488` bytes (~30.1 MiB) | `orbit-actions.exe` main process only |
| Host process Private Memory (`--autostart`, 3s) | `6,643,712` bytes (~6.3 MiB) | `orbit-actions.exe` private bytes |
| Host process CPU time (3s idle) | `0.296875` s | Cumulative CPU time after startup |

---

## 3. Manual Windows Desktop Checklist (`WinSta0\Default`)

Commands started by the agent run in an isolated session (`WinSta0\exebox-*`) without interactive desktop visibility or real mouse/display input. The checks below remain **`NOT RUN`** until verified interactively in the user's Windows desktop session (`WinSta0\Default`):

| Interactive Check | State | Scope |
| :--- | :---: | :--- |
| NSIS Installer & Uninstaller | **NOT RUN** | Install via `Orbit Actions_0.2.0-alpha.1_x64-setup.exe`, verify Start Menu shortcut, WebView2 launch, and clean uninstall via Installed Apps. |
| System Tray (`Orbit Sigil`) & Settings Window | **NOT RUN** | Tray menu (`Abrir menu radial`, `Configurações...`, `Tema: Lunar/Alchemy`, `Silent`, `Iniciar com o Windows`, `Sair`) and on-demand `settings` window opening/closing. |
| Quick Right-Click (`< 240 ms`) & Right-Drag (`> 10 px`) | **NOT RUN** | Native Windows context menu and drag-selection preserved via `SendInput` replay. |
| Mouse Activation Modes (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`) | **NOT RUN** | Opening under cursor, sliding across 4/6/8 sectors, releasing to execute, Safe Center cancel. |
| Global Keyboard Shortcut & Ring Navigation | **NOT RUN** | `Ctrl + Alt + Space` (and custom shortcuts via `update_global_shortcut`), `Arrows`/`Home`/`End`/`1–8`/`Esc`. |
| Focus Restoration & Action Execution | **NOT RUN** | Target `HWND` restoration on `Copiar`, `Colar`, `Desfazer`, `Buscar`, plus `open-url`, `system-tool`, `open-directory`, `custom-command`. |
| Config Persistence & Autostart | **NOT RUN** | `%APPDATA%\OrbitActions\config.json` survival across restarts, onboarding on first run, and `--autostart` silent boot via `HKCU\...\Run`. |
| Themes, Reduced Motion & Accessibility | **NOT RUN** | Live Lunar / Alchemy / Silent switching, opacity (`0.1–1.0`), keyboard-only focus indicators, Narrator/NVDA readout. |
| DPI Scaling & Multi-Monitor Clamping | **NOT RUN** | Edge/corner clamping at `100%`, `125%`, `150%` DPI and secondary monitors (including negative coordinates). |
