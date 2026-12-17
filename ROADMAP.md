# Roadmap

## Current Version (`v0.2.0-alpha.2`)

- Native radial menu (`380 × 380 px` solid disc, `148 px` Safe Center, `76 × 76 px` slots) with full keyboard navigation (`Arrows`, `Home`, `End`, `1–8`, `Esc`).
- Layout variations for `4` (`90°`), `6` (`60°`), and `8` (`45°`) orbital positions with non-destructive `slotArchive`.
- Desktop **Settings** window (`Meu anel`, `Ativação`, `Preferências`, `Sobre`, `Desenvolvedor / Developer`) opened on demand from the system tray.
- Custom action types (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`, `empty`), built-in SVG icon picker, and sanitized local custom icon uploads.
- Atomic local configuration persistence (`%APPDATA%\OrbitActions\config.json`) and reset-to-defaults.
- Configurable activation: global keyboard shortcut (`Ctrl + Alt + Space` default), mouse trigger (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`), adjustable hold threshold (`120–600 ms`), drag tolerance (`4–32 px`), and cancellation rules.
- Live appearance preferences (**Lunar** black & violet aligned with portfolio, **Alchemy** gold, **Silent**, **Reduzir movimento**, slot labels, radial opacity `0.1–1.0`), bundled offline **Geist** and **JetBrains Mono** fonts, and optional 4-step offline onboarding.
- Windows integration: windowless GUI release, foreground `HWND` capture/restoration, monitor/edge/DPI clamping, single-instance guard, transparent system tray & executable icons, synchronized HKCU autostart, and NSIS Windows installer.

## Next Milestones (`v0.2.x` / Beta Preparation)

- Interactive live-desktop validation across multi-monitor setups and `100% / 125% / 150%` DPI scaling.
- Full UI internationalization (`en-US` alongside `pt-BR` and community translations).
- Accessibility audit with keyboard-only workflows and Windows Narrator / NVDA screen readers.
- Free open-source Windows code-signing integration (e.g., SignPath Foundation after meeting release history requirements) to eliminate SmartScreen unknown-publisher warnings.

## Later Stages (`v1.0.0`)

- Stable numeric SemVer builds enabling Windows Installer (`.msi`) generation alongside NSIS.
- Performance and memory profiling across long-running idle sessions.
- Expanded community governance and contributor workflows.
