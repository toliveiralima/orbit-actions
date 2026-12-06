# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `v0.1.0-alpha.1` (`main`) | Security fixes reviewed |

## Security Architecture & Commitments

- **Local-first & offline:** Orbit Actions performs zero telemetry, zero analytics, and zero external network requests during normal operation.
- **No keylogging:** the global activation hook (`WH_MOUSE_LL` in `src-tauri/src/mouse_hold.rs`) inspects right mouse button and cursor coordinates only and ignores injected events (`LLMHF_INJECTED`). Keyboard hooks are never used for indiscriminate capture.
- **Strict IPC & URL allowlist:** backend commands only accept allowlisted action IDs, and clipboard URL opening (`Abrir link`) strictly permits validated `http://` and `https://` targets.
- **Least privilege:** Tauri capabilities in `src-tauri/capabilities/default.json` are scoped strictly to the `"radial"` window. Autostart uses `HKEY_CURRENT_USER` without elevated administrator privileges.

## Unsigned Binaries & SmartScreen Notice

Pre-release / alpha Windows binaries do not currently carry a commercial code-signing certificate. Windows SmartScreen may display an unrecognized publisher warning on first download. Always verify the `SHA256SUMS.txt` checksum published with any release and never disable Windows security protections globally.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Report privately via **GitHub Security Advisories** on `https://github.com/toliveiralima/orbit-actions/security/advisories/new` (or directly to maintainer `@toliveiralima`). Include steps to reproduce, affected version/commit, and potential impact.
