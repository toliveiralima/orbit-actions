# Estado de Desenvolvimento — Orbit Actions (`DEVELOPMENT_STATE.md`)

**Protocolo ativo:** ORBIT ACTIONS — Master Product Engineering Protocol V8.0  
**Versão do aplicativo:** `0.2.0-alpha.2`  
**Licença:** `Apache-2.0`  
**Ambiente de validação atual:** Linux container (Google AI Studio) — sem Git (`.git` ausente) e sem toolchain Rust/Cargo/Windows.

## 1. Status Real dos Checks (Pós-V8.0)
| Check | Comando / Ferramenta | Estado | Resultado |
|---|---|---|---|
| TypeScript / Lint | `npm run lint` (`tsc --noEmit`) | `PASS` | `0` erros |
| Testes unitários & regressão | `npm test` (`scripts/run-tests.mjs`) | `PASS` | `62 / 62` (`0` falhas, `0` ignorados) |
| Build frontend | `npm run build` (`tsc --noEmit && vite build`) | `PASS` | `21` chunks, `420 ms` |
| Orçamento de bundle | `npm run check:budget` | `PASS` | `entryJS=469.2 KB` (`141.9 KB` gzip), `entryCSS=15.1 KB`, `totalJS=1007.8 KB`, `totalCSS=61.5 KB` |
| Validação visual e funcional (Chromium) | `playwright-cli` | `PASS` | `0` erros/warnings console, `0` overflow horizontal em `1024×768`, `1280×720`, `1440×900` e `1920×1080`, `bannedHits: []`, `metaHeight: 18 px` (1 linha) |
| Rust (`fmt`, `check`, `test`, `clippy`) | `cargo` em `src-tauri/` | `BLOCKED` | Toolchain Rust indisponível neste container Linux |
| Empacotamento Tauri / NSIS Windows | `npx tauri build --bundles nsis` | `BLOCKED` | Requer Windows / GitHub Actions (`Windows CI`) |
| Validação física Windows 10/11 | Teste humano no desktop | `NOT RUN` | Pendente após transferência para Antigravity |

## 2. Lockfiles e Dependências
- `bun.lock`: presente na raiz.
- `package-lock.json`: **ausente** na raiz atual (nota: `.github/workflows/ci.yml` executa `npm ci`, que exige `package-lock.json` sincronizado ao rodar em CI Windows).
- `src-tauri/Cargo.lock`: **ausente** neste snapshot.
- Dependências de runtime (`package.json`): `@tauri-apps/api`, `react`, `react-dom` (zero novas dependências adicionadas).

## 3. Conformidade V8.0 (Ecossistema Autorizado)
- **Integrações proibidas removidas do código ativo (`src/`):** OpenAI Codex, OpenRouter, NVIDIA API/NIM, Groq, OpenCode, Ollama, LM Studio, BYOK, `custom-openai-compatible`, `:11434`, `:1234/v1`.
- **Migração não destrutiva:** `stripLegacyProviderFields` em `src/core/workspaceStore.ts` remove `localProvider`, `allowLocalProviderConnector` e `allowCustomApiConnector` ao carregar `localStorage` ou importar backups JSON antigos, preservando todos os dados do usuário (`promptHistory`, `promptProjects`, `customPromptTemplates`, `profiles`, `automations`, `preferredAiDestinationId`).
- **Regressão permanente:** `tests/v8Compliance.test.ts` (verifica `src/`, `AI_BROWSER_DESTINATIONS`, migração, capacidades honestas e bloqueio de shell/URLs inseguras).

## 4. Documentos Verificados e Ausentes
- **Presentes:** `ARCHITECTURE.md`, `AI-STUDIO-HANDOFF.md`, `AI-STUDIO-INTEGRATION.md`, `ANTIGRAVITY_HANDOFF.md`, `BACKLOG.md`, `BRANDING.md`, `CASE-STUDY.md`, `CONTINUATION.md`, `DECISIONS.md`, `DESIGN_SYSTEM.md`, `DEVELOPMENT.md`, `FEATURE_MATRIX.md`, `GITHUB-PUBLICATION.md`, `HANDOFF.md`, `IMPLEMENTATION_PLAN.md`, `INSTALLATION.md`, `INTEGRATIONS.md`, `INTERVIEW-GUIDE.md`, `OPEN-SOURCE-OPPORTUNITIES.md`, `PENDING_TASKS.md`, `PERFORMANCE.md`, `PRIVACY_AUDIT.md`, `PROJECT-PRESENTATION.md`, `RELEASE.md`, `SCREEN_MATRIX.md`, `STATUS.md`, `TESTING.md`, `VALIDATION_REPORT.md`, `DEVELOPMENT_STATE.md`.
- **Pendência para CI/Windows:** gerar/sincronizar `package-lock.json` se o pipeline usar `npm ci`, e executar a suíte nativa Rust/Tauri em `src-tauri/`.
