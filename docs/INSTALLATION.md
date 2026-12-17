# Installation Guide (Windows)

## System Requirements

- **OS:** Windows 10 (version 1803+) or Windows 11 (64-bit).
- **Runtime:** Microsoft Edge WebView2 Runtime (pre-installed on Windows 11 and modern Windows 10; available from Microsoft if missing).

## Option 1: Install via Windows NSIS Setup (Pre-release)

1. Download `Orbit.Actions_0.2.0-alpha.2_x64-setup.exe` and `SHA256SUMS.txt` from [the v0.2.0-alpha.2 release](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.2).
2. Verify the SHA-256 checksum in PowerShell before running:
   ```powershell
   Get-FileHash ".\Orbit.Actions_0.2.0-alpha.2_x64-setup.exe" -Algorithm SHA256
   ```
   Compare the hash with the installer entry in `SHA256SUMS.txt`. GitHub may replace spaces in the original file name with dots. If the hashes differ, stop and do not run the installer.
3. **Unsigned Alpha Notice (Windows SmartScreen):** alpha builds do not currently carry a commercial or foundation code-signing certificate. Windows SmartScreen may display an unrecognized publisher warning on first run. Do **not** disable Windows security protections globally.
4. Follow the installer wizard. Orbit Actions installs without requiring administrator privileges for per-user operation.

## Option 2: Build From Source

See [docs/DEVELOPMENT.md](DEVELOPMENT.md) for prerequisites (Node.js, Rust toolchain, Visual Studio 2022 C++ Build Tools).

```powershell
npm.cmd install
npm.cmd test
npm.cmd run tauri build -- --bundles nsis
```

Outputs:
- Standalone windowless GUI executable: `src-tauri\target\release\orbit-actions.exe`
- Windows NSIS installer: `src-tauri\target\release\bundle\nsis\Orbit Actions_0.2.0-alpha.2_x64-setup.exe`

*(Note: `.msi` bundling via WiX is omitted on `-alpha.x` pre-releases because Windows Installer requires numeric `major.minor.patch` product versions without pre-release suffixes.)*

## Usage, Settings & Autostart

- **Mouse Activation (Default):** Hold the right mouse button (`>= 240 ms`) to open the radial menu centered under the cursor, glide to an action, and release (or release in the Safe Center and click). Quick right-clicks and right-drags work normally. Configurable in **Ativação** (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`, `120–600 ms`).
- **Keyboard Shortcut:** `Ctrl + Alt + Space` (customizable in **Ativação**).
- **System Tray (official Orbit Actions mark):** Open radial menu, open **Configurações...** (`Meu anel`, `Ativação`, `Preferências`, `Sobre`, `Desenvolvedor`), switch between **Lunar**, **Alchemy**, and **Silent**, toggle **Iniciar com o Windows**, or **Sair**.
- **Local Configuration File:** `%APPDATA%\OrbitActions\config.json`.
- **Uninstall / Clean Removal:**
  1. Disable **Iniciar com o Windows** in Settings or the tray menu (removes `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`) and click **Sair**.
  2. If installed via NSIS, uninstall **Orbit Actions** from Windows **Apps & Features** / **Installed Apps**. If running the standalone `.exe`, delete the executable.
  3. Optionally delete `%APPDATA%\OrbitActions\` to remove saved preferences.
