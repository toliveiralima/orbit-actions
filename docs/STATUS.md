# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-06  
**Fase atual:** Repositório **público** (`PUBLIC`) em `https://github.com/toliveiralima/orbit-actions` (`v0.1.0-alpha.1`), histórico da branch `main` sem arquivos `.zip`, `Windows CI` aprovado (`PASS` na execução `47661485720`) e **draft prerelease** `v0.1.0-alpha.1` criado com instalador Windows NSIS + `SHA256SUMS.txt`.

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
| Repositório Git local (branch `main`) | Configurado e Sincronizado | Branch `main` sincronizada com `origin/main` (`https://github.com/toliveiralima/orbit-actions.git`). |
| Identidade Git local (`user.name` / `user.email`) e backup | Concluído | `user.name` = `Thiago Oliveira Lima`; `user.email` = `237346966+toliveiralima@users.noreply.github.com`; branch `backup/pre-github-publication` + backup do `.exe` (`d99d701`) validados. |
| Google Stitch MCP | Opcional / Dispensado por ora | Design será enviado via arquivos/ZIP; Stitch MCP dispensado por enquanto. |
| Context7 MCP (plugin oficial) | Opcional | Disponível no Marketplace do Antigravity para consulta de docs atualizadas durante a codificação. |
| Validade do JetBrains Educational Pack | Pendente | Verificação manual pelo usuário; alternativa gratuita **Non-Commercial** já mapeada. |
| JetBrains IDE (RustRover) + ACP/MCP | Pendente (pós-PoC) | Avaliar instalação única após validar a PoC nativa ao vivo. |
| PoC Nativa Tauri v2 + Rust + React | Configurado e Validado (Ações Reais + Release GUI) | `npm.cmd run build` (`PASS`), `cargo test --offline` (14/14 `PASS`), `cargo clippy --offline -- -D warnings` (`PASS`), `tauri build --no-bundle` (`PASS`, `PE Subsystem = 2` Windows GUI). 8 ações reais implementadas em `actions.rs` com restauração de foco (`SetForegroundWindow`) e ordenação ergonômica horária a partir de 12h. |
| Licença `Apache-2.0` e arquivos ZIP de referência | Concluído (`main` limpa) | `LICENSE`, `NOTICE` e SPDX aplicados (`Apache-2.0`); os 2 `.zip` de referência foram removidos de todo o histórico da `main` e preservados apenas localmente (`.gitignore`). |
| GitHub CLI (`gh`) / Repositório remoto | Concluído (`PUBLIC` + CI `PASS` + Draft Prerelease) | `toliveiralima/orbit-actions` (`PUBLIC`, 8 tópicos), `Windows CI` aprovado (`https://github.com/toliveiralima/orbit-actions/actions/runs/47661485720`) e draft prerelease `v0.1.0-alpha.1` criado (`Orbit.Actions_0.1.0-alpha.1_x64-setup.exe` + `SHA256SUMS.txt`). |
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

Executar teste interativo ao vivo do instalador NSIS (`Orbit Actions_0.1.0-alpha.1_x64-setup.exe`) na sessão real do Windows (`WinSta0\Default`, atualmente `NOT RUN`) e, após validação, publicar o **draft prerelease** `v0.1.0-alpha.1` no GitHub se desejado. (Notas: `.msi` é omitido em pre-releases com sufixo `-alpha.1` por exigência numérica do WiX/Windows Installer.)
