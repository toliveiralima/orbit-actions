# Saturnus Actio — Antigravity & Codex Handoff Package (`v0.5.1` Draft Prerelease)

### Draft Prerelease `v0.5.1` Gerada — 24/12/2026 (`main` @ `2f2f8ed`)
- **PRs integrados:** #44 (`972a12d`), #45 (`a9fc387` — dwell no overlay + executor nativo de automações), #46 (`ef80859`), #47 (`2f2f8ed` — fix CRLF `release-draft.yml` + `0.5.1`).
- **`Windows Draft Release` (`v0.5.1`, run `51523861423`):** `PASS` (`isDraft: true`, `isPrerelease: true`) com `Saturnus.Actio_0.5.1_x64-setup.exe`, `Saturnus.Actio_0.5.1_x64_en-US.msi`, `orbit-actions.exe` e `SHA256SUMS.txt`.
- **Pendências humanas/externas:** validação física no Windows 10/11 (`NOT RUN`), autorização explícita para publicação definitiva de `v0.5.1`, retorno da SignPath Foundation e confirmação jurídica da marca.

### Integração local Windows & Validação Rust/Frontend — 24/12/2026 (`feature/saturnus-actio-rebranding`)
- **Frontend:** `npm ci` `PASS`; `npm run lint` `PASS`; `npm test` **107/107 PASS**; `npm run build` `PASS` (`1.82s`); `npm run check:budget` `PASS` (`entryJS=285.4 KB` / `89.8 KB` gzip, `entryCSS=23.6 KB`, `41` chunks, `totalJS=762.5 KB`, `totalCSS=95.4 KB`).
- **Backend Rust (`src-tauri/`):** `cargo fmt --check` `PASS`; `cargo check --locked -j 2` `PASS`; `cargo test --locked -j 2` **34/34 PASS** (com novo teste `clear_workspace_json_handles_missing_and_io_error` em `src-tauri/src/config.rs`); `cargo clippy --locked --all-targets -j 2 -- -D warnings` `PASS`.
- **Empacotamento Windows:** delegado ao `Windows CI` no PR (build pesado omitido no Celeron J4125 / 7,8 GB RAM). Validação física interativa no Windows (`NOT RUN`) e confirmação jurídica da marca permanecem pendentes.

### Revisão automática — 24/12/2026 (snapshot local, sem publicação)
- **Instalação reproduzível:** `npm ci --ignore-scripts --no-audit --no-fund` PASS (29 pacotes); os arquivos `package-lock.json` e `src-tauri/Cargo.lock` foram restaurados do repositório oficial, conferidos contra os manifestos e os hashes Git `6a29c937f7ac6a3fd57bd447e15c685311ab69f9` e `69554b714474d244ea80f9426c810b8b7cb6d768`. O ZIP recebido não continha nenhum dos três lockfiles, inclusive `bun.lock`.
- **Verificações atuais (Linux, Node 24):** `npm run lint` PASS; `npm test` **107/107 PASS** (6 novas regressões, zero falhas); `npm run build` PASS (130ms); `npm run check:budget` PASS (entryJS=285.4 KB (89.8 KB gzip), entryCSS=23.6 KB, chunks=41, totalJS=762.5 KB, totalCSS=95.4 KB).
- **Dados e privacidade:** tombstone antes de apagar; falhas de leitura/gravação da marca de migração impedem reimportação; dados legados/recovery preservados; cópias de migração privada sem histórico; importação e hidratação rejeitam coleções malformadas e versões incompatíveis; mensagem de sucesso só após persistência aplicável, sem ocultar falhas parciais de reset.
- **CI:** Rust com `--locked` nos testes e Clippy; release manual faz checkout do tag solicitado e usa `--verify-tag`. Nenhum workflow foi disparado, tag criada ou release publicada.
- **Limitações:** Rust/Cargo/Windows indisponíveis; testes nativos, instalação, execução dos workflows e teste visual ao vivo não rodados nesta rodada. A limpeza nativa agora diferencia arquivo inexistente de erro de I/O, mas precisa de validação Windows. A validação estrutural não substitui um schema completo de todos os campos. Marca legal não confirmada.
- **Preservado:** versão de base 0.4.0, identidade Saturnus Actio, URLs, identificadores de compatibilidade, licença Apache-2.0, zero novas dependências. Não republicar o tag v0.4.0 já existente. Próximo passo: integrar numa branch isolada, validar Windows CI e cenário real; escolher versão futura antes de qualquer release.

## Registro da revisão anterior (histórico; não representa novos testes)

## 1. Estado Atual do Repositório
- **Base:** **Saturnus Actio `v0.4.0`** *(evolução de Orbit Actions; protocolos V4.0, V5.0, V8.0 e Assistente Offline preservados)*.
- **Zero novas dependências:** nenhuma biblioteca npm ou crate Cargo adicional foi adicionada.
- **Identificadores preservados:** `io.github.toliveiralima.orbit-actions`, crate/exe `orbit-actions`, `%APPDATA%\OrbitActions\`, eventos `orbit://*`, mutex `Local\OrbitActions_SingleInstance`, chave `HKCU\...\Run\OrbitActions`, URL `https://github.com/toliveiralima/orbit-actions` e chaves legadas `orbit_actions_*`.
- **Checks executados neste ambiente Linux (`2026-12-24`):**
  - `npm run lint` (`tsc --noEmit`): `PASS`
  - `npm test`: `PASS` (`101 / 101`)
  - `npm run build`: `PASS` (`tsc --noEmit && vite build`, `297 ms`, `41` chunks, `NODE_ENV=production` garantido em `vite.config.ts`)
  - `npm run check:budget`: `PASS` (`entryJS=284.1 KB` / `89.3 KB` gzip, `entryCSS=23.6 KB`, `totalJS=760.4 KB`, `totalCSS=95.4 KB`)
  - UX & capturas Chromium headless (`playwright-cli`): `PASS` (`0` erros/warnings, `0` overflow em `1024×768`–`1920×1080`, 5 temas + overlay `en-US` ok, 5 PNGs + GIF `71 KB` atualizados)
  - Rust (`cargo fmt/check/test/clippy`) & build Tauri/NSIS/MSI: `BLOCKED` (sem toolchain Rust neste container Linux)
  - Branch Git (`feature/saturnus-actio-rebranding`): `BLOCKED` (`.git` ausente neste container Linux)
  - Validação física Windows 10/11: `NOT RUN`

## 2. Alterações Principais desta Estabilização P0/P1
- `src/core/legacyMigration.ts`: tombstone persistente (`saturnus_actio_migration_state_v1`), preservação de payload corrompido em `*_recovery`, validadores estruturais (`isValidOrbitConfigCandidate`, `isValidWorkspaceCandidate`) e estados explícitos (`reset`, `invalid-current`, `invalid-legacy`, `storage-unavailable`).
- `src/core/workspaceStore.ts`: `sanitizeWorkspaceForPersistence()` e `serializeWorkspaceForPersistence()` centralizando limpeza de `promptHistory`/`clipboardHistory` (persistência web/nativa, exportação e prévia de importação); backup protegido contra sobrescrita por JSON corrompido; `clearWorkspaceState()` registra supressão pós-reset sem apagar chaves legadas.
- `src/core/platformAdapter.ts`: `loadInitialConfig()` com validação estrutural + `configRecovery`; `clearDemoConfig()` registra supressão pós-reset; `clearNativeWorkspaceJson()` retorna `Promise<boolean>`.
- `src/components/SettingsWorkspaceApp.tsx`: fila sequencial `workspaceWrites` + `workspaceRevision`, todas as 9 gravações nativas passando por `serializeWorkspaceForPersistence()`, guardas de revisão na hidratação/reset, `handleResetDefaults` checando `clearNativeWorkspaceJson()` antes de limpar cache local, e importação de backup validada por `parseOrbitConfig`.
- `vite.config.ts`: força `NODE_ENV=production` durante `vite build` (`entryJS`: `496.3 KB` → `283.2 KB`, `−42.9%`).
- `.github/workflows/release-draft.yml`: adiciona `check:budget`, verificação de paridade tag/versão e anexa `orbit-actions.exe` para paridade `1:1` com `SHA256SUMS.txt`.
- `Abrir_Orbit_Actions.bat`: remove `taskkill /F` e verifica `tasklist` antes de abrir.
- `src/App.tsx`, `src/data/defaultActions.ts`, `src/components/ActionSlot.tsx`, `src/components/RadialMenu.tsx`: `LanguageProvider` no overlay radial (`?view=radial`), tradução somente-exibição `getLocalizedDefaultActionText` para slots padrão em `en-US` sem mutar config, e `"Escolha um slot"` em 1 linha na prévia `Aparência`.
- `docs/screenshots/*`: 5 PNGs e `orbit-radial-demo.gif` (`71 KB`, `480×555`, 12 frames) atualizados a partir da prévia web em Chromium headless.
- `tests/saturnusBrandAndMigration.test.ts`: +6 testes de regressão P0/P1 e i18n (`101/101 PASS`).

## 3. Pontos de Atenção e Riscos
1. **Lockfiles ausentes:** este snapshot possui `bun.lock` na raiz, mas não possui `package-lock.json` nem `src-tauri/Cargo.lock`. Como `ci.yml` e `release-draft.yml` usam `npm ci` (e Rust exige `--locked` quando desejado), regenere/sincronize esses dois lockfiles no repositório Git principal.
2. **Marca e URLs:** disponibilidade jurídica de **Saturnus Actio** não confirmada. Não altere `https://github.com/toliveiralima/orbit-actions` antes do renomeio real no GitHub.
3. **Sem alterações em `src-tauri/src/*.rs`:** lógica Win32 nativa preservada; conferir no Windows real se `clear_workspace_state` e `save_workspace_state` retornam `Err` limpo em caso de falha de disco/permissão.

## 4. Handoff Git, Validação Nativa e Rollback (Antigravity / Codex no Windows)
```bash
# 1. Criar branch isolada no repositório Git local
git checkout main && git pull --ff-only
git checkout -b feature/saturnus-actio-rebranding

# 2. Revisar alterações, lockfiles e validar frontend + Rust
git status && git diff --stat
npm run lint && npm test && npm run build && npm run check:budget
cd src-tauri && cargo fmt --check && cargo check --locked && cargo test --locked && cargo clippy --locked --all-targets -- -D warnings && cd ..

# 3. Empacotar e validar ícones embutidos no Windows
npx tauri build --bundles nsis,msi
node scripts/check-windows-icons.mjs

# 4. Rollback rápido se necessário (antes do merge em main)
git checkout main && git branch -D feature/saturnus-actio-rebranding
```
- **Rollback de dados do usuário:** chaves legadas `orbit_actions_*` no `localStorage` e `%APPDATA%\OrbitActions\` permanecem intactos; voltar para a `v0.4.0` anterior preserva 100% dos dados.
