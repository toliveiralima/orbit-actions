# Windows Release & Distribution Guide — Orbit Actions

**Target Version:** `v0.2.0-alpha.2` (Alpha Pre-release)
**Platform:** Windows 10 (1803+) / Windows 11 (`x86_64` / 64-bit)
**Versioning:** Semantic Versioning (`0.2.0-alpha.2` — explicitly marked as **alpha**, not stable).

---

## 1. Distribution Artifacts Built Locally

| Artifact | Path | Size | Format |
| :--- | :--- | :--- | :--- |
| Windows NSIS Installer | `src-tauri\target\release\bundle\nsis\Orbit Actions_0.2.0-alpha.2_x64-setup.exe` | `2,560,859` bytes (~2.44 MiB) | NSIS 3.13 setup (`x64`) |
| Standalone Executable | `src-tauri\target\release\orbit-actions.exe` | `10,551,808` bytes (~10.06 MiB) | Windowless Windows GUI (`PE Subsystem = 2`) |
| Checksum Manifest | `src-tauri\target\release\bundle\nsis\SHA256SUMS.txt` | `169` bytes | SHA-256 (`Get-FileHash`) |

### Verified SHA-256 Checksums (Local Build)

```text
733c32f1d1e8afa71f1bd4960d11bbf58b921f12e2acb747d7dc88ae991efea4 *Orbit Actions_0.2.0-alpha.2_x64-setup.exe
2eb514670f8f77f6aaac157d8d9b8db4579565a3e701f0e387e40b7618c04c3c *orbit-actions.exe
```

*(Note: GitHub Actions draft prerelease artifacts built cleanly on `windows-latest` generate their own matching `SHA256SUMS.txt` attached to the release.)*

---

## 2. Important Packaging & Signing Notes

- **Unsigned Binaries:** Both `Orbit Actions_0.2.0-alpha.2_x64-setup.exe` and `orbit-actions.exe` return `AuthenticodeSignature.Status = NotSigned`. Windows SmartScreen will show an unrecognized publisher warning on external machines. Users should always verify SHA-256 hashes before executing and **never** disable Windows protections globally.
- **Why `.msi` is Omitted in Alpha:** WiX Toolset / Windows Installer enforces strict numeric `major.minor.patch` product versions and rejects pre-release suffixes (`-alpha.2`). Accordingly, `v0.2.0-alpha.2` uses `--bundles nsis`. `.msi` bundling applies once a release uses a numeric version without pre-release suffixes.
- **WebView2 Dependency:** Tauri v2 relies on the system **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11 and modern Windows 10; the NSIS installer includes Tauri's standard WebView2 check/bootstrapper behavior).

---

## 3. Pre-Publication Validation Checklist (`WinSta0\Default`)

Before publishing a GitHub release (removing draft status), validate interactively on a real Windows desktop session:

- [ ] Run `Orbit Actions_0.2.0-alpha.2_x64-setup.exe` (`/S`) and confirm installation (`%LOCALAPPDATA%\Orbit Actions\orbit-actions.exe`).
- [ ] Confirm Start Menu shortcut (`Orbit Actions.lnk`), transparent tray/executable icons, Win32 `Tauri Window` (`420×420`), `tray_icon_app`, `global_hotkey_app`, and WebView2 processes launch without a console window.
- [ ] Test physical right-hold (`240 ms`), quick right-click, right-drag, `Ctrl + Alt + Space`, and **Configurações...** (including **Desenvolvedor / Developer** PT-BR/EN links).
- [ ] Confirm `%APPDATA%\OrbitActions\config.json` persists edits and **Iniciar com o Windows** toggles `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`.
- [ ] Confirm clean uninstall via `uninstall.exe /S` (removes app folder, Start Menu shortcut, and Uninstall registry entry).

---

## 4. Prerelease Status & Release Automation

`v0.2.0-alpha.2` is published on GitHub as a **Prerelease** (`alpha`, `isDraft: false`, `isPrerelease: true`) at `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.2` (built reproducibly via `.github/workflows/release-draft.yml`, run `50012108411`, `Orbit.Actions_0.2.0-alpha.2_x64-setup.exe` `2,554,306` bytes, SHA-256 `4d28db96e2a3de060e444f58cd4c0fcc50f9da764c90bfb17a9d659b7aa2712e`, with `SHA256SUMS.txt` attached). `v0.2.0-alpha.1` remains available as the prior prerelease.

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
