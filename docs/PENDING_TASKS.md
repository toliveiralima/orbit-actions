# Orbit Actions — Pending Tasks (`PENDING_TASKS.md`)

## 1. Validações Obrigatórias no Ambiente Windows Local (Antigravity)
1. **Toolchain Rust (`BLOCKED` no container Linux):**
   - Executar `cargo fmt --check`, `cargo check`, `cargo test` e `cargo clippy -- -D warnings` em `src-tauri/`.
   - Confirmar que a atualização neutra dos testes genéricos em `src-tauri/src/actions.rs` compila e passa com `0` avisos.
2. **Empacotamento Tauri v2 (`BLOCKED` no container Linux):**
   - Executar `npm run tauri build` em Windows 10/11 e validar o executável e o instalador NSIS (`check-windows-icons.mjs`).
3. **Validação ao Vivo no Windows (`NOT RUN`):**
   - Testar botão direito segurado (`holdThresholdMs`) e atalho global (`Ctrl+Alt+Space`), centro seguro Saturno, cancelamento fora do anel, bandeja do sistema, `autostart` e multi-monitor com DPI misto (`100%` / `125%` / `150%`).
   - Verificar `Orbit Private` sincronizando com exclusão de aplicativos e suspensão de gatilhos.

## 2. Evoluções Nativas Recomendadas (Próximos Ciclos)
1. **Execução real de etapas de Automação no backend Rust:** conectar as etapas configuradas (`open-app`, `open-folder`, `open-url`, `run-shortcut`, `wait-delay`) ao comando nativo seguro com cancelamento imediato (`Interromper`).
2. **Orbit Dial nativo no Windows:** mapear o modo ativo (`volume`, `media`, `zoom`, `tabs`) para APIs de sistema/atalhos somente enquanto o menu radial estiver aberto.
3. **Dwell Activation no overlay nativo:** implementar temporizador visual discreto no `RadialMenu` quando `accessibility.dwellActivation` estiver habilitado pelo usuário.
4. **Decisão de marca no Brand Exploration Lab:** escolher entre as 5 propostas vetoriais (`A`, `B`, `C`, `D`, `B+D`) antes de gerar novos ícones oficiais `.ico` / `.png` (somente após aprovação explícita).
