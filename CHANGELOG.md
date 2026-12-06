# Changelog

All notable changes to **Orbit Actions** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0-alpha.1] - 2026-12-06

### Added
- Native Windows desktop core built with **Tauri v2**, **Rust**, **React 19**, and **TypeScript**.
- Solid opaque `380 × 380 px` radial overlay menu following the **Saturn Design System** (`148 px` Safe Center, `76 × 76 px` action slots, 45° directional sector wedge feedback, zero `backdrop-blur`, 100% offline assets).
- Right-mouse-button hold activation (`240 ms` threshold, `10 px` drag tolerance) with `SendInput` replay preserving native short right-clicks and right-drags.
- Global keyboard shortcut (`Ctrl + Alt + Space`) and `Orbit Sigil` Windows system tray icon with theme switching (**Lunar**, **Alchemy**, **Silent**).
- Target foreground window (`HWND`) capture and focus restoration before sending keyboard chords.
- Eight native Windows actions in ergonomic clockwise sequence from 12:00: `Copiar`, `Buscar`, `Capturar`, `Nova nota`, `Colar`, `Pasta`, `Desfazer`, and `Abrir link` (with `http(s)` clipboard URL validation).
- Single-instance mutex (`CreateMutexW`) and toggleable per-user Windows startup (`HKCU\...\Run` with silent `--autostart`).
- Bilingual documentation, governance templates, and Windows CI workflow.

### Security
- Enforced Tauri Content Security Policy (`default-src 'self'`, restricted `connect-src ipc:`) in `src-tauri/tauri.conf.json`.
