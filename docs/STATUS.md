# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-08  
**Branch principal:** `main` (sincronizada com `origin/main` após integração da evolução `v0.2.0-alpha.1`)  
**Fase atual:** `v0.2.0-alpha.1` integrada na `main`, verificações automatizadas (`22/22` frontend, `23/23` Rust, `Windows CI` `47933711534`) e ciclo ao vivo do instalador NSIS (instalação, WebView2, janela `420×420`, instância única e desinstalação) em **`PASS`**, proteções GitHub configuradas e **Prerelease `v0.2.0-alpha.1`** publicada em `https://github.com/toliveiralima/orbit-actions/releases/tag/v0.2.0-alpha.1`.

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
