# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-07  
**Branch ativa de trabalho:** `feat/post-pub-evolution` (ramificada a partir de `origin/main` em `8b90edb`)  
**Fase atual:** Integração da UI do Google AI Studio (**Settings UI**, **Onboarding**, **4/6/8 posições**, **ícones customizados**) com novo backend nativo Rust (`config.rs`, `actions.rs`, `mouse_hold.rs`, `lib.rs`) na versão **`v0.2.0-alpha.1`**, todas as verificações automatizadas frontend e Rust em **`PASS`**, e instalador Windows NSIS empacotado localmente com checksums SHA-256 verificados.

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
| Execução nativa personalizada (`actions.rs`) | Implementado e Validado | Suporta `open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command` (sem shell), `global-search`. |
| Janela `settings` sob demanda (`lib.rs`, `capabilities/default.json`) | Implementado e Validado | Aberta pela bandeja (`Configurações...`) ou erro de ação; sincronizada via `orbit://config-updated`. |
| Build Release & Instalador NSIS (`v0.2.0-alpha.1`) | Empacotado | `orbit-actions.exe` (`PE Subsystem = 2`, `NotSigned`) e `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2,266,606` bytes) + `SHA256SUMS.txt`. |
| Testes ao vivo na sessão desktop (`WinSta0\Default`) | `NOT RUN` | Hook/UI visual/NSIS/multi-monitor aguardam validação interativa na sessão real do usuário. |
| Preparação Open Source & Apresentação Internacional | Concluído | `docs/OPEN-SOURCE-OPPORTUNITIES.md`, `docs/PROJECT-PRESENTATION.md`, `docs/RELEASE.md`, `docs/TESTING.md`, `README*`, `CHANGELOG.md`, `ROADMAP.md`, `SECURITY.md`, `.github/workflows/ci.yml`. |

## 3. Bloqueios e Limitações Conhecidas

- **Sessão isolada do agente:** validação interativa visual (`WinSta0\Default`), clique/arraste real do mouse, atalhos globais reais, múltiplos monitores/DPI reais e assistente NSIS permanecem `NOT RUN` até teste direto do usuário.
- **Binários sem assinatura digital:** `orbit-actions.exe` e o instalador NSIS estão `NotSigned` (SmartScreen exibirá aviso de editor desconhecido).
- **`.msi` omitido em `-alpha.1`:** WiX exige versão numérica sem sufixo pré-release.
- **Publicação e push pendentes de autorização:** nenhuma alteração foi enviada ao remoto (`git push`) nem publicada em GitHub Releases.

## 4. Próximo Passo

1. Revisar as alterações na branch local `feat/post-pub-evolution`.
2. Executar a validação interativa do instalador/aplicativo na sessão real do Windows (`docs/TESTING.md`, Seção 3).
3. Autorizar explicitamente:
   - Mesclagem de `feat/post-pub-evolution` em `main` e `git push origin main`.
   - Criação da **draft prerelease** `v0.2.0-alpha.1` no GitHub (`docs/RELEASE.md`, Seção 4).
   - Ativação das oportunidades open source já elegíveis (`GitHub Sponsors`, `CodeRabbit Open Source`, `SonarCloud`), conforme interesse do mantenedor (`docs/OPEN-SOURCE-OPPORTUNITIES.md`).
