# Guia de Estudo e Preparação para Entrevistas Técnicas — Orbit Actions

**Base de código:** `main` (`v0.4.0`)  
**Objetivo:** ajudar o mantenedor a explicar, depurar e modificar o **Orbit Actions** com clareza e honestidade técnica em entrevistas e candidaturas internacionais (PT-BR + inglês simples).

> **Regra de honestidade:** explique apenas o que você realmente compreende e o que está verificado no repositório. Se utilizar IA como apoio à escrita ou implementação, respeite integralmente as políticas de divulgação de IA de cada programa ou organização.

---

## 1. Explicação Rápida do Projeto (Pitch de 60 Segundos)

### Português
> O **Orbit Actions** é um lançador radial desktop open source (Apache-2.0) para Windows, feito com **Tauri v2, Rust, React e TypeScript**. Em vez de alternar janelas ou decorar dezenas de atalhos de teclado, o usuário segura o botão direito do mouse (ou pressiona `Ctrl + Alt + Espaço`) e escolhe uma ação ao redor do cursor em um menu circular opaco (`380 × 380 px`) com centro seguro (`148 px`). Ele funciona 100% local e offline, sem telemetria, usando o WebView2 nativo do Windows para manter o binário leve.

### Simple English (for International Interviews)
> **Orbit Actions** is a free, open-source (Apache-2.0) Windows radial action launcher built with **Tauri v2, Rust, React, and TypeScript**. Instead of switching windows or memorizing many keyboard shortcuts, the user holds the right mouse button (or presses `Ctrl + Alt + Space`) to open an opaque circular menu centered under the cursor. It is local-first, works completely offline with zero telemetry, and uses Windows' built-in WebView2 runtime to keep the footprint small.

---

## 2. Perguntas Técnicas Frequentes (com Arquivos Reais)

### 2.1. Por que Tauri v2 + Rust em vez de Electron?
- **Onde ver:** `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `docs/DECISIONS.md`.
- **Explicação técnica:**
  - **Electron** empacota um runtime Chromium inteiro + Node.js dentro de cada aplicativo, gerando instaladores grandes (~70–120 MB) e maior uso de memória.
  - **Tauri v2** usa o **Microsoft Edge WebView2** já presente no Windows 10/11 para renderizar a interface React e delega a integração nativa (hooks Win32, bandeja do sistema, persistência atômica, execução segura de ações) a um backend compilado em **Rust**.
  - **Trade-off honesto:** no Windows, o WebView2 ainda cria subprocessos do Edge para renderizar a UI, e a depuração de APIs Win32 em Rust exige cuidado com `unsafe` e compilação nativa (`VS C++ Build Tools`).
- **Simple English:** *"We chose Tauri v2 over Electron because Tauri reuses Windows' built-in WebView2 instead of bundling Chromium. That gives us a ~2.5 MB NSIS (~3.5 MB MSI) installer while letting Rust handle native Win32 hooks, focus restoration, and strict action validation."*

### 2.2. Como o Rust e o React se comunicam (IPC)?
- **Onde ver:** `src-tauri/src/lib.rs` (`invoke_handler`), `src/core/platformAdapter.ts`, `src-tauri/capabilities/default.json`.
- **Explicação técnica:**
  - **Frontend → Backend (Commands):** o React chama `invoke("comando", payload)` via `@tauri-apps/api/core` (`execute_ring_action`, `load_config`, `save_config`, `reset_config`, `hide_overlay`, `open_settings`, `update_global_shortcut`, `get_autostart_enabled`, `set_autostart_enabled`, `set_dial_wheel_enabled`, `open_developer_link`).
  - **Backend → Frontend (Events):** o Rust emite eventos unidirecionais (`orbit://opened`, `orbit://appearance`, `orbit://cursor-move`, `orbit://hold-released`, `orbit://dial-wheel`, `orbit://active-app`, `orbit://config-updated`) que o frontend escuta via `platformAdapter.ts` (com proteção de `OrbitErrorBoundary` local-first no `App.tsx`).
  - **Fronteira de segurança:** o frontend **não** é tratado como fronteira confiável. `capabilities/default.json` concede apenas `core:default` e `core:event:default`, e toda entrada (URLs, comandos, caminhos, ícones SVG/Base64) é revalidada no Rust.
- **Simple English:** *"React calls typed Rust commands using Tauri's `invoke` API, and Rust pushes native mouse and config events back to React via Tauri events. Capabilities are restricted to `core:default` and `core:event:default`, and every action is re-validated in Rust."*

### 2.3. Como funciona o menu radial (geometria e Safe Center)?
- **Onde ver:** `src/core/radialGeometry.ts`, `src/components/RadialMenu.tsx`, `tests/radialGeometry.test.ts`.
- **Explicação técnica:**
  - A matemática foi isolada em funções puras (`getSlotAngles`, `classifyRadialPoint`, `resolveSlotIndexAtPoint`, `clampOverlayPosition`) para permitir testes unitários rápidos sem navegador.
  - Dado um ponto `(x, y)` e o centro `(cx, cy)`, calcula-se a distância euclidiana `Math.hypot(dx, dy)`:
    - `dist <= safeCenterRadius` (`74 px` no overlay `380 px`): zona **`safe-center`** (nunca dispara ação involuntária; mantém aberto para clique ou cancela ao clicar).
    - `dist > maxRadius`: zona **`outside-ring`** (ao soltar o botão direito fora do anel, fecha o menu).
    - Entre os dois raios: calcula-se `atan2(dy, dx)` em graus, rotacionado para que `12h` (`-90°`) seja o índice `0`, e divide-se pelo ângulo do setor (`360 / slotCount`, sendo `90°`, `60°` ou `45°` para `4`, `6` ou `8` posições).
- **Simple English:** *"Radial hit-testing lives in pure TypeScript functions using `Math.hypot` for distance and `Math.atan2` for sector angle. Points inside the 148 px Safe Center never trigger an action, points outside the outer radius cancel on release, and sectors start clockwise from 12 o'clock."*

### 2.4. Como o botão direito funciona sem quebrar o clique direito normal do Windows?
- **Onde ver:** `src-tauri/src/mouse_hold.rs`.
- **Explicação técnica:**
  - Uma thread dedicada instala um hook Win32 `WH_MOUSE_LL` (somente mouse — nunca captura teclado).
  - Quando `WM_RBUTTONDOWN` chega, o hook suprime temporariamente o evento e envia uma mensagem por canal `mpsc` para uma thread worker (evitando trabalho pesado dentro do callback nativo!).
  - Três caminhos possíveis:
    1. **Clique rápido** (`WM_RBUTTONUP` antes de `hold_threshold_ms`, padrão `240 ms`): a worker reenvia `MOUSEEVENTF_RIGHTDOWN` + `MOUSEEVENTF_RIGHTUP` via `SendInput` marcados com `ORBIT_INJECTED_TAG` para não criar loop infinito.
    2. **Arraste direito** (movimento > `drag_tolerance_px`, padrão `10 px`, antes do threshold): entra em `PASSTHROUGH_DRAG`, reenvia `RIGHTDOWN` e deixa o `RIGHTUP` passar normalmente.
    3. **Hold confirmado** (timeout atingido sem arrastar): abre o menu radial sob o cursor e encaminha movimentos com `MoveThrottle` (`16 ms` / ~60 Hz) para não saturar IPC/CPU.
  - Ao encerrar o app, `stop_right_hold_listener()` envia `PostThreadMessageW(WM_QUIT)` para a thread do hook executar `UnhookWindowsHookEx`.
- **Simple English:** *"A low-level Windows mouse hook (`WH_MOUSE_LL`) delegates work to a background worker thread over an `mpsc` channel. Short clicks and drags are replayed via `SendInput` with a custom tag to avoid loops; only a steady hold opens the radial menu, and cursor-move IPC is throttled to 60 Hz."*

### 2.5. Como o foco da janela anterior é preservado ao executar `Ctrl+C` / `Ctrl+V`?
- **Onde ver:** `src-tauri/src/actions.rs` (`capture_foreground_target`, `restore_target_focus`), `src-tauri/src/lib.rs` (`BLUR_GRACE_MS`).
- **Explicação técnica:**
  - Antes de exibir a janela `radial`, o Rust chama `GetForegroundWindow()`, valida que o `HWND` não pertence ao próprio Orbit Actions nem à barra de tarefas (`Shell_TrayWnd`), e guarda esse handle em `TARGET_HWND`.
  - Ao confirmar uma ação de atalho, a janela radial é ocultada, `SetForegroundWindow(target)` (com fallback `AttachThreadInput` quando necessário) devolve o foco ao aplicativo anterior, espera modificadores físicos soltarem (`wait_for_modifiers_released`) e só então injeta o acorde via `SendInput`.
- **Simple English:** *"Before showing the overlay, Rust captures the active window handle (`GetForegroundWindow`). When an action runs, Orbit hides the overlay, restores focus to the saved `HWND`, waits for physical modifier keys to release, and then sends the key chord."*

### 2.6. Como segurança e persistência local são garantidas?
- **Onde ver:** `src-tauri/src/actions.rs`, `src-tauri/src/config.rs`, `src-tauri/src/lib.rs`.
- **Explicação técnica:**
  - **Execução sem shell:** `custom-command` usa `std::process::Command::new(program).args(args)` diretamente (sem `cmd /c` nem `powershell`), bloqueando interpretadores, launchers indiretos (`rundll32`, `regsvr32`, `conhost`), extensões de script (`.bat`, `.cmd`, `.ps1`, `.vbs`, `.hta`, etc.), metacaracteres de encadeamento (`& | ; > < \` $ ^`) e caminhos UNC (`\\`).
  - **URLs e ícones:** apenas `http://`, `https://` e `www.` são aceitos; ícones customizados passam por allowlist MIME (`96 KB`) e validação de SVG estático tanto no TypeScript quanto no Rust.
  - **Persistência atômica:** `config.rs` grava em `config.json.tmp` e renomeia para `%APPDATA%\OrbitActions\config.json`, com sanitização completa e fallback seguro caso o JSON esteja corrompido.
  - **Prevenção de execução dupla / trava:** `ExecutingActionGuard` (RAII `Drop`) garante que `EXECUTING_ACTION` sempre volte para `false`, mesmo em caso de panic.

---

## 3. Exercícios Práticos para Aumentar Sua Autonomia no Código

1. **Geometria (TypeScript):** abra `src/core/radialGeometry.ts` e `tests/radialGeometry.test.ts`. Adicione um teste verificando exatamente o limite entre o setor `0` (`12h`) e o setor `1` (`1h30`) em um anel de 8 posições (`-67.5°`). Execute `npm.cmd test`.
2. **Segurança (Rust):** abra `src-tauri/src/actions.rs` e leia `validate_and_split_custom_command`. Teste mentalmente o que acontece com `target = "C:\\Tools\\app.exe"` e `parameters = "--flag \"valor com espaço\""`, e confira o teste unitário `blocks_shell_interpreters_and_metacharacters_in_custom_commands`. Execute `cargo test` dentro de `src-tauri`.
3. **IPC (Tauri):** siga o fluxo completo de clicar em "Salvar" nas Configurações: `App.tsx` (`handleUpdateConfig`) → `platformAdapter.ts` (`saveNativeConfig`) → `src-tauri/src/lib.rs` (`save_config`) → `config.rs` (`save_config_to_disk`) → evento `orbit://config-updated`.
4. **Limitações honestas para citar em entrevista:**
   - Binários Windows ainda não têm assinatura digital (candidatura enviada à **SignPath Foundation**, aguardando aprovação).
   - Suporte atual é focado exclusivamente em Windows 10/11 x64.
   - Testes automatizados (`85` frontend + `33` Rust + `SonarCloud 0 / 0 / 0`) cobrem regras puras, segurança, paridade de catálogos JSON (`pt-BR.json`/`en-US.json`), `OrbitErrorBoundary`, `should_intercept_wheel` do **Orbit Dial** (`WM_MOUSEWHEEL`) e persistência, mas não substituem testes físicos em múltiplos monitores, jogos em tela cheia ou diferentes escalas de DPI.
