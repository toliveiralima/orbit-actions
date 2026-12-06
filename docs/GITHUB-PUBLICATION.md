# GitHub Publication Report — Orbit Actions

**Generated:** 2026-12-06  
**Target Repository:** `https://github.com/toliveiralima/orbit-actions`  
**Owner / Maintainer:** Thiago Oliveira Lima (`toliveiralima`)

---

## 1. Status Overview

| Area | Classification | Verified Details |
| :--- | :--- | :--- |
| **Target Repository URL** | `BLOCKED` | `https://github.com/toliveiralima/orbit-actions` (not yet created or reachable publicly; `gh` CLI is not installed) |
| **Owner & Local Identity** | `PARTIAL` | `git config --local user.name` set to `Thiago Oliveira Lima`; verified/noreply e-mail for `toliveiralima` still pending before 1st push |
| **Visibility** | `BLOCKED` | Local-only right now; pending private initial push, CI verification, license approval, and redistribution review before public exposure |
| **Branch** | `COMPLETED` | `main` (history preserved; backup branch `backup/pre-github-publication` created at `d99d701`) |
| **Remote** | `BLOCKED` | No `origin` remote configured yet |
| **Published Commit** | `BLOCKED` | Not pushed yet (all commits local on `main`) |
| **License** | `PARTIAL` | Full npm & Cargo dependency audit completed (`Apache-2.0` recommended and compatible; 0 GPL/AGPL; 5 transitive `MPL-2.0` crates documented in `THIRD_PARTY_NOTICES.md`). `LICENSE` / `NOTICE` creation awaits final owner approval |
| **Version** | `COMPLETED` | Synchronized as `0.1.0-alpha.1` in `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, and `CHANGELOG.md` |
| **Tags** | `NOT APPLICABLE` | No `v0.1.0-alpha.1` tag created yet (reserved for authorized release commit) |
| **Automated Tests & Build** | `PASS` | `npm.cmd run build` (`PASS`), `cargo fmt --check` (`PASS`), `cargo test --offline` (`14/14 PASS`), `cargo clippy --offline -- -D warnings` (`PASS`), `npm.cmd run tauri build -- --no-bundle` (`PASS`) |
| **Live Windows Desktop Test** | `NOT RUN` | Interactive desktop behavior (`WinSta0\Default`) requires live execution by the maintainer after this rebuild |
| **CI (GitHub Actions)** | `PARTIAL` | `.github/workflows/ci.yml` configured (Windows-only, free tier, `contents: read`); awaiting first push to execute on GitHub |
| **Windows Release / Installers** | `PARTIAL` | Unsigned windowless GUI binary built (`9,826,304` bytes, `PE Subsystem = 2`); NSIS/MSI installer bundle & GitHub draft prerelease pending CI/push |
| **Checksums** | `COMPLETED` | Backup (`d99d701`) and current (`v0.1.0-alpha.1`) SHA-256 recorded below |
| **Security & Privacy Audit** | `COMPLETED` | `0` secrets/tokens/keys in working tree or Git history; CSP enforced; private path & old handle cleaned in working tree; 2 reference ZIPs in prior commits (`9c47732`, `21854e6`) flagged prior to public visibility |
| **International Documentation** | `COMPLETED` | `README.md`, `README.pt-BR.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, `THIRD_PARTY_NOTICES.md`, `docs/*`, and `.github/` templates |

---

## 2. Verifiable Artifacts & Checksums

- **Pre-publication Backup (`d99d701`):**
  - Git branch: `backup/pre-github-publication` at commit `d99d701`
  - External backup binary: `orbit-actions.exe` (`9,823,744` bytes)
  - `SHA-256`: `92FB109F9D76413C7666A9358D35187D1D5991CA6CE63450B89DF7037FDF3139`
- **Current Build (`v0.1.0-alpha.1`):**
  - Binary path: `src-tauri/target/release/orbit-actions.exe` (`9,826,304` bytes, `PE Subsystem = 2` Windows GUI, unsigned)
  - `SHA-256`: `E11D1B9018D1610FC471916BE10C1B8D91B969A47510A2C5853E30DFACB74612`

---

## 3. Exact Blockers Requiring Maintainer Action

1. **Final OSI License Approval:** confirm `Apache-2.0` (recommended) to generate `LICENSE`, `NOTICE`, and SPDX headers.
2. **Redistribution Decision for Tracked Reference ZIPs:** `docs/design/references/Orbit_Actions_Referencias_Stitch.zip` (cites NASA, Smithsonian, Opus Templo) and `docs/design/references/stitch_orbit_actions_interface_design.zip` exist in commits `9c47732` and `21854e6`. Decide whether to untrack them (`git rm --cached`) and keep the repository private until history/rights are resolved, or confirm redistribution rights.
3. **GitHub CLI (`gh`) & Authentication (`toliveiralima`):** authorize `winget install GitHub.cli`, complete `gh auth login`, and confirm the verified/noreply e-mail for `toliveiralima`.
4. **Private Push & Public Visibility Approval:** approve creating `toliveiralima/orbit-actions` as `--private`, running the first push + CI check, and separately approving switching visibility to `--public` and publishing any Windows installer prerelease.

---

## 4. Next Steps

1. Receive maintainer approvals on the 4 items above.
2. Create `LICENSE` + `NOTICE`, install/authenticate `gh`, configure `user.email`, and push `main` to `toliveiralima/orbit-actions` (`--private`).
3. Verify `Windows CI` green on GitHub Actions, generate NSIS/MSI installer artifacts + `SHA256SUMS.txt` (`v0.1.0-alpha.1` draft prerelease), and switch repository visibility to `--public` once confirmed.
