# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-06  
**Fase atual:** Preparação profissional para publicação no GitHub (`v0.1.0-alpha.1` — `toliveiralima/orbit-actions`), aguardando decisões finais do mantenedor (licença, redistribuição dos ZIPs e autenticação `gh`).

## 1. Resumo da Auditoria do Ambiente

- **Sistema operacional:** Windows 11 Home 26H2 (Build `26300.9974`, 64-bit / AMD64).
- **Hardware:** Intel Celeron J4125 @ 2,00 GHz (4 núcleos) · 7,8 GB RAM (~1,4 GB livre durante a auditoria) · GPU Intel UHD Graphics 600 · `C:\` 122,3 GB livres · `D:\` 103,2 GB livres.
- **Ferramentas disponíveis:**
  - Google Antigravity App `44.9.1` (instalado e operacional; `agy.exe` presente em `~/.gemini/bin/`).
  - Git `2.56.1.windows.1` (pronto; `user.name` e `user.email` globais ainda não definidos).
  - Node.js `v26.13.1` e `npm.cmd` `11.20.0` (prontos; em PowerShell usar `npm.cmd` devido à política de execução de `npm.ps1`).
  - Microsoft Edge WebView2 Runtime `158.0.4370.61` (pronto).
  - Rust toolchain (`stable-x86_64-pc-windows-msvc`): `rustc 1.100.1`, `cargo 1.100.1`, `rustfmt 1.11.0`, `clippy 0.1.100` (instalados).
  - Microsoft Visual Studio 2022 C++ Build Tools (`C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools`) + `Windows Kits\10` (instalados).
- **Adiados para pós-PoC:** JetBrains RustRover (licença gratuita Non-Commercial), ACP/MCP JetBrains e `gh` CLI (fase de publicação no GitHub).

## 2. Estado dos Itens de Configuração

| Item | Estado | Observação |
| :--- | :--- | :--- |
| Workspace mínimo (`AGENTS.md`, `README.md`, `DESIGN.md`, `docs/`, `.github/`, `.gitignore`, `.editorconfig`) | Configurado e Validado | Estrutura enxuta criada sem código de aplicativo. |
| 7 Skills em `.agents/skills/` (`orbit-plan`, `orbit-design`, `orbit-build`, `orbit-fix`, `orbit-quality`, `orbit-release`, `orbit-community`) | Configurado e Validado | Frontmatter YAML e seções operacionais verificados. |
| Entrega oficial do Google Stitch (`docs/design/references/stitch_orbit_actions_interface_design.zip`) | Configurado e Validado | Preservado intacto (`79.259` bytes, 11 telas HTML + `orbit_actions_saturn_design_system.md`); análise e tokens registrados em `DESIGN.md`. |
| Referências conceituais anteriores (`docs/design/references/Orbit_Actions_Referencias_Stitch.zip`) | Validado | Preservado intacto (`1.104.240` bytes) como histórico conceitual. |
| Ajustes de design + escolha de arquitetura desktop | Configurado e Validado | Aprovado: `Tauri v2 + Rust + React`, `Lunar + toggle Silent + Alchemy`, 8 posições, atalho padrão `Ctrl + Alt + Espaço`. |
| Repositório Git local (branch `main`) | Configurado e Validado | Inicializado localmente com commit inicial na branch `main` (sem remoto configurado). |
| Identidade Git local (`user.name` / `user.email`) e backup | Parcial | `user.name` atualizado para `Thiago Oliveira Lima`; branch `backup/pre-github-publication` + backup do `.exe` (`d99d701`) validados; licença `Apache-2.0` e `2A` aplicadas. E-mail oficial `toliveiralima` pendente após autenticação no `gh`. |
| Google Stitch MCP | Opcional / Dispensado por ora | Design será enviado via arquivos/ZIP; Stitch MCP dispensado por enquanto. |
| Context7 MCP (plugin oficial) | Opcional | Disponível no Marketplace do Antigravity para consulta de docs atualizadas durante a codificação. |
| Validade do JetBrains Educational Pack | Pendente | Verificação manual pelo usuário; alternativa gratuita **Non-Commercial** já mapeada. |
| JetBrains IDE (RustRover) + ACP/MCP | Pendente (pós-PoC) | Avaliar instalação única após validar a PoC nativa ao vivo. |
| PoC Nativa Tauri v2 + Rust + React | Configurado e Validado (Ações Reais + Release GUI) | `npm.cmd run build` (`PASS`), `cargo test --offline` (14/14 `PASS`), `cargo clippy --offline -- -D warnings` (`PASS`), `tauri build --no-bundle` (`PASS`, `PE Subsystem = 2` Windows GUI). 8 ações reais implementadas em `actions.rs` com restauração de foco (`SetForegroundWindow`) e ordenação ergonômica horária a partir de 12h. |
| Licença `Apache-2.0` e arquivos ZIP de referência | Concluído (`main`) | `LICENSE`, `NOTICE` e SPDX aplicados (`Apache-2.0`); ZIPs removidos do rastreamento da `main` (`2A`) e preservados apenas localmente. |
| GitHub CLI (`gh`) / Repositório remoto | Em andamento | Instalação do `gh`, login `toliveiralima`, criação `--private` de `toliveiralima/orbit-actions` e 1º push privado aprovados. |
| Documentação internacional, governança `.github/` e CI Windows | Configurado | `README.md`, `README.pt-BR.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, `THIRD_PARTY_NOTICES.md`, `docs/*` e `.github/workflows/ci.yml` prontos. |

## 3. Como Ativar o Google Stitch MCP (Opcional — Caso Queira Usar no Futuro)

1. Acessar [stitch.withgoogle.com](https://stitch.withgoogle.com) → foto de perfil → **Stitch Settings** → **API Key** → **Create Key**.
2. No Google Antigravity, abrir o menu de opções (**...**) → **MCP Servers**, localizar o servidor **Stitch** e colar a API Key quando solicitado *(nunca versionar a chave no repositório)*.
3. Validar no chat perguntando pelos seus projetos do Stitch (ex.: listar projetos).
4. **Opcional:** instalar o plugin **Context7** pelo Marketplace do Antigravity quando iniciar a etapa de implementação para consultar documentação atualizada de APIs.

## 4. Bloqueios e Limitações Conhecidas

- **Sandbox do terminal:** acesso a diretórios fora do workspace (`AppData\Roaming\JetBrains`, `~/.gemini/config/mcp_config.json`, `agy.exe`) e chamadas WMI/CIM foram bloqueados pela política de sandbox; nenhuma configuração global foi alterada.
- **Sandbox / Desktop isolado do agente:** comandos iniciados pelo agente rodam no desktop isolado `WinSta0\exebox-...`, não visível na área de trabalho real (`WinSta0\Default`). Para testes visuais reais no Windows, usar o executável standalone via `Abrir_Orbit_Actions.bat`.
- **Memória RAM limitada (7,8 GB):** evitar abrir múltiplos IDEs em paralelo e manter MCPs pesados desativados até uso efetivo.

## 5. Próximo Passo

Consultar [docs/GITHUB-PUBLICATION.md](GITHUB-PUBLICATION.md), concluir a instalação/autenticação do `gh` CLI como `toliveiralima`, realizar o 1º push privado para validar o `Windows CI` e preparar o draft prerelease (`v0.1.0-alpha.1`) antes da confirmação de visibilidade pública.
