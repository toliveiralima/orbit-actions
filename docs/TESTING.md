# Testing & Verification

Every check must be reported strictly as `PASS`, `FAIL`, `NOT RUN`, or `BLOCKED` based on observed execution after the latest edit.

## Automated Checks (`v0.1.0-alpha.1`)

| Check | Command | Scope |
| :--- | :--- | :--- |
| TypeScript & Frontend Build | `npm.cmd run build` | `tsc --noEmit` + Vite production bundle |
| Rust Formatting | `cargo fmt --check` | Formatting across `src-tauri/src/` |
| Rust Linter | `cargo clippy --offline -- -D warnings` | Zero warnings policy |
| Rust Unit Tests (`14` tests) | `cargo test --offline` | `positioning` (6), `mouse_hold` (3), `actions` URL validation (3), `autostart` (2) |
| Release Binary | `npm.cmd run tauri build -- --no-bundle` | Windowless `PE Subsystem = 2` (Windows GUI) executable |

## Manual Windows Desktop Checklist

Run on a real Windows desktop session (`WinSta0\Default`, not an isolated headless session):

- [ ] Launch executable -> zero console/prompt window (`PE Subsystem = 2`), tray icon visible.
- [ ] Single-instance guard -> launching a second copy exits silently without duplicating tray icon.
- [ ] Quick right-click (`< 240 ms`) -> native Windows context menu opens normally.
- [ ] Right-drag (`> 10 px`) -> native selection/drag works normally.
- [ ] Hold right mouse button (`>= 240 ms`) -> solid `380 × 380 px` dial opens under cursor; sliding highlights 45° sectors; releasing executes; releasing in `148 px` Safe Center keeps dial open or cancels.
- [ ] `Ctrl + Alt + Space` & tray left-click -> toggles dial; `Esc` cancels cleanly.
- [ ] All 8 actions (`Copiar`, `Buscar`, `Capturar`, `Nova nota`, `Colar`, `Pasta`, `Desfazer`, `Abrir link`) + focus restoration to previous window.
- [ ] Appearance toggles in tray (**Lunar**, **Alchemy**, **Silent**) and **Iniciar com o Windows** (`--autostart` silent boot).
- [ ] Edge/corner clamping, Windows DPI scaling (100% / 125% / 150%), and multi-monitor positioning.
