# Third-Party Notices

This document summarizes direct dependencies, notable transitive crates, and asset attribution status for **Orbit Actions**.

## Direct Frontend Dependencies (`package.json` / `package-lock.json`)

| Package | Version | License |
| :--- | :--- | :--- |
| `react` | `19.3.1` | `MIT` |
| `react-dom` | `19.3.1` | `MIT` |
| `@tauri-apps/api` | `2.13.0` | `Apache-2.0 OR MIT` |
| `@tauri-apps/cli` | `2.13.0` | `Apache-2.0 OR MIT` |
| `vite` | `6.4.6` | `MIT` |
| `typescript` | `5.9.3` | `Apache-2.0` |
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
| `windows-sys` | `0.61.2` | `MIT OR Apache-2.0` |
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

- **Orbit Sigil & Action SVG Icons:** original inline vector SVGs created specifically for Orbit Actions.
- **Fonts:** CSS references `"Inter", "Segoe UI", system-ui` (no bundled third-party font binaries are currently distributed in the repository).

## Design Reference Archives (Untracked from `main` — Kept Private Pending History Review)

- `docs/design/references/Orbit_Actions_Referencias_Stitch.zip`: internal `LEIA-ME.txt` cites three external references (NASA, Smithsonian, Opus Templo) whose redistribution rights were not confirmed; untracked from `main` via `git rm --cached` and ignored via `.gitignore`.
- `docs/design/references/stitch_orbit_actions_interface_design.zip`: Google Stitch HTML/CSS export; untracked from `main` via `git rm --cached` and ignored via `.gitignore`.
- Both archives remain only in earlier private commits (`9c47732` and `21854e6`); keep the GitHub repository private until history/redistribution treatment is finalized.
