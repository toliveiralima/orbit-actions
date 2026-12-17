# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-17
**Branch principal:** `main` (sincronizada com `origin/main`)
**Fase atual:** **Prerelease `v0.2.0-alpha.2`** publicada em `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.2` (identidade visual oficial transparente, alinhamento ao portfólio `Lunar` preto + violeta, `Geist` + `JetBrains Mono` offline, página **Desenvolvedor / Developer** e verificação de ícones Windows), com `Windows CI` (PRs #10 e #11) e `Windows Draft Release` (run `50012108411`) em **`PASS`**.

## 0. Release `v0.2.0-alpha.2` — Identidade Visual e Página Desenvolvedor

- **Publicada em 2026-12-17T08:49:30Z** como Prerelease (`isDraft: false`, `isPrerelease: true`) em `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.2`, com artefatos reproduzíveis gerados no GitHub Actions (`Orbit.Actions_0.2.0-alpha.2_x64-setup.exe`, `2,554,306` bytes, SHA-256 `4d28db96e2a3de060e444f58cd4c0fcc50f9da764c90bfb17a9d659b7aa2712e`, e `SHA256SUMS.txt`).
- Originais oficiais importados do portfólio em modo somente leitura (`SHA-256` idênticos): logotipo Orbit Actions PNG e wordmark pessoal SVG. O Orbit Actions não possui vetor original no projeto do portfólio; os formatos de ícone (`16` a `1024 px` PNG, `.ico` multirresolução e `.icns`) são derivados via CLI oficial do Tauri de um recorte fiel transparente da marca.
- Marcas transparentes em Lunar e Alchemy, nos READMEs, favicon, bandeja, executável e instalador/desinstalador NSIS (`installerIcon` / `uninstallerIcon`). `src-tauri/build.rs` monitora `icons/` (`cargo:rerun-if-changed=icons`) e `scripts/check-windows-icons.mjs` valida os 6 frames ICO embutidos no `.exe` e no instalador NSIS (também integrado ao `release-draft.yml`).
- Identidade alinhada ao portfólio: `Lunar` usa preto (`#000000`), superfícies neutras (`#121212`/`#1A1A1A`) e violeta (`#A78BFA`/`#C4B5FD`); `Alchemy` preserva o dourado. Fontes locais `Geist` e `JetBrains Mono` empacotadas em `public/fonts/` com licenças SIL OFL 1.1 em `THIRD_PARTY_NOTICES.md`. Navegação reinicia a rolagem ao trocar de seção e `Preferências` evita corte da prévia radial (`preferences-layout`).
- Nova seção **Desenvolvedor / Developer** em PT-BR e EN, com links externos permitidos por allowlist no backend (`open_developer_link`) e versão consultada dinamicamente pela API Tauri (`useAppVersion`).
- Validação final em 17/12 para `v0.2.0-alpha.2`: `PASS` para `tsc --noEmit`, `26/26` testes frontend (`tests/branding.test.ts` incluso), build Vite (`67` módulos), `cargo fmt --check`, `cargo check`, `28/28` testes Rust, `cargo clippy --locked --all-targets -- -D warnings`, build Tauri NSIS (`2.44 MiB`, SHA-256 local `733c32f1d1e8afa71f1bd4960d11bbf58b921f12e2acb747d7dc88ae991efea4`) e `node scripts/check-windows-icons.mjs` (`6/6` frames ICO no `orbit-actions.exe` e no setup NSIS).
- Limitações conhecidas mantidas: MSI `BLOCKED` pelo sufixo alfanumérico `alpha.2` incompatível com o WiX; LinkedIn retornou HTTP 999 à consulta automatizada (URL conferida no portfólio); ciclo completo de instalação/desinstalação NSIS da `v0.2.0-alpha.2` permanece `NOT RUN` até validação ao vivo antes de publicar a draft prerelease.

## 1. Resumo da Sincronização e Ambiente

- **Repositório remoto (`https://github.com/toliveiralima/orbit-actions`):** `PUBLIC`, licença `Apache-2.0`, 8 tópicos, `0` stars, `0` forks, `0` issues, `0` PRs, `Windows CI` aprovado na `main` (`8b90edb`, run `47756060107`), 1 draft prerelease existente (`v0.1.0-alpha.1`).
- **Commit de evolução AI Studio incorporado (`8b90edb`):** trouxe 35 arquivos frontend (`src/core/*`, `src/components/*`, `src/styles/desktop.css`, `tests/*.test.ts`, `docs/AI-STUDIO-HANDOFF.md`) com zero novas dependências e `src-tauri/` originalmente intacto.
- **Hardware & Toolchain observados:** Windows 11 Home 26H2 · Intel Celeron J4125 (4 núcleos) · 7,8 GB RAM · Node `v26.13.1` (`npm.cmd 11.20.0`) · Rust `1.100.1` · VS 2022 C++ Build Tools (`vcvars64.bat`).

## 2. Estado dos Módulos (`v0.2.0-alpha.1`)

| Item | Estado | Observação |
| :--- | :---: | :--- |
| Frontend (`src/`, `src/core/`, `src/components/`) | Integrado e Validado | `npm.cmd run lint` (`PASS`), `npm.cmd test` (`22/22 PASS`), `npm.cmd run build` (`PASS`). |
| Persistência local Rust (`src-tauri/src/config.rs`) | Implementado e Validado | Escrita atômica em `%APPDATA%\OrbitActions\config.json`, sanitização de bounds/ícones e fallback seguro. |
| Ativação dinâmica (`mouse_hold.rs`, `lib.rs`) | Implementado e Validado | Suporta `right-hold` (`120–600 ms`, `4–32 px`), `middle-click`, `xbutton1`, `xbutton2` e registro dinâmico de atalho global (`Code::ContextMenu` incluso). |
| Execução nativa personalizada (`actions.rs`) | Implementado e Validado | Suporta `open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command` (sem shell), `global-search`, com pré-validação síncrona (`validate_ring_action`). |
| Janela `settings` sob demanda (`lib.rs`, `capabilities/default.json`) | Implementado e Validado | Aberta pela bandeja (`Configurações...`) ou erro de ação; tooltip dinâmico na bandeja e sincronização via `orbit://config-updated`. |
| Build Release & Instalador NSIS (`v0.2.0-alpha.1`) | Empacotado | `orbit-actions.exe` (`10,294,784` bytes, `PE Subsystem = 2`, `NotSigned`) e `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2,265,789` bytes) + `SHA256SUMS.txt`. |
| Testes ao vivo na sessão desktop (`WinSta0\Default`) | Parcial (`PASS` / `NOT RUN`) | Instalação NSIS, atalho, registro Uninstall, WebView2 (`12` procs), janela `420×420` + bandeja/atalho, instância única e desinstalação limpa em `PASS`; interação física humana com mouse/teclado/multi-monitor permanece `NOT RUN`. |
| Auditoria Fase 0+1, Hardening Fase 2 & `ORBIT-019` | Validado e Integrado na `main` | `50/50` testes automatizados em `PASS` (`23/23` frontend, `27/27` Rust, `clippy` 0 warnings, `npm audit` 0 vulns); bloqueio de scripts/launchers/UNC, sanitização MIME/SVG no Rust, RAII guard, `MoveThrottle` (`16 ms`), `capabilities` mínimas (`core:default`, `core:event:default`), shutdown limpo do hook (`WM_QUIT`) e distinção `safe-center` vs `outside-ring`. |
| Linha de Base de Desempenho & Portfólio (`docs/PERFORMANCE.md`, `CASE-STUDY.md`, `INTERVIEW-GUIDE.md`) | Validado e Integrado na `main` | Benchmark real em 3 execuções (`d347dec` release `--autostart` no Celeron J4125): `orbit-actions.exe` `9.71 MB`, Rust `5.70 MB` priv + `6` WebView2 `~123.87 MB` priv (`~129.56 MB` total priv), CPU repouso `0.62–0.70%`, warm boot `1.42–1.94s`, `0` órfãos; Estudo de Caso bilíngue e Guia de Entrevistas publicados. |
| GitHub CI, Segurança & Prerelease `v0.2.0-alpha.1` | Publicada (Prerelease) | `.github/dependabot.yml`, `.github/workflows/ci.yml` (`PASS`), `.github/workflows/release-draft.yml`, alertas Dependabot/secret scanning/Discussions e prerelease `v0.2.0-alpha.1` publicada. |

## 3. Bloqueios e Limitações Conhecidas

- **Sessão isolada do agente:** validação interativa visual (`WinSta0\Default`), clique/arraste real do mouse, atalhos globais reais, múltiplos monitores/DPI reais e assistente NSIS permanecem `NOT RUN` até teste direto do usuário.
- **Binários sem assinatura digital:** `orbit-actions.exe` e o instalador NSIS estão `NotSigned` (SmartScreen exibirá aviso de editor desconhecido).
- **`.msi` omitido em `-alpha.1`:** WiX exige versão numérica sem sufixo pré-release.
- **Serviços externos pessoais:** habilitação de `GitHub Sponsors`, `CodeRabbit Open Source` e `SonarCloud` depende do login/OAuth pessoal do mantenedor.

## 4. Próximo Passo

1. Validar fisicamente com o mouse/teclado na instância ativa na bandeja (`orbit-actions.exe`) os fluxos da Seção 4 de `docs/TESTING.md` (`ORBIT-042`) e capturar screenshots limpos / GIF curto para o `README.md` (`ORBIT-046`).
2. Avaliar otimizações mensuráveis (`lto = "thin"` / `strip = true`, code-splitting da tela Settings) comparando antes/depois em `docs/PERFORMANCE.md` e preparar a próxima prerelease (`v0.2.0-alpha.2`) após validação ao vivo.
3. Conectar opcionalmente `GitHub Sponsors`, `CodeRabbit Open Source` e `SonarCloud` na conta do mantenedor (`docs/OPEN-SOURCE-OPPORTUNITIES.md`).

## 2026-12-17 — Ações prontas e teste seguro

Em Meu anel, selecione uma posição, escolha uma ação pronta e confirme a substituição. A biblioteca local usa os tipos de ação existentes, sem novos serviços ou migração. O teste de 380 px apenas simula a escolha. A janela real continua executando ações. O aviso de gravação aguarda o resultado da persistência.

Validação manual pendente em Windows: testar busca por “print” e “aba fechada”, cancelar sem modificar a posição, substituir e reabrir as configurações. Simular uma captura sem abrir o recorte, depois testar pelo anel real. Verificar falha de gravação e navegação com teclado em 125% e 150%.
