# Orbit Actions — Antigravity Handoff Package (V8.0)

## 1. Estado Atual do Repositório
- **Protocolo implementado:** ORBIT ACTIONS — Master Product Engineering Protocol V8.0 (preservando todo o trabalho válido de V4.0, V5.0 e Assistente Zero-API).
- **Zero novas dependências:** nenhuma biblioteca npm ou crate Cargo adicional foi adicionada.
- **Conformidade de ecossistema:** zero referências ativas em `src/` a OpenAI Codex, OpenRouter, NVIDIA API/NIM, Groq, OpenCode, Ollama, LM Studio, BYOK, `:11434` ou `:1234/v1`.
- **Estado dos checks automatizados neste ambiente (Linux container):**
  - `npm run lint` (`tsc --noEmit`): `PASS`
  - `npm test`: `PASS` (`62 / 62`, incluindo `tests/v8Compliance.test.ts` e `tests/privacyAudit.test.ts`)
  - `npm run build`: `PASS` (`tsc --noEmit && vite build`, `420 ms`, `21` chunks)
  - `npm run check:budget`: `PASS` (`entryJS=469.2 KB` / `141.9 KB` gzip, `entryCSS=15.1 KB`, `totalJS=1007.8 KB`, `totalCSS=61.5 KB`)
  - Validação visual e funcional em Chromium headless (`playwright-cli`): `PASS` (`0` erros/warnings console, `0` overflow horizontal em `1024×768`, `1280×720`, `1440×900`, `1920×1080`, `bannedHits: []`, `metaHeight: 18 px`)
  - Rust (`cargo fmt/check/test/clippy`) & build Tauri/NSIS: `BLOCKED` (sem toolchain Rust neste container Linux)
  - Validação física no Windows 10/11: `NOT RUN`

## 2. Arquivos Principais Alterados / Criados na V8.0
- **Remoção de integrações proibidas & migração segura:**
  - `src/core/workspaceStore.ts` (`stripLegacyProviderFields`, `deprecatedIntegrationsRemoved`, limpeza em `mergeWorkspaceState`, `buildSafeExportPayload`, `previewImportedBackup`)
  - `src/core/promptCoach.ts` (removidos `buildLocalLlmRefinementPayload` e `extractPromptFromLocalLlmReply`)
  - `src/components/AssistantPanel.tsx` (removido caminho de rede `localhost`/`fetch`/`AbortController`; adicionados `Redo`, snapshot anterior e exportação `.md`/`.txt`)
  - `src/components/assistant/PromptChatStudio.tsx` (removido `localProviderReady` / `isBusy`; adicionados `Refazer`, `Comparar`/`Diff`, exportação `.md`/`.txt` e cabeçalho 2 linhas sem quebra)
  - `src/components/assistant/AiIntegrationsTab.tsx` (removido painel Ollama/LM Studio/BYOK; substituído por resumo transparente 100% local + aviso de migração segura + nota localizada em `en-US`)
  - `src/components/SettingsHubPanel.tsx` (keywords de busca limpas)
  - `src/components/settings/SystemBackupTab.tsx` (aviso quando backup antigo contém conectores descontinuados)
- **Aprimoramentos offline adicionais:**
  - `src/components/assistant/PromptProjectsTab.tsx` e `src/components/assistant/PromptHistoryTab.tsx` (filtro de busca local quando há `>= 2` itens)
- **Testes:**
  - `tests/v8Compliance.test.ts` (novo — conformidade V8.0, HTTPS em `AI_BROWSER_DESTINATIONS`, migração segura, capacidades honestas, bloqueio de shell/URLs)
  - `tests/workspaceStore.test.ts`, `tests/privacyAudit.test.ts`, `tests/promptCoach.test.ts` (atualizados; 14 domínios cobertos)
- **Documentação:**
  - `docs/DEVELOPMENT_STATE.md` (novo), `docs/STATUS.md`, `docs/DECISIONS.md`, `docs/INTEGRATIONS.md`, `docs/PRIVACY_AUDIT.md`, `docs/SCREEN_MATRIX.md`, `docs/ANTIGRAVITY_HANDOFF.md`

## 3. Pontos de Atenção para Sincronização
1. **Lockfiles:** este snapshot possui `bun.lock`, mas não possui `package-lock.json` nem `src-tauri/Cargo.lock`. Como `.github/workflows/ci.yml` executa `npm ci`, confirme ou regenere `package-lock.json` no repositório Git principal.
2. **Repositório Git:** este container não possui `.git`, portanto faça a revisão de diff/commit no ambiente local do Antigravity antes de enviar para `main`.

## 4. Próximo Passo Imediato no Antigravity (Windows)
1. Sincronizar alterações e verificar `package-lock.json` / `src-tauri/Cargo.lock`.
2. Executar em `src-tauri/`: `cargo fmt --check && cargo check && cargo test && cargo clippy --all-targets -- -D warnings`.
3. Construir o instalador Windows (`npx tauri build --bundles nsis`) e executar `node scripts/check-windows-icons.mjs`.
4. Validar fisicamente no Windows 10/11 (atalhos globais, hook de mouse, bandeja, multi-monitor/DPI, instalação/desinstalação NSIS e temas).
