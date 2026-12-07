# Windows Release & Distribution Guide — Orbit Actions

**Target Version:** `v0.2.0-alpha.1` (Alpha Pre-release)  
**Platform:** Windows 10 (1803+) / Windows 11 (`x86_64` / 64-bit)  
**Versioning:** Semantic Versioning (`0.2.0-alpha.1` — explicitly marked as **alpha**, not stable).

---

## 1. Distribution Artifacts Built Locally

| Artifact | Path | Size | Format |
| :--- | :--- | :--- | :--- |
| Windows NSIS Installer | `src-tauri\target\release\bundle\nsis\Orbit Actions_0.2.0-alpha.1_x64-setup.exe` | `2,266,606` bytes (~2.16 MiB) | NSIS 3.13 setup (`x64`) |
| Standalone Executable | `src-tauri\target\release\orbit-actions.exe` | `10,291,200` bytes (~9.81 MiB) | Windowless Windows GUI (`PE Subsystem = 2`) |
| Checksum Manifest | `src-tauri\target\release\bundle\nsis\SHA256SUMS.txt` | `169` bytes | SHA-256 (`Get-FileHash`) |

### Verified SHA-256 Checksums

```text
79c6094b0417f777c6d78f3a49aa742439b777d247fe3c3edc235d59948bb265 *Orbit Actions_0.2.0-alpha.1_x64-setup.exe
aabe8668ea529407ed0e4a7981ef724cac3d5683485f055df7bcf29d930f1c23 *orbit-actions.exe
```

---

## 2. Important Packaging & Signing Notes

- **Unsigned Binaries:** Both `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` and `orbit-actions.exe` return `AuthenticodeSignature.Status = NotSigned`. Windows SmartScreen will show an unrecognized publisher warning on external machines. Users should always verify SHA-256 hashes before executing and **never** disable Windows protections globally.
- **Why `.msi` is Omitted in Alpha:** WiX Toolset / Windows Installer enforces strict numeric `major.minor.patch` product versions and rejects pre-release suffixes (`-alpha.1`). Accordingly, `v0.2.0-alpha.1` uses `--bundles nsis`. `.msi` bundling applies once a release uses a numeric version without pre-release suffixes.
- **WebView2 Dependency:** Tauri v2 relies on the system **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11 and modern Windows 10; the NSIS installer includes Tauri's standard WebView2 check/bootstrapper behavior).

---

## 3. Pre-Publication Validation Checklist (`WinSta0\Default`)

Before publishing a GitHub release (removing draft status), validate interactively on a real Windows desktop session:

- [ ] Run `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` and complete installation.
- [ ] Confirm Start Menu shortcut and tray icon (`Orbit Sigil`) launch without a console window.
- [ ] Test right-hold (`240 ms`), quick right-click, right-drag, `Ctrl + Alt + Space`, and **Configurações...**.
- [ ] Confirm `%APPDATA%\OrbitActions\config.json` persists edits and **Iniciar com o Windows** toggles `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`.
- [ ] Disable **Iniciar com o Windows**, quit via tray (**Sair**), and confirm clean uninstall via Windows **Installed Apps**.

---

## 4. Draft Pre-Release Status & Authorized Publication Command

Per project rules, **no remote release was created or published automatically** for `v0.2.0-alpha.1` (the previous `v0.1.0-alpha.1` draft prerelease remains untouched on GitHub).

After merging `feat/post-pub-evolution` into `main` and completing the interactive Windows checklist above, a draft pre-release can be created with explicit maintainer authorization:

```powershell
gh release create v0.2.0-alpha.1 `
  "src-tauri\target\release\bundle\nsis\Orbit Actions_0.2.0-alpha.1_x64-setup.exe" `
  "src-tauri\target\release\bundle\nsis\SHA256SUMS.txt" `
  --repo toliveiralima/orbit-actions `
  --draft `
  --prerelease `
  --title "Orbit Actions v0.2.0-alpha.1 (Windows Alpha)" `
  --notes-file CHANGELOG.md
```
