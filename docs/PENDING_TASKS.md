# Saturnus Actio — Pending Tasks (`PENDING_TASKS.md`)

## 1. Validações no Ambiente Windows Local e CI
1. **Toolchain Rust (`PASS` em `2026-12-24`):**
   - `cargo fmt --check`, `cargo check --locked`, `cargo test --locked` (`34/34 PASS`, incluindo `clear_workspace_json_handles_missing_and_io_error`) e `cargo clippy --locked --all-targets -- -D warnings` executados e aprovados localmente no Windows.
   - Pendente confirmar `beforeDevCommand` (`npm.cmd run dev:tauri` → porta `1420`) em sessão interativa de desenvolvimento.
2. **Empacotamento Tauri v2 (`Windows CI`):**
   - Build pesado NSIS/MSI delegado ao `Windows CI` no PR `feature/saturnus-actio-rebranding` (inclui `node scripts/check-windows-icons.mjs` e smoke test de instalação/desinstalação), evitando sobrecarga no hardware local (Celeron J4125 / 7,8 GB RAM).
3. **Lockfiles e CI (`package-lock.json` / `Cargo.lock`):**
   - Ambos os lockfiles oficiais estão íntegros na branch; `npm ci` (`PASS`) e `cargo test --locked` (`PASS`) validados.
4. **Validação ao Vivo no Windows (`NOT RUN`):**
   - Testar botão direito segurado (`holdThresholdMs`), atalho global (`Ctrl+Alt+Space`), `WM_MOUSEWHEEL` do **Saturnus Ring** (estritamente quando o menu radial estiver aberto), centro seguro Saturno, cancelamento fora do anel, bandeja do sistema, `autostart` e multi-monitor com DPI misto (`100%` / `125%` / `150%`).
   - Verificar **Saturnus Private** sincronizando com exclusão de aplicativos e suspensão de gatilhos.

## 2. Evoluções Nativas e Governança (Próximos Ciclos)
1. **Execução real de etapas de Automação no backend (`EXPANDIDO — 2026-12-25`):** etapas `open-app`, `open-file` (via `open_safe_file` com bloqueio de UNC e extensões executáveis/scripts), `open-folder`, `open-url`, `run-shortcut`, `wait-delay`, `insert-text`, `adjust-volume`, `arrange-windows` e `wait-window` já executam no host Tauri com cancelamento imediato (`AbortController`); etapas restantes (`show-notification`, `check-condition`, `repeat-limit`, `ask-input`, `set-variable`, `request-confirmation`) seguem reportadas como `skipped-unsupported`.
2. **Dwell Activation no overlay nativo (`IMPLEMENTADO — 2026-12-24`, validação física `NOT RUN`):** `RadialOverlayRuntime` agora sincroniza `accessibility.dwellActivation` via `workspace.json` e ativa o temporizador discreto no `RadialMenu`.
3. **Assinatura digital (SignPath Foundation):** integrar assinatura automática em `release-draft.yml` assim que aprovada externamente.
4. **Decisão jurídica e renomeio remoto:** confirmar disponibilidade legal da marca **Saturnus Actio** antes de renomear o repositório GitHub (`toliveiralima/orbit-actions`), `identifier` (`io.github.toliveiralima.orbit-actions`) ou `%APPDATA%\OrbitActions\`. *(Ícones oficiais vetoriais e rasterizados em `src-tauri/icons/` já foram gerados com transparência real.)*
