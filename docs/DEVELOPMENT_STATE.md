# Estado de Desenvolvimento — Saturnus Actio (`DEVELOPMENT_STATE.md`)

### Preparação da Draft Prerelease `v0.6.0` — 25/12/2026 (`release/v0.6.0`)
- **Versão alvo:** `0.6.0` (draft prerelease Windows, preservando `v0.5.1` como release estável atual).

### Release Oficial `v0.5.1` Publicada — 24/12/2026 (`main` @ `59e93bc`)
- **Release estável atual:** `v0.5.1` (`isDraft: false`, `isPrerelease: false`, `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1`).
- **Artefatos:** `Saturnus.Actio_0.5.1_x64-setup.exe` (`2,468,316` B), `Saturnus.Actio_0.5.1_x64_en-US.msi` (`3,510,272` B), `orbit-actions.exe` (`9,788,928` B), `SHA256SUMS.txt` (`289` B).

### Draft Prerelease `v0.5.1` Gerada — 24/12/2026 (`main` @ `2f2f8ed`)
- **Versão atual:** `0.5.1` (draft prerelease Windows, preservando `v0.4.0`).
- **CI & Empacotamento:** `Windows CI` (`51523022003`) e `Windows Draft Release` (`51523861423`) `PASS` (`NSIS` `2,468,316` B, `MSI` `3,510,272` B, `orbit-actions.exe` `9,788,928` B, `SHA256SUMS.txt` `289` B).
- **Pendências:** validação física interativa no Windows (`NOT RUN`), autorização para publicar `v0.5.1` fora de `draft`, SignPath Foundation e confirmação jurídica da marca.

### Preparação da Draft Prerelease `v0.5.0` — 24/12/2026 (`release/v0.5.0`)
- **Versão alvo:** `0.5.0` (draft prerelease Windows, preservando `v0.4.0`).
- **Checks locais pré-PR:** `npm run lint`, `npm test`, `npm run build`, `npm run check:budget` e `cargo check --locked -j 2` executados em `release/v0.5.0`.

### Evolução Nativa: Dwell Activation & Executor de Automações — 24/12/2026 (`feat/native-automations-and-overlay-dwell`)
- **Overlay nativo (`src/App.tsx`, `src/core/overlayPrefs.ts`):** `dwellActivation` e `language` sincronizados com `workspace.json` via `loadNativeWorkspaceJson()` e repassados ao `RadialMenu`.
- **Automações nativas (`src/core/automationRunner.ts`, `src/components/AutomationsPanel.tsx`):** execução sequencial real no runtime Tauri para `open-app`, `open-folder`, `open-url`, `run-shortcut`, `wait-delay` e `insert-text`, com cancelamento imediato (`AbortController`) e relatório explícito para etapas ainda sem executor nativo.
- **Checks locais:** `npm run lint` `PASS`; `npm test` **112/112 PASS**; `npm run build` `PASS` (`1.82s`); `npm run check:budget` `PASS` (`entryJS=285.8 KB` / `89.9 KB` gzip, `entryCSS=23.6 KB`, `totalJS=767.7 KB`, `totalCSS=95.4 KB`).

### Integração local Windows & Validação Rust/Frontend — 24/12/2026 (`feature/saturnus-actio-rebranding`)
- **Frontend (Windows 11 / Node `v22.24.0`):** `npm ci` `PASS`; `npm run lint` `PASS`; `npm test` **107/107 PASS**; `npm run build` `PASS` (`1.82s`); `npm run check:budget` `PASS` (`entryJS=285.4 KB` / `89.8 KB` gzip, `entryCSS=23.6 KB`, `41` chunks, `totalJS=762.5 KB`, `totalCSS=95.4 KB`).
- **Backend Rust (`src-tauri/`, Rust `1.100.1`):** `cargo fmt --check` `PASS`; `cargo check --locked -j 2` `PASS`; `cargo test --locked -j 2` **34/34 PASS** (incluindo novo teste `clear_workspace_json_handles_missing_and_io_error` em `src-tauri/src/config.rs`); `cargo clippy --locked --all-targets -j 2 -- -D warnings` `PASS`.
- **Empacotamento Windows (`NSIS` / `MSI`) & Ícones:** build release pesado omitido localmente no Celeron J4125 / 7,8 GB RAM; validado via `Windows CI` no GitHub Actions.
- **Validação física Windows (`NOT RUN`):** teste interativo com mouse hold, atalho global, `WM_MOUSEWHEEL`, multi-monitor/DPI e confirmação jurídica da marca seguem pendentes.

### Revisão automática — 24/12/2026 (snapshot local, sem publicação)
- **Instalação reproduzível:** `npm ci --ignore-scripts --no-audit --no-fund` PASS (29 pacotes); os arquivos `package-lock.json` e `src-tauri/Cargo.lock` foram restaurados do repositório oficial, conferidos contra os manifestos e os hashes Git `6a29c937f7ac6a3fd57bd447e15c685311ab69f9` e `69554b714474d244ea80f9426c810b8b7cb6d768`. O ZIP recebido não continha nenhum dos três lockfiles, inclusive `bun.lock`.
- **Verificações atuais (Linux, Node 24):** `npm run lint` PASS; `npm test` **107/107 PASS** (6 novas regressões, zero falhas); `npm run build` PASS (130ms); `npm run check:budget` PASS (entryJS=285.4 KB (89.8 KB gzip), entryCSS=23.6 KB, chunks=41, totalJS=762.5 KB, totalCSS=95.4 KB).
- **Dados e privacidade:** tombstone antes de apagar; falhas de leitura/gravação da marca de migração impedem reimportação; dados legados/recovery preservados; cópias de migração privada sem histórico; importação e hidratação rejeitam coleções malformadas e versões incompatíveis; mensagem de sucesso só após persistência aplicável, sem ocultar falhas parciais de reset.
- **CI:** Rust com `--locked` nos testes e Clippy; release manual faz checkout do tag solicitado e usa `--verify-tag`. Nenhum workflow foi disparado, tag criada ou release publicada.
- **Limitações:** Rust/Cargo/Windows indisponíveis; testes nativos, instalação, execução dos workflows e teste visual ao vivo não rodados nesta rodada. A limpeza nativa agora diferencia arquivo inexistente de erro de I/O, mas precisa de validação Windows. A validação estrutural não substitui um schema completo de todos os campos. Marca legal não confirmada.
- **Preservado:** versão de base 0.4.0, identidade Saturnus Actio, URLs, identificadores de compatibilidade, licença Apache-2.0, zero novas dependências. Não republicar o tag v0.4.0 já existente. Próximo passo: integrar numa branch isolada, validar Windows CI e cenário real; escolher versão futura antes de qualquer release.

## Registro da revisão anterior (histórico; não representa novos testes)

**Fase atual:** Estabilização P0/P1, Otimização & Preparação para Release *(sobre base V8.0 / `v0.4.0`)*  
**Versão do aplicativo:** `0.4.0` (`package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` em paridade)  
**Licença:** `Apache-2.0`  
**Repositório remoto oficial:** `https://github.com/toliveiralima/orbit-actions` *(preservado; `saturnus-actio` ainda não existe)*  
**Ambiente da revisão anterior:** Linux container (Google AI Studio) — sem Git (`.git` ausente) e sem toolchain Rust/Cargo/Windows.

## 1. Status Real dos Checks (`2026-12-24`)
| Check | Comando / Ferramenta | Estado | Resultado |
|---|---|---|---|
| TypeScript / Lint | `npm run lint` (`tsc --noEmit`) | `PASS` | `0` erros |
| Testes unitários & regressão | `npm test` (`scripts/run-tests.mjs`) | `PASS` | `101 / 101` (`0` falhas, `0` ignorados) |
| Build frontend (produção forçada) | `npm run build` (`tsc --noEmit && vite build`) | `PASS` | `41` chunks, `297 ms` (`vite.config.ts` garante `NODE_ENV=production`) |
| Orçamento de bundle | `npm run check:budget` | `PASS` | `entryJS=284.1 KB` (`89.3 KB` gzip), `entryCSS=23.6 KB`, `totalJS=760.4 KB`, `totalCSS=95.4 KB` |
| Auditoria UX & temas (prévia web) | `playwright-cli` (Chromium headless) | `PASS` | `0` overflow / `0` corte em `1024×768`, `1280×720`, `1440×900`, `1920×1080`; 5 temas validados; `0` erros/warnings |
| Rust (`fmt`, `check`, `test`, `clippy`) | `cargo` em `src-tauri/` | `BLOCKED` | Toolchain Rust indisponível neste container Linux |
| Empacotamento Tauri / NSIS / MSI Windows | `npx tauri build --bundles nsis,msi` | `BLOCKED` | Requer Windows / GitHub Actions (`Windows CI`) |
| Validação física Windows 10/11 | Teste humano no desktop | `NOT RUN` | Pendente no ambiente local via Antigravity |

## 2. Lockfiles e Dependências
- `package-lock.json`: **restaurado e validado** nesta revisão; deve ser incluído na branch.
- `bun.lock`: ausente no ZIP recebido; não necessário para o fluxo npm adotado.
- `src-tauri/Cargo.lock`: **restaurado** do GitHub; validação Rust pendente.
- Dependências de runtime (`package.json`): `@tauri-apps/api`, `react`, `react-dom` (zero novas dependências adicionadas).

## 3. Estabilização P0/P1 & Conformidade (`2026-12-24`)
- **Migração e restauração (`src/core/legacyMigration.ts`, `workspaceStore.ts`, `platformAdapter.ts`):** tombstone de reset (`saturnus_actio_migration_state_v1`), preservação de payload corrompido em `*_recovery`, validação estrutural antes de migrar e estados explícitos (`reset`, `invalid-current`, `invalid-legacy`, `storage-unavailable`).
- **Privacidade e concorrência (`workspaceStore.ts`, `SettingsWorkspaceApp.tsx`):** `sanitizeWorkspaceForPersistence()` / `serializeWorkspaceForPersistence()` aplicados a persistência web, **9/9** gravações nativas, exportação e importação; fila `workspaceWrites`, guardas de revisão na hidratação/reset, `clearNativeWorkspaceJson(): Promise<boolean>` e validação `parseOrbitConfig` na importação de backup.
- **Release & launcher:** `release-draft.yml` verifica `check:budget`, paridade tag/versão e anexa `orbit-actions.exe` junto a `SHA256SUMS.txt`; `Abrir_Orbit_Actions.bat` usa checagem `tasklist` sem `taskkill /F`.
- **Bundle otimizado:** `vite.config.ts` garante `NODE_ENV=production` no build (`entryJS`: `496.3 KB` → **`283.2 KB`**, `−42.9%`; `totalJS`: `1105.6 KB` → **`759.4 KB`**, `−31.3%`).
- **Capturas e GIF atualizados (`docs/screenshots/`):** 5 PNGs e `orbit-radial-demo.gif` (`71 KB`, `480×555`, 12 frames) regenerados em Chromium headless; `RadialOverlayRuntime` (`src/App.tsx`) envolve o overlay em `LanguageProvider` e `getLocalizedDefaultActionText` traduz slots padrão em `en-US` sem mutar dados persistidos.

## 4. Pendências para CI / Windows / Git
1. Criar branch `feature/saturnus-actio-rebranding` no repositório Git local (`.git` ausente aqui).
2. Incluir os lockfiles restaurados na branch antes de executar `npm ci` / `--locked` no `Windows CI`.
3. Executar `cargo fmt --check && cargo check --locked && cargo test --locked && cargo clippy --locked --all-targets -- -D warnings` em `src-tauri/`.
4. Executar validação física Windows 10/11 (incl. `WM_MOUSEWHEEL` do **Saturnus Ring**, reset nativo, `Saturnus Private` em `%APPDATA%\OrbitActions\workspace.json`, e `beforeDevCommand` na porta `1420`).
