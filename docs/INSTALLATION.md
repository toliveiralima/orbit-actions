# Installation Guide (Windows)

## System Requirements

- **OS:** Windows 10 (version 1803+) or Windows 11 (64-bit).
- **Runtime:** Microsoft Edge WebView2 Runtime (pre-installed on Windows 11 and modern Windows 10; available from Microsoft if missing).

## Option 1: Build From Source

See [docs/DEVELOPMENT.md](DEVELOPMENT.md) for prerequisites (Node.js, Rust toolchain, Visual Studio 2022 C++ Build Tools).

```powershell
npm.cmd install
npm.cmd run tauri build -- --no-bundle
```

The windowless release binary is generated at:
`src-tauri\target\release\orbit-actions.exe`

## Option 2: Pre-release Binary (When Published)

1. Download the release archive or installer from GitHub Releases.
2. Verify the SHA-256 hash against the published `SHA256SUMS.txt`:
   ```powershell
   Get-FileHash .\orbit-actions.exe -Algorithm SHA256
   ```
3. **Unsigned Alpha Notice (Windows SmartScreen):** current alpha builds do not have a commercial code-signing certificate. Windows SmartScreen may show an unrecognized publisher warning on first run. Do **not** disable Windows security protections globally.

## Usage & Autostart

- **Hold Right Mouse Button (`>= 240 ms`):** opens the radial menu centered under the cursor. Slide to an action and release (or release in the center and click). Quick right-clicks and right-drags work normally.
- **Keyboard Shortcut:** `Ctrl + Alt + Space`.
- **System Tray (`Orbit Sigil`):** switch between **Lunar**, **Alchemy**, and **Silent**, toggle **Iniciar com o Windows**, or **Sair**.
- **Uninstall / Clean Removal:** disable **Iniciar com o Windows** in the tray menu (removes `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`), click **Sair**, and delete the executable/folder.
