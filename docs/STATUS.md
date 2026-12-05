# Status do Projeto — Orbit Actions

**Última atualização:** 2026-12-05  
**Fase atual:** Design do Google Stitch recebido, preservado e analisado (`orbit-design`); aguardando aprovação dos ajustes de design e escolha da arquitetura desktop (`orbit-plan`).

## 1. Resumo da Auditoria do Ambiente

- **Sistema operacional:** Windows 11 Home 26H2 (Build `26300.9974`, 64-bit / AMD64).
- **Hardware:** Intel Celeron J4125 @ 2,00 GHz (4 núcleos) · 7,8 GB RAM (~1,4 GB livre durante a auditoria) · GPU Intel UHD Graphics 600 · `C:\` 122,3 GB livres · `D:\` 103,2 GB livres.
- **Ferramentas disponíveis:**
  - Google Antigravity App `44.9.1` (instalado e operacional; `agy.exe` presente em `~/.gemini/bin/`).
  - Git `2.56.1.windows.1` (pronto; `user.name` e `user.email` globais ainda não definidos).
  - Node.js `v26.13.1` e `npm.cmd` `11.20.0` (prontos; em PowerShell usar `npm.cmd` devido à política de execução de `npm.ps1`).
  - Microsoft Edge WebView2 Runtime `158.0.4370.61` (pronto).
- **Não instalados (adiados até definição da arquitetura):** JetBrains Toolbox/IDEs, `gh` CLI, pnpm, Rust/Cargo/Rustup/Clippy, .NET SDK, compiladores C/C++.

## 2. Estado dos Itens de Configuração

| Item | Estado | Observação |
| :--- | :--- | :--- |
| Workspace mínimo (`AGENTS.md`, `README.md`, `DESIGN.md`, `docs/`, `.github/`, `.gitignore`, `.editorconfig`) | Configurado e Validado | Estrutura enxuta criada sem código de aplicativo. |
| 7 Skills em `.agents/skills/` (`orbit-plan`, `orbit-design`, `orbit-build`, `orbit-fix`, `orbit-quality`, `orbit-release`, `orbit-community`) | Configurado e Validado | Frontmatter YAML e seções operacionais verificados. |
| Entrega oficial do Google Stitch (`docs/design/references/stitch_orbit_actions_interface_design.zip`) | Configurado e Validado | Preservado intacto (`79.259` bytes, 11 telas HTML + `orbit_actions_saturn_design_system.md`); análise e tokens registrados em `DESIGN.md`. |
| Referências conceituais anteriores (`docs/design/references/Orbit_Actions_Referencias_Stitch.zip`) | Validado | Preservado intacto (`1.104.240` bytes) como histórico conceitual. |
| Ajustes de design + escolha de arquitetura desktop | Pendente | Aguarda aprovação agrupada do proprietário (`Tauri v2 + Rust + React` vs `Electron + React` vs `C# + .NET`). |
| Repositório Git local (branch `main`) | Configurado e Validado | Inicializado localmente com commit inicial na branch `main` (sem remoto configurado). |
| Identidade Git local (`user.name` / `user.email`) e primeiro commit | Configurado e Validado | `user.name`: `td9251156-creator`; `user.email` provisório `td9251156-creator@users.noreply.github.com` — ajustar para o formato completo `ID+td9251156-creator@users.noreply.github.com` ou e-mail verificado antes do 1º push. |
| Google Stitch MCP | Opcional / Dispensado por ora | Design será enviado via arquivos/ZIP; Stitch MCP dispensado por enquanto. |
| Context7 MCP (plugin oficial) | Opcional | Disponível no Marketplace do Antigravity para consulta de docs atualizadas durante a codificação. |
| Validade do JetBrains Educational Pack | Pendente | Verificação manual pelo usuário; alternativa gratuita **Non-Commercial** já mapeada. |
| JetBrains IDE + ACP/MCP + Extensões + Stacks (Tauri/Electron/.NET) | Pendente (pós-arquitetura) | Instalar somente após aprovação da arquitetura definitiva. |
| GitHub CLI (`gh`) / Repositório remoto | Pendente / Opcional | Instalar/autenticar apenas quando conectar ao GitHub. |

## 3. Como Ativar o Google Stitch MCP (Opcional — Caso Queira Usar no Futuro)

1. Acessar [stitch.withgoogle.com](https://stitch.withgoogle.com) → foto de perfil → **Stitch Settings** → **API Key** → **Create Key**.
2. No Google Antigravity, abrir o menu de opções (**...**) → **MCP Servers**, localizar o servidor **Stitch** e colar a API Key quando solicitado *(nunca versionar a chave no repositório)*.
3. Validar no chat perguntando pelos seus projetos do Stitch (ex.: listar projetos).
4. **Opcional:** instalar o plugin **Context7** pelo Marketplace do Antigravity quando iniciar a etapa de implementação para consultar documentação atualizada de APIs.

## 4. Bloqueios e Limitações Conhecidas

- **Sandbox do terminal:** acesso a diretórios fora do workspace (`AppData\Roaming\JetBrains`, `~/.gemini/config/mcp_config.json`, `agy.exe`) e chamadas WMI/CIM foram bloqueados pela política de sandbox; nenhuma configuração global foi alterada.
- **Memória RAM limitada (7,8 GB):** evitar abrir múltiplos IDEs em paralelo e manter MCPs pesados desativados até uso efetivo.

## 5. Próximo Passo

Obter aprovação agrupada do proprietário para os ajustes do design (atalho padrão no Windows, tema padrão Lunar + toggle Silent, 8 posições) e para a arquitetura desktop (`Tauri v2 + Rust + React` recomendada), iniciando por uma prova de conceito (PoC) nativa curta no Windows real.
