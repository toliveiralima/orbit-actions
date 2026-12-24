# Third-Party Notices

This document summarizes direct dependencies, notable transitive crates, and asset attribution status for **Saturnus Actio** *(formerly Orbit Actions)*.

## Direct Frontend Dependencies (`package.json` / `package-lock.json`)

| Package | Version | License |
| :--- | :--- | :--- |
| `react` | `19.3.1` | `MIT` |
| `react-dom` | `19.3.1` | `MIT` |
| `@tauri-apps/api` | `2.13.0` | `Apache-2.0 OR MIT` |
| `@tauri-apps/cli` | `2.13.0` | `Apache-2.0 OR MIT` |
| `vite` | `6.4.6` | `MIT` |
| `typescript` | `7.0.2` | `Apache-2.0` |
| `@vitejs/plugin-react` | `4.7.0` | `MIT` |
| `@types/react` | `19.3.3` | `MIT` |
| `@types/react-dom` | `19.3.0` | `MIT` |

## Direct Rust Dependencies (`src-tauri/Cargo.toml` / `Cargo.lock`)

| Crate | Version | License |
| :--- | :--- | :--- |
| `tauri` | `2.13.0` | `Apache-2.0 OR MIT` |
| `tauri-build` | `2.8.0` | `Apache-2.0 OR MIT` |
| `tauri-plugin-global-shortcut` | `2.4.1` | `Apache-2.0 OR MIT` |
| `serde` | `1.0.229` | `MIT OR Apache-2.0` |
| `serde_json` | `1.0.154` | `MIT OR Apache-2.0` |
| `windows-sys` | `0.101.0` | `MIT OR Apache-2.0` |
| `winreg` | `0.56.0` | `MIT` |

## Transitive Rust Dependencies Under Weak Copyleft (`MPL-2.0`)

All transitive Cargo crates resolved in `Cargo.lock` are permissive (`MIT`, `Apache-2.0`, `Unicode-3.0`, `Zlib`, `Unlicense`) except the following `MPL-2.0` crates used internally by `tauri-utils` / HTML parsing (zero `GPL` or `AGPL` dependencies found):

- `cssparser` `0.38.0` (`MPL-2.0`)
- `cssparser-macros` `0.7.1` (`MPL-2.0`)
- `dtoa-short` `0.3.5` (`MPL-2.0`)
- `option-ext` `0.2.0` (`MPL-2.0`)
- `selectors` `0.41.0` (`MPL-2.0`)

*(Plus `r-efi` `5.3.0` / `6.0.0`, dual/tri-licensed `MIT OR Apache-2.0 OR LGPL-2.1-or-later`, used under `Apache-2.0` / `MIT`.)*

## Icons & Fonts

- **Saturnus Actio and developer logos:** 15 original static SVG variants created for Saturnus Actio (`src/assets/brand/saturnus/`), rasterized RGBA icon derivatives (`16`–`1024 px` PNG and multi-resolution `.ico`), plus preserved historical Orbit Actions assets and developer wordmark SVG; see [docs/BRANDING.md](docs/BRANDING.md). Action SVG icons are original inline vectors created specifically for the project.
- **Geist** © 2024 The Geist Project Authors. Latin variable WOFF2 from `@fontsource-variable/geist` 5.3.1. [SIL Open Font License 1.1](public/fonts/geist-LICENSE.txt).
- **JetBrains Mono** © 2020 The JetBrains Mono Project Authors. Latin variable WOFF2 from `@fontsource-variable/jetbrains-mono` 5.3.1. [SIL Open Font License 1.1](public/fonts/jetbrains-mono-LICENSE.txt).

## Design Reference Archives (Local-Only — Purged from `main` History)

- `docs/design/references/Orbit_Actions_Referencias_Stitch.zip`: internal `LEIA-ME.txt` cites external references (NASA, Smithsonian, Opus Templo); purged from the entire `main` Git history (`git filter-branch`), ignored via `.gitignore`, and retained strictly as a local workspace file outside GitHub distribution.
- `docs/design/references/stitch_orbit_actions_interface_design.zip`: Google Stitch HTML/CSS export; purged from the entire `main` Git history (`git filter-branch`), ignored via `.gitignore`, and retained strictly as a local workspace file outside GitHub distribution.
