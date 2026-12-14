# Windows Release & Distribution Guide — Orbit Actions

**Target Version:** `v0.2.0-alpha.1` (Alpha Pre-release)  
**Platform:** Windows 10 (1803+) / Windows 11 (`x86_64` / 64-bit)  
**Versioning:** Semantic Versioning (`0.2.0-alpha.1` — explicitly marked as **alpha**, not stable).

---

## 1. Distribution Artifacts Built Locally

| Artifact | Path | Size | Format |
| :--- | :--- | :--- | :--- |
| Windows NSIS Installer | `src-tauri\target\release\bundle\nsis\Orbit Actions_0.2.0-alpha.1_x64-setup.exe` | `2,265,789` bytes (~2.16 MiB) | NSIS 3.13 setup (`x64`) |
| Standalone Executable | `src-tauri\target\release\orbit-actions.exe` | `10,294,784` bytes (~9.82 MiB) | Windowless Windows GUI (`PE Subsystem = 2`) |
| Checksum Manifest | `src-tauri\target\release\bundle\nsis\SHA256SUMS.txt` | `169` bytes | SHA-256 (`Get-FileHash`) |

### Verified SHA-256 Checksums

```text
99d617a247bc31ddb9ee56ca84bf6ed362d75ecfbcece6fd6a2c4631ec853c02 *Orbit Actions_0.2.0-alpha.1_x64-setup.exe
0300be83917a82652b737782fc4a43f7d7beca751f98764282e0cf24e3202044 *orbit-actions.exe
```

---

## 2. Important Packaging & Signing Notes

- **Unsigned Binaries:** Both `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` and `orbit-actions.exe` return `AuthenticodeSignature.Status = NotSigned`. Windows SmartScreen will show an unrecognized publisher warning on external machines. Users should always verify SHA-256 hashes before executing and **never** disable Windows protections globally.
- **Why `.msi` is Omitted in Alpha:** WiX Toolset / Windows Installer enforces strict numeric `major.minor.patch` product versions and rejects pre-release suffixes (`-alpha.1`). Accordingly, `v0.2.0-alpha.1` uses `--bundles nsis`. `.msi` bundling applies once a release uses a numeric version without pre-release suffixes.
- **WebView2 Dependency:** Tauri v2 relies on the system **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11 and modern Windows 10; the NSIS installer includes Tauri's standard WebView2 check/bootstrapper behavior).

---

## 3. Pre-Publication Validation Checklist (`WinSta0\Default`)

Before publishing a GitHub release (removing draft status), validate interactively on a real Windows desktop session:

- [x] Run `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`/S`) and confirm installation (`%LOCALAPPDATA%\Orbit Actions\orbit-actions.exe`).
- [x] Confirm Start Menu shortcut (`Orbit Actions.lnk`), Win32 `Tauri Window` (`420×420`), `tray_icon_app`, `global_hotkey_app`, and `12` WebView2 processes launch without a console window.
- [ ] Test physical right-hold (`240 ms`), quick right-click, right-drag, `Ctrl + Alt + Space`, and **Configurações...**.
- [ ] Confirm `%APPDATA%\OrbitActions\config.json` persists edits and **Iniciar com o Windows** toggles `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`.
- [x] Confirm clean uninstall via `uninstall.exe /S` (removes app folder, Start Menu shortcut, and Uninstall registry entry).

---

## 4. Prerelease Status & Release Automation

`v0.2.0-alpha.1` is published on GitHub as a **Prerelease** (`alpha`, `isDraft: false`, `isPrerelease: true`) at `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.1` after automated checks and live NSIS install/launch/uninstall verification passed. A reproducible GitHub Actions workflow (`.github/workflows/release-draft.yml`) is also configured to build NSIS bundles and attach `SHA256SUMS.txt` for future tagged draft releases.

Commands used to stage and publish the prerelease:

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
