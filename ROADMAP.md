# Roadmap

## Released (`v0.2.0`)

- Native radial menu (`380 × 380 px` solid disc, `148 px` Safe Center, adaptive `4/6/8` slot geometry) with full keyboard navigation (`Arrows`, `Home`, `End`, `1–8`, `Esc`) and non-destructive `slotArchive`.
- Unified 5-area Settings Hub (**My Rings**, **Library**, **Automations**, **Assistant**, **Settings** with 13 sub-sections) opened on demand from the system tray, plus **Saturnus Quick (`Ctrl + K`)**.
- Bilingual UI (`pt-BR` / `en-US`), 5 themes (**Lunar**, **Alchemy**, **Light**, **System**, **High contrast**), functional `100% / 115% / 130%` text scaling, bundled offline **Geist** & **JetBrains Mono** fonts, and isolated overlay bundle (`entryCSS <= 25 KB`, `totalCSS <= 100 KB`).
- Native Windows integration: windowless GUI release, mouse-only `WH_MOUSE_LL` hook with `SendInput` replay, foreground `HWND` capture/restoration, monitor/edge/DPI clamping, single-instance guard, synchronized `HKCU` autostart, and safe shell-free `custom-command` execution.
- Live Windows manual checklist (`1–8 PASS` in `docs/TESTING.md`), reproducible **NSIS `.exe` + WiX `.msi` + `SHA256SUMS.txt`** release (`v0.2.0`), CodeRabbit automated reviews, and SonarCloud **`Quality Gate: OK` (`0` Security / `0` Reliability / `0` Maintainability)**.
- Free code-signing application submitted to **SignPath Foundation** (awaiting review).

## Completed Cycle (`v0.2.1` — Polish & Consistency)

- Optimized Rust release binary size (`[profile.release]` with `lto = "thin"`, `strip = "symbols"`, `codegen-units = 1`): `orbit-actions.exe` `9,936,384` bytes (`−242 KB`), NSIS `2,641,348` bytes (`−5.4 KB`), recorded in `docs/PERFORMANCE.md`.
- Screen-reader ARIA audit completed: all `30/30` `role="switch"` toggles linked via `aria-labelledby` to their bilingual `.toggle-title` labels (`0` unlabeled switches remaining for Windows Narrator / NVDA).
- Animated radial-menu demo GIF (`docs/screenshots/orbit-radial-demo.gif`, 12 frames, `431.7 KB`) added to `README.md` and `README.pt-BR.md`.

## Released (`v0.3.0`)

- **Saturnus Ring native wheel hook (`WM_MOUSEWHEEL`):** implemented in `src-tauri/src/mouse_hold.rs` + `lib.rs` (`set_dial_wheel_enabled`, `orbit://dial-wheel`), strictly gated by `should_intercept_wheel(overlay_active, wheel_enabled, suspended)` so normal Windows scrolling is never blocked outside the radial menu. *(Contextual active-app detection via `QueryFullProcessImageNameW` / `orbit://active-app` already live.)*
- **External JSON i18n catalogs:** `src/locales/pt-BR.json` and `src/locales/en-US.json` wired into `i18n.ts` (`SUPPORTED_LANGUAGES`, `TRANSLATION_CATALOGS`) with automated recursive key-parity tests in `tests/i18nAndTabs.test.ts` and contributor guidance in `CONTRIBUTING.md`.
- Official `v0.3.0` release published (NSIS `2.52 MB` + MSI `3.51 MB` + `SHA256SUMS.txt`).

## Released (`v0.4.0` — Resilience & v1.0.0 Preparation)

- Local-only `OrbitErrorBoundary` wrapping both overlay and settings runtimes (zero telemetry, bilingual recovery actions) + unit test `tests/errorBoundary.test.ts` (`85/85 PASS`).
- Live `orbit://dial-wheel` consumer in `RadialOverlayRuntime` showing ephemeral Saturnus Ring readout via `stepDialValue`.
- Run `scripts/check-windows-icons.mjs` on every PR in `Windows CI` (previously release-draft only).
- Official `v0.4.0` release published (NSIS `2,643,942` bytes + MSI `3,682,304` bytes + `SHA256SUMS.txt`).

## Pending External

- Integrate automated **SignPath Foundation** code signing in `release-draft.yml` once approved, eliminating SmartScreen unknown-publisher warnings.

## Later Stages (`v1.0.0`)

- Long-running idle memory/latency profiling (`ORBIT-021`) across multi-monitor setups and battery-powered laptops.
- Expanded community governance, contributor templates, and stable long-term release cadence.
