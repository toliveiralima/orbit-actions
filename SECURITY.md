# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `v0.4.0` (`main`) | Supported |
| `v0.3.0` / `v0.2.0` | Superseded by `v0.4.0` |
| `v0.2.0-alpha.*` / `v0.1.0-alpha.1` | Superseded (pre-release) |

## Security Architecture & Commitments

- **Local-first & offline:** Saturnus Actio *(formerly Orbit Actions)* performs zero telemetry, zero analytics, zero cloud sync, and zero external network requests during normal operation.
- **No keylogging:** the global activation hook (`WH_MOUSE_LL` in `src-tauri/src/mouse_hold.rs`) inspects mouse button and cursor coordinates only and ignores injected events (`LLMHF_INJECTED`). Keyboard hooks are never used for indiscriminate capture.
- **Strict URL, Icon & Command Validation:**
  - `open-url` strictly permits validated `http://` and `https://` targets (`www.` upgraded to `https://`).
  - `custom-command` spawns executables directly (`std::process::Command`) without shell wrapping, rejecting shell interpreters (`cmd`, `powershell`, `pwsh`, `wscript`, `cscript`, `mshta`) and shell chaining metacharacters (`& | ; > < \` $ ^`).
  - `open-directory` validates safe Windows environment variable expansion and checks that the target directory exists.
  - Custom uploaded icons are restricted to validated local `data:image/*` URLs with static SVG sanitization (blocking `<script>`, inline `on*` handlers, `<foreignObject>`, and external URLs) and strict size bounds.
- **Least privilege & supply-chain hardening:** Tauri capabilities in `src-tauri/capabilities/default.json` are scoped strictly to `["radial", "settings"]` windows (`core:default`, `core:event:default`). Autostart uses `HKEY_CURRENT_USER` without elevated administrator privileges. Client-side IDs in `generateUuidV4` use `crypto.randomUUID` / `crypto.getRandomValues` (no `Math.random()`). GitHub Actions workflows pin third-party actions to full commit SHAs, and **SonarCloud** reports **Security Rating A** (`0` open security issues).

## Unsigned Binaries & SmartScreen Notice

Windows release binaries do not yet carry a code-signing certificate (a free open-source application has been submitted to **SignPath Foundation** and is awaiting review). Windows SmartScreen may display an unrecognized publisher warning on first download. Always verify the `SHA256SUMS.txt` checksum published with any release and never disable Windows security protections globally.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Report privately via **GitHub Security Advisories** on `https://github.com/toliveiralima/orbit-actions/security/advisories/new` (or directly to maintainer `@toliveiralima`). Include steps to reproduce, affected version/commit, and potential impact.
