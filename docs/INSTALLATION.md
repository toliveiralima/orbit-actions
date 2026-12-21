# Installation Guide (Windows)

## System Requirements

- **OS:** Windows 10 (version 1803+) or Windows 11 (64-bit).
- **Runtime:** Microsoft Edge WebView2 Runtime (pre-installed on Windows 11 and modern Windows 10; available from Microsoft if missing).

## Option 1: Install via Windows NSIS Setup or MSI (`v0.4.0`)

1. Download `Orbit.Actions_0.4.0_x64-setup.exe` (**NSIS**) or `Orbit.Actions_0.4.0_x64_en-US.msi` (**WiX MSI**), along with `SHA256SUMS.txt`, from [the v0.4.0 release](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.4.0).
2. Verify the SHA-256 checksum in PowerShell before running:
   ```powershell
   Get-FileHash ".\Orbit.Actions_0.4.0_x64-setup.exe" -Algorithm SHA256
   # or for the MSI installer:
   Get-FileHash ".\Orbit.Actions_0.4.0_x64_en-US.msi" -Algorithm SHA256
   ```
   Compare the hash with the matching entry in `SHA256SUMS.txt`. GitHub may replace spaces in the original file name with dots. If the hashes differ, stop and do not run the installer.
3. **Unsigned Binary Notice (Windows SmartScreen):** Windows binaries are not yet code-signed (free open-source code signing application submitted to **SignPath Foundation**, awaiting approval). Windows SmartScreen may display an unrecognized publisher warning on first run. Do **not** disable Windows security protections globally.
4. Follow the installer wizard. The NSIS installer supports per-user installation without requiring administrator privileges.

## Option 2: Build From Source

See [docs/DEVELOPMENT.md](DEVELOPMENT.md) for prerequisites (Node.js, Rust toolchain, Visual Studio 2022 C++ Build Tools).

```powershell
npm.cmd install
npm.cmd test
npm.cmd run tauri build -- --bundles nsis,msi
```

Outputs:
- Standalone windowless GUI executable: `src-tauri\target\release\orbit-actions.exe`
- Windows NSIS installer: `src-tauri\target\release\bundle\nsis\Orbit Actions_0.4.0_x64-setup.exe`
- Windows WiX MSI installer: `src-tauri\target\release\bundle\msi\Orbit Actions_0.4.0_x64_en-US.msi`

## Usage, Settings & Autostart

- **Mouse Activation (Default):** Hold the right mouse button (`>= 240 ms`) to open the radial menu centered under the cursor, glide to an action, and release (or release in the Safe Center and click). Quick right-clicks and right-drags work normally. Configurable in **Configurações → Mouse e teclado** (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`, `120–600 ms`).
- **Keyboard Shortcut:** `Ctrl + Alt + Space` (customizable in **Configurações → Mouse e teclado**).
- **System Tray (official Orbit Actions mark):** Open radial menu, open **Configurações...** (5-area hub: `Meus anéis`, `Biblioteca`, `Automações`, `Assistente`, `Configurações`), switch between **Lunar**, **Alchemy**, and **Light** (plus **System** and **High contrast** inside Settings), toggle **Iniciar com o Windows**, or **Sair**.
- **Local Configuration File:** `%APPDATA%\OrbitActions\config.json`.
- **Uninstall / Clean Removal:**
  1. Disable **Iniciar com o Windows** in Settings or the tray menu (removes `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\OrbitActions`) and click **Sair**.
  2. If installed via NSIS or MSI, uninstall **Orbit Actions** from Windows **Apps & Features** / **Installed Apps**. If running the standalone `.exe`, delete the executable.
  3. Optionally delete `%APPDATA%\OrbitActions\` to remove saved preferences.
