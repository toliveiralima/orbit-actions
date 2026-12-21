# Technical Case Study — Orbit Actions (EN / PT-BR)

> **Author:** Thiago Oliveira Lima ([github.com/toliveiralima](https://github.com/toliveiralima))  
> **Repository:** [github.com/toliveiralima/orbit-actions](https://github.com/toliveiralima/orbit-actions)  
> **License:** Apache-2.0 · **Current Version:** `v0.4.0` (Windows x64, NSIS + MSI)

---

## English Version

### 1. Problem & Motivation
Everyday desktop workflows on Windows involve frequent context switches: reaching for repetitive keyboard chords, hunting through menus, or opening folders and utilities. Heavy productivity suites often bundle a full Chromium runtime, require accounts, or ship telemetry. **Orbit Actions** was built to solve this with a focused, local-first radial launcher that appears directly under the user's cursor, preserves spatial muscle memory, and remains free and open source.

### 2. Architecture & Technology Choice
- **Why Tauri v2 + Rust + React + TypeScript:**
  - **Rust backend (`src-tauri/src/`):** owns Win32 integration (`WH_MOUSE_LL` mouse-only hook, `SendInput` replay, foreground `HWND` focus capture/restoration, `CreateMutexW` single-instance guard, `HKCU\...\Run` optional autostart), atomic local JSON persistence, and strict action validation.
  - **React + TypeScript frontend (`src/`):** renders the opaque `380 × 380 px` radial dial (`Saturn Design System` with Lunar, Alchemy, and Silent modes) and the on-demand `1120 × 760 px` Settings window using Windows' built-in Edge WebView2 runtime instead of bundling Chromium.
  - **Pure testable core:** radial geometry (`src/core/radialGeometry.ts`), config normalization (`src/core/configStore.ts`), custom icon sanitization (`src/core/customIcon.ts`), and action validation (`src/core/actionValidation.ts`) are isolated from DOM/Win32 side effects.

### 3. Key Engineering Challenges Solved
1. **Preserving native Windows right-click & right-drag (`mouse_hold.rs`):** A dedicated Win32 `WH_MOUSE_LL` thread offloads events over an `mpsc` channel to a worker thread. Quick clicks (`< 240 ms`) and drags (`> 10 px`) are replayed via `SendInput` tagged with `ORBIT_INJECTED_TAG` so native behavior is preserved without hook recursion. Cursor-move IPC emissions are rate-limited and deduplicated via `MoveThrottle` (`16 ms` / ~60 Hz). On exit, `PostThreadMessageW(WM_QUIT)` ensures explicit `UnhookWindowsHookEx`.
2. **Focus restoration for keyboard-chord actions (`actions.rs`):** Captures the foreground `HWND` before showing the radial overlay (ignoring Orbit's own PID and taskbar windows), hides the overlay, restores focus via `SetForegroundWindow` / `AttachThreadInput`, waits for physical modifier keys to release, and injects the chord.
3. **Defense-in-depth security (`actions.rs`, `config.rs`, `capabilities/default.json`):**
   - Frontend is never trusted as a security boundary; Tauri capabilities are restricted to `core:default` and `core:event:default`.
   - `custom-command` spawns executables directly via `Command::new` (no shell), blocking shell interpreters, indirect launchers (`rundll32`, `regsvr32`, `conhost`), script extensions (`.bat`, `.cmd`, `.ps1`, `.vbs`, `.js`, `.hta`, etc.), shell metacharacters, and UNC network paths (`\\`).
   - Custom icon data URLs are validated in both TypeScript and pure Rust (`96 KB` limit, MIME allowlist, Base64 decoding, and static SVG checks rejecting `<script>`, event handlers, and external URLs).
   - `ExecutingActionGuard` (RAII `Drop`) guarantees execution lock release even on panic.
4. **Radial ergonomics (`radialGeometry.ts`, `RadialMenu.tsx`):** `classifyRadialPoint` distinguishes `safe-center` (`148 px` diameter — keeps menu open for click without accidental triggers), `outside-ring` (cancels/closes on release), and `4/6/8` clockwise sectors starting at 12 o'clock.

### 4. Verified Metrics & Testing (Real Measurements)
- **Automated tests & quality gates:** `85/85 PASS` frontend unit tests (`esbuild` + `node:test`, including i18n JSON key parity and `OrbitErrorBoundary`), `33` Rust unit tests, `cargo clippy --all-targets -- -D warnings`, `scripts/check-windows-icons.mjs` on every PR, `npm run check:budget`, **SonarCloud `0 / 0 / 0`** (`Quality Gate: OK`, Security/Reliability/Maintainability Rating `A`), and **CodeRabbit** automated PR reviews.
- **Latest `v0.4.0` release artifacts (GitHub Actions run `50708169062`, `lto = "thin"`, `strip = "symbols"`, `codegen-units = 1`):**
  - Release GUI binary (`orbit-actions.exe`): **`9.48 MB`** (`9,936,384` bytes); NSIS installer: **`2.52 MB`** (`2,643,942` bytes); WiX MSI installer: **`3.51 MB`** (`3,682,304` bytes); frontend bundle: `entryJS 283.6 KB` (`90.2 KB` gzip), `entryCSS 24.1 KB` (limit `25.0 KB`).
- **Accessibility, resilience & native features added since `v0.2.0`:** `30/30` `role="switch"` controls linked via `aria-labelledby`, unique `id` attributes across all form fields, functional `100%`/`115%`/`130%` text scaling, external JSON i18n catalogs (`pt-BR.json` / `en-US.json`), native **Orbit Dial** `WM_MOUSEWHEEL` interception gated by `should_intercept_wheel` (`orbit://dial-wheel`), and local-first `OrbitErrorBoundary`.
- **Historical runtime footprint baseline on Intel Celeron J4125 (4 cores) / 7.8 GB RAM / Windows 11 26H2 (`d347dec`, release `--autostart`):**
  - Memory at rest (median across 3 runs): **`5.70 MB`** private memory for the native Rust process + **`~123.87 MB`** private memory across 6 `msedgewebview2.exe` subprocesses = **`~129.56 MB`** total private memory (`0` orphan processes after exit).
  - Warm startup to WebView2 ready: `1,422 – 1,936 ms` (cold: `4,901 ms`); idle CPU: `0.62% – 0.70%` (warm).
  - Full methodology and raw runs are documented in [docs/PERFORMANCE.md](PERFORMANCE.md).

### 5. Honest Limitations & Next Steps
- **Unsigned binaries:** Windows SmartScreen warns about an unknown publisher until code signing is active (free OSS application submitted to **SignPath Foundation**, awaiting review).
- **Windows-only scope:** macOS and Linux are intentionally deferred until Windows stability reaches beta/stable.
- **Physical desktop verification:** automated tests verify geometry, security, persistence, and CI builds, while physical multi-monitor/DPI/fullscreen mouse testing requires interactive human sessions (`docs/TESTING.md`).

---

## Versão em Português (Brasil)

### 1. Problema e Motivação
Fluxos diários no Windows exigem trocas constantes de janela, atalhos repetitivos e navegação em menus. Muitas ferramentas de produtividade empacotam um navegador Chromium inteiro, exigem conta ou coletam telemetria. O **Orbit Actions** foi criado como um lançador radial local-first, gratuito e open source (Apache-2.0) que abre sob o cursor, preserva a memória muscular espacial e funciona 100% offline.

### 2. Arquitetura e Escolha Tecnológica
- **Backend Rust (`src-tauri/src/`):** controla integração Win32 (`WH_MOUSE_LL` somente mouse, `SendInput`, captura/restauração de foco via `HWND`, instância única `CreateMutexW`, autostart opcional em `HKCU\...\Run`), persistência atômica em `%APPDATA%\OrbitActions\config.json` e validação estrita de ações.
- **Frontend React + TypeScript (`src/`):** renderiza o menu radial opaco (`380 × 380 px`, sistema de design **Saturn** com temas Lunar, Alchemy e modo Silent) e a janela `settings` sob demanda (`1120 × 760 px`) sobre o WebView2 nativo do Windows.
- **Núcleo puro testável:** geometria radial, sanitização de configuração/ícones e validação de ações ficam isolados de DOM e Win32.

### 3. Desafios Técnicos Resolvidos
1. **Preservação do clique e arraste direito nativos (`mouse_hold.rs`):** hook `WH_MOUSE_LL` delega trabalho para uma thread worker via canal `mpsc`, reenviando cliques rápidos e arrastes via `SendInput` marcado com tag própria para evitar loops; eventos `orbit://cursor-move` são limitados a `16 ms` (~60 Hz) pelo `MoveThrottle` e o hook encerra explicitamente via `PostThreadMessageW(WM_QUIT)`.
2. **Restauração de foco (`actions.rs`):** captura o `HWND` ativo antes de abrir o overlay, oculta a janela radial, restaura o foco com `SetForegroundWindow` / `AttachThreadInput` e só então dispara atalhos de teclado.
3. **Segurança em profundidade (`actions.rs`, `config.rs`, `capabilities/default.json`):** capabilities reduzidas a `core:default` e `core:event:default`; `custom-command` sem shell bloqueando interpretadores, launchers indiretos, extensões de script e caminhos UNC (`\\`); sanitização de ícones SVG/MIME replicada em Rust puro; `ExecutingActionGuard` (RAII `Drop`) prevenindo travamento de estado.
4. **Ergonomia radial (`radialGeometry.ts`, `RadialMenu.tsx`):** `classifyRadialPoint` separa `safe-center`, `outside-ring` (fecha ao soltar fora do anel) e setores `4/6/8` em sentido horário a partir das 12h.

### 4. Evidências e Métricas Reais
- **Testes automatizados e quality gates:** `85/85 PASS` no frontend (incluindo paridade JSON i18n e `OrbitErrorBoundary`), `33` testes unitários Rust, `clippy -D warnings`, `scripts/check-windows-icons.mjs` em todo PR, `npm run check:budget`, **SonarCloud `0 / 0 / 0`** (`Quality Gate: OK`, rating `A`) e revisões **CodeRabbit**.
- **Artefatos da release `v0.4.0` (run `50708169062`, `lto = "thin"`, `strip = "symbols"`, `codegen-units = 1`):**
  - Binário GUI (`orbit-actions.exe`): **`9.48 MB`** (`9,936,384` bytes); NSIS: **`2.52 MB`** (`2,643,942` bytes); MSI: **`3.51 MB`** (`3,682,304` bytes); bundle: `entryJS 283.6 KB` (`90.2 KB` gzip), `entryCSS 24.1 KB` (limite `25.0 KB`).
- **Baseline histórico de runtime no Intel Celeron J4125 (4 núcleos) / 7,8 GB RAM / Windows 11 26H2 (`d347dec` release `--autostart`):**
  - Memória privada em repouso (mediana de 3 execuções): **`5.70 MB`** (Rust) + **`~123.87 MB`** (`6` processos WebView2) = **`~129.56 MB`** totais (`0` processos órfãos após encerrar).
  - Inicialização quente até WebView2 pronto: `1,422 – 1,936 ms` (fria: `4,901 ms`); CPU em repouso: `0.62% – 0.70%`.
  - Metodologia completa em [docs/PERFORMANCE.md](PERFORMANCE.md).

### 5. Limitações Transparentes
- Binários ainda sem assinatura digital (candidatura enviada à **SignPath Foundation**, aguardando aprovação).
- Foco exclusivo em Windows 10/11 x64 nesta etapa.
- Testes físicos multi-monitor, DPI variados e jogos em tela cheia exigem validação humana interativa ([docs/TESTING.md](TESTING.md)).
