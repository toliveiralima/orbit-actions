# Development Guide

## Prerequisites (Windows 10/11 x64)

- **Git** (`2.x+`)
- **Node.js** (`v20+`) and `npm` *(on Windows PowerShell with restricted script policies, invoke `npm.cmd`)*
- **Rust toolchain** via `rustup` (`stable-x86_64-pc-windows-msvc`, including `cargo`, `rustfmt`, and `clippy`)
- **Microsoft Visual Studio 2022 C++ Build Tools** (Desktop development with C++ + Windows 10/11 SDK)
- **Microsoft Edge WebView2 Runtime**

## Common Commands

```powershell
# Install frontend dependencies
npm.cmd install

# TypeScript check + Vite production bundle
npm.cmd run build

# Rust checks (from src-tauri/)
cd src-tauri
cargo fmt --check
cargo clippy --offline -- -D warnings
cargo test --offline

# Live Tauri development mode
npm.cmd run tauri dev

# Windowless release executable (without installer bundle)
npm.cmd run tauri build -- --no-bundle
```

## Hardware & Simplicity Guidelines

- Keep idle CPU and RAM footprint minimal (tested on Intel Celeron J4125 / 7.8 GB RAM).
- Avoid adding `backdrop-blur`, continuous background animations, or redundant dependencies.
- Keep `src/` and `src-tauri/` 100% offline-capable (no external CDNs).
