# Saturnus Actio — Validation Report (`v0.6.0` Draft Prerelease)

### Preparação da Draft Prerelease `v0.6.0` — 25/12/2026 (`release/v0.6.0`)
- **Paridade `0.6.0`:** manifestos e lockfiles atualizados; validação física no Windows permanece `NOT RUN` até teste do instalador gerado no draft.

### Executor Nativo Seguro `open-file` — 25/12/2026 (`feat/native-open-file`)
- **Frontend:** `npm run lint` `PASS`; `npm test` **115/115 PASS**; `npm run build` `PASS`; `npm run check:budget` `PASS` (`entryJS=286.3 KB` / `90.0 KB` gzip, `entryCSS=23.6 KB`, `totalJS=770.6 KB`, `totalCSS=95.4 KB`).
- **Backend Rust (`src-tauri/`):** `cargo fmt --check` `PASS`; `cargo test --locked -j 2` **36/36 PASS** (inclui `validates_safe_open_file_paths`); `cargo clippy --locked --all-targets -j 2 -- -D warnings` `PASS`.

### Executores Win32 Adicionais de Automação — 24/12/2026 (`feat/win32-automation-executors`)
- **Frontend:** `npm run lint` `PASS`; `npm test` `PASS`; `npm run build` `PASS`; `npm run check:budget` `PASS` (`entryJS=285.9 KB` / `89.9 KB` gzip, `entryCSS=23.6 KB`, `totalJS=769.8 KB`, `totalCSS=95.4 KB`).
- **Backend Rust (`src-tauri/`):** `cargo fmt --check` `PASS`; `cargo test --locked -j 2` **35/35 PASS** (inclui `parses_media_and_volume_virtual_keys`); `cargo clippy --locked --all-targets -j 2 -- -D warnings` `PASS`.

### Release Oficial `v0.5.1` Publicada — 24/12/2026 (`main` @ `59e93bc`)
- **Validação & Publicação:** aprovada pelo mantenedor e publicada oficialmente (`isDraft: false`, `isPrerelease: false`, `publishedAt: 2026-12-24T09:07:54Z`) em `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1`.

### Draft Prerelease `v0.5.1` — 24/12/2026 (`main` @ `2f2f8ed`)
| Check | Comando / Workflow | Estado | Resultado |
|---|---|---|---|
| `Windows CI` (PR #47) | `ci.yml` (`51523022003`) | `PASS` | `4m58s` (frontend `112/112`, Rust `fmt/clippy/test --locked`, NSIS, `check-windows-icons.mjs`, smoke install/uninstall) |
| `Windows Draft Release` (`v0.5.1`) | `release-draft.yml` (`51523861423`) | `PASS` | `5m34s`, `isDraft: true`, `isPrerelease: true`; `NSIS` (`2,468,316` B), `MSI` (`3,510,272` B), `orbit-actions.exe` (`9,788,928` B), `SHA256SUMS.txt` (`289` B) |
| Validação física Windows 10/11 | Instalador `v0.5.1`, dwell, automações, mouse hold, `WM_MOUSEWHEEL`, multi-monitor/DPI | `NOT RUN` | Aguardando sessão interativa do mantenedor antes de publicar fora de `draft` |

### Preparação da Draft Prerelease `v0.5.0` — 24/12/2026 (`release/v0.5.0`)
- **Paridade `0.5.0`:** `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` e `src-tauri/Cargo.lock` atualizados; validação física no Windows permanece `NOT RUN` até teste do instalador gerado no draft.

### Evolução Nativa: Dwell Activation & Executor de Automações — 24/12/2026 (`feat/native-automations-and-overlay-dwell`)
| Check | Comando | Estado | Resultado |
|---|---|---|---|
| TypeScript / Lint | `npm run lint` | `PASS` | `0` erros |
| Testes unitários & regressão (Frontend) | `npm test` | `PASS` | `112 / 112` aprovados (`+5` em `tests/automationRunner.test.ts`) |
| Build de produção (Frontend) | `npm run build` | `PASS` | `1.82s`, `41` chunks |
| Orçamento de bundle | `npm run check:budget` | `PASS` | `entryJS=285.8 KB` (`89.9 KB` gzip), `entryCSS=23.6 KB`, `totalJS=767.7 KB`, `totalCSS=95.4 KB` |
| Teste físico interativo Windows 10/11 | Dwell no overlay real, execução nativa de fluxos, mouse hold, `WM_MOUSEWHEEL` | `NOT RUN` | Pendente de sessão interativa do mantenedor |

### Integração local Windows & Validação Rust/Frontend — 24/12/2026 (`feature/saturnus-actio-rebranding`)
| Check | Comando | Estado | Resultado |
|---|---|---|---|
| Instalação reproduzível | `npm ci` | `PASS` | `30` pacotes restaurados em Windows (`Node v22.24.0`) |
| TypeScript / Lint | `npm run lint` | `PASS` | `0` erros |
| Testes unitários & regressão (Frontend) | `npm test` | `PASS` | `107 / 107` aprovados (`0` falhas) |
| Build de produção (Frontend) | `npm run build` | `PASS` | `1.82s`, `41` chunks |
| Orçamento de bundle | `npm run check:budget` | `PASS` | `entryJS=285.4 KB` (`89.8 KB` gzip), `entryCSS=23.6 KB`, `totalJS=762.5 KB`, `totalCSS=95.4 KB` |
| Formatação Rust | `cargo fmt --check` | `PASS` | `0` divergências |
| Check Rust | `cargo check --locked -j 2` | `PASS` | `0` erros (`Rust 1.100.1`) |
| Testes unitários Rust | `cargo test --locked -j 2` | `PASS` | `34 / 34` aprovados (inclui `clear_workspace_json_handles_missing_and_io_error`) |
| Clippy Rust | `cargo clippy --locked --all-targets -j 2 -- -D warnings` | `PASS` | `0` warnings |
| Build NSIS / MSI & `check-windows-icons.mjs` | `Windows CI` (PR) | `NOT RUN` (local omitido por hardware; delegado ao CI) | Build pesado release não executado no Celeron J4125 / 7,8 GB RAM |
| Teste físico interativo Windows 10/11 | Mouse hold, atalho global, `WM_MOUSEWHEEL`, multi-monitor/DPI | `NOT RUN` | Pendente de sessão interativa do mantenedor |

### Revisão automática — 24/12/2026 (snapshot local, sem publicação)
- **Instalação reproduzível:** `npm ci --ignore-scripts --no-audit --no-fund` PASS (29 pacotes); os arquivos `package-lock.json` e `src-tauri/Cargo.lock` foram restaurados do repositório oficial, conferidos contra os manifestos e os hashes Git `6a29c937f7ac6a3fd57bd447e15c685311ab69f9` e `69554b714474d244ea80f9426c810b8b7cb6d768`. O ZIP recebido não continha nenhum dos três lockfiles, inclusive `bun.lock`.
- **Verificações atuais (Linux, Node 24):** `npm run lint` PASS; `npm test` **107/107 PASS** (6 novas regressões, zero falhas); `npm run build` PASS (130ms); `npm run check:budget` PASS (entryJS=285.4 KB (89.8 KB gzip), entryCSS=23.6 KB, chunks=41, totalJS=762.5 KB, totalCSS=95.4 KB).
- **Dados e privacidade:** tombstone antes de apagar; falhas de leitura/gravação da marca de migração impedem reimportação; dados legados/recovery preservados; cópias de migração privada sem histórico; importação e hidratação rejeitam coleções malformadas e versões incompatíveis; mensagem de sucesso só após persistência aplicável, sem ocultar falhas parciais de reset.
- **CI:** Rust com `--locked` nos testes e Clippy; release manual faz checkout do tag solicitado e usa `--verify-tag`. Nenhum workflow foi disparado, tag criada ou release publicada.
- **Limitações:** Rust/Cargo/Windows indisponíveis; testes nativos, instalação, execução dos workflows e teste visual ao vivo não rodados nesta rodada. A limpeza nativa agora diferencia arquivo inexistente de erro de I/O, mas precisa de validação Windows. A validação estrutural não substitui um schema completo de todos os campos. Marca legal não confirmada.
- **Preservado:** versão de base 0.4.0, identidade Saturnus Actio, URLs, identificadores de compatibilidade, licença Apache-2.0, zero novas dependências. Não republicar o tag v0.4.0 já existente. Próximo passo: integrar numa branch isolada, validar Windows CI e cenário real; escolher versão futura antes de qualquer release.

## Registro da revisão anterior (histórico; não representa novos testes)

## 1. Validações da Rodada de Estabilização P0/P1 (`2026-12-24`)

| Verificação | Comando / Método | Resultado | Evidência / Observação |
|---|---|---|---|
| Testes unitários, marca, migração e privacidade | `npm test` | `PASS` | `101 / 101` aprovados (`0` falhas, `0` ignorados), incluindo testes P0/P1 e localização `en-US` não destrutiva dos slots padrão |
| TypeScript / Lint estático | `npm run lint` (`lint_applet`) | `PASS` | `tsc --noEmit` com `0` erros |
| Build de produção frontend | `npm run build` (`compile_applet`) | `PASS` | `41` chunks, `297 ms` (`vite.config.ts` garante `NODE_ENV=production`) |
| Orçamento de bundle (Celeron J4125) | `npm run check:budget` | `PASS` | `entryJS=284.1 KB` (`89.3 KB` gzip, antes `496.3 KB` / `149.7 KB` gzip em build dev herdado), `entryCSS=23.6 KB`, `totalJS=760.4 KB` (antes `1105.6 KB`), `totalCSS=95.4 KB` |
| Auditoria UX multi-viewport (`1024×768`–`1920×1080`) | Headless Chromium (`playwright-cli`) | `PASS` | `overflowX: false` e `clipped: []` em todos os 4 viewports; `0` erros e `0` avisos de console |
| Auditoria de temas (`lunar`, `alchemy`, `light`, `system`, `high-contrast`) e i18n do overlay | Headless Chromium (`playwright-cli`) | `PASS` | Todos os 5 temas validados; `?view=radial` confirmado em `en-US` (`Copy`..`Open link`, `Release or click`) e `Aparência` Alchemy com `"Escolha um slot"` em 1 linha |
| Capturas e GIF atualizados (`docs/screenshots/`) | Headless Chromium (`playwright-cli`) + `ffmpeg` | `PASS` | 5 PNGs e `orbit-radial-demo.gif` (`71 KB`, `480×555`, 12 frames, antes `432 KB` com marca legada) atualizados e inspecionados |
| Qualidade Rust (`cargo fmt/check/test/clippy`) | Toolchain Rust/Cargo | `BLOCKED` | `cargo` não está instalado neste container Linux |
| Build desktop Tauri v2 / NSIS / MSI | `npx tauri build --bundles nsis,msi` | `BLOCKED` | Requer Windows + toolchain Rust + WebView2 SDK + `package-lock.json`/`Cargo.lock` |
| Branch Git (`feature/saturnus-actio-rebranding`) | Git CLI | `BLOCKED` | `.git` ausente neste container Linux |
| Teste ao vivo em Windows 10/11 físico | Mouse hold, atalho global, `WM_MOUSEWHEEL`, tray, multi-monitor, reset/privacidade nativa | `NOT RUN` | Deve ser executado no ambiente Windows local via Antigravity |

## 2. Histórico Preservado — Consolidação (`95/95`) & V5.0 (`50/50`)

- **Consolidação `2026-12-24`:** `95/95 PASS`, `beforeDevCommand` corrigido para `dev:tauri` (`1420`), 5 componentes consolidados em `SaturnusLogo.tsx`, `OrbitSearchModal` limpo.
- **V5.0 `2026-12-17`:** `50/50 PASS`, `entryJS=469.2 KB`, `entryCSS=15.1 KB`, `totalCSS=53.9 KB`, validação visual em `1440×900` e `1280×720`.

## 3. Defeitos Encontrados e Corrigidos nesta Rodada
1. **Reimportação silenciosa após reset (`legacyMigration.ts`):** corrigida com tombstone persistente `saturnus_actio_migration_state_v1`, preservando chaves legadas para rollback.
2. **Sobrescrita de payload corrompido (`legacyMigration.ts` / `workspaceStore.ts`):** dados inválidos agora são preservados em `*_recovery` com tentativa segura de recuperação via backup válido.
3. **Vazamento de `promptHistory`/`clipboardHistory` nas 9 chamadas nativas (`SettingsWorkspaceApp.tsx`):** centralizado em `serializeWorkspaceForPersistence()` com fila `workspaceWrites` e guardas contra race condition.
4. **React 19 dev build no bundle de produção (`vite.config.ts`):** corrigido garantindo `NODE_ENV=production` no comando `build` (`−42.8%` no `entryJS`).
5. **Desalinhamento em `SHA256SUMS.txt` (`release-draft.yml`) e `taskkill /F` (`Abrir_Orbit_Actions.bat`):** corrigidos (`$exe.FullName` anexado + guarda tag/versão + checagem `tasklist`).
6. **Polimentos finais de UX, i18n e mídia:** `getLocalizedDefaultActionText` + `LanguageProvider` no `RadialOverlayRuntime` (`src/App.tsx`) corrigiram o overlay `?view=radial` em `en-US` sem mutar dados salvos; `"Escolha um slot"` eliminou a quebra em 2 linhas na prévia compacta de `Aparência`; `docs/screenshots/orbit-radial-demo.gif` foi regravado com a marca **Saturnus Actio** (`432 KB` → `71 KB`, `−83.5%`).
7. **Correção factual de lockfiles:** `bun.lock` (`28679` bytes) está presente na raiz; apenas `package-lock.json` e `src-tauri/Cargo.lock` estão ausentes neste snapshot.
