# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `v0.2.0-alpha.1` (`main`) | Security fixes reviewed |
| `v0.1.0-alpha.1` | Superseded by `v0.2.0-alpha.1` |

## Security Architecture & Commitments

- **Local-first & offline:** Orbit Actions performs zero telemetry, zero analytics, zero cloud sync, and zero external network requests during normal operation.
- **No keylogging:** the global activation hook (`WH_MOUSE_LL` in `src-tauri/src/mouse_hold.rs`) inspects mouse button and cursor coordinates only and ignores injected events (`LLMHF_INJECTED`). Keyboard hooks are never used for indiscriminate capture.
- **Strict URL, Icon & Command Validation:**
  - `open-url` strictly permits validated `http://` and `https://` targets (`www.` upgraded to `https://`).
  - `custom-command` spawns executables directly (`std::process::Command`) without shell wrapping, rejecting shell interpreters (`cmd`, `powershell`, `pwsh`, `wscript`, `cscript`, `mshta`) and shell chaining metacharacters (`& | ; > < \` $ ^`).
  - `open-directory` validates safe Windows environment variable expansion and checks that the target directory exists.
  - Custom uploaded icons are restricted to validated local `data:image/*` URLs with static SVG sanitization (blocking `<script>`, inline `on*` handlers, `<foreignObject>`, and external URLs) and strict size bounds.
- **Least privilege:** Tauri capabilities in `src-tauri/capabilities/default.json` are scoped strictly to `["radial", "settings"]` windows. Autostart uses `HKEY_CURRENT_USER` without elevated administrator privileges.

## Unsigned Binaries & SmartScreen Notice

Pre-release / alpha Windows binaries do not currently carry a commercial or foundation code-signing certificate. Windows SmartScreen may display an unrecognized publisher warning on first download. Always verify the `SHA256SUMS.txt` checksum published with any release and never disable Windows security protections globally.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Report privately via **GitHub Security Advisories** on `https://github.com/toliveiralima/orbit-actions/security/advisories/new` (or directly to maintainer `@toliveiralima`). Include steps to reproduce, affected version/commit, and potential impact.
