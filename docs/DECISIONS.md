# Decisões do Projeto — Orbit Actions

Registro objetivo das decisões aprovadas e das definições em aberto.

## Decisões Aprovadas

| Data | Tema | Decisão | Justificativa / Observação |
| :--- | :--- | :--- | :--- |
| 2026-12-05 | Identidade e Marca | Nome oficial **Orbit Actions**; assinatura visual de **Saturno**; nunca usar "Arcana" como nome ou subtítulo. | Diretriz estabelecida pelo proprietário. |
| 2026-12-05 | Modelo e Custo | Aplicativo 100% gratuito, open source, finalidade inicial não comercial; política estrita de **custo zero** no ambiente e dependências. | Nenhuma API paga, assinatura ou serviço com cobrança será configurado. |
| 2026-12-05 | Idioma | Comunicação inicial em português brasileiro, com preparação para documentação internacional em inglês. | Alinhado à estratégia open source. |
| 2026-12-05 | Coordenador Principal | **Google Antigravity App** (`44.9.1`) como ambiente principal, com `AGENTS.md` e 7 skills em `.agents/skills/`. | Aproveita recursos nativos oficiais sem instalar ambientes de agentes concorrentes (VS Code Insiders / OpenCode dispensados). |
| 2026-12-05 | Otimização para Hardware | Ambiente mantido mínimo para **Intel Celeron J4125 (4 núcleos) e 7,8 GB RAM**. | Evita múltiplos IDEs abertos, MCPs ociosos, hooks síncronos pesados, modelos locais e indexação duplicada. |
| 2026-12-05 | Adiamento de Stacks e JetBrains | Adiar instalação de JetBrains IDE, ACP/MCP, extensões de linguagem, Rust/Cargo, .NET SDK e `gh` CLI para depois da decisão arquitetural. | Evita instalar toolchains desnecessárias antes de saber se a stack será Tauri + Rust + React, Electron + React ou C# + .NET. |
| 2026-12-05 | Licenciamento JetBrains | Caso o **JetBrains Educational Pack** não se aplique ao projeto ou esteja expirado, usar a licença gratuita **JetBrains Non-Commercial** (válida para uso individual em projetos pessoais e open source no RustRover, WebStorm, Rider e CLion). | Garante conformidade legal com custo zero sem depender de renovação acadêmica. |
| 2026-12-05 | Stitch Skills (`google-labs-code/stitch-skills`) | Licença Apache-2.0 verificada; não instalar a coleção inteira. Aproveitar seletivamente apenas o necessário depois, evitando duplicar `orbit-design`. | Mantém o conjunto de skills enxuto e focado no projeto desktop. |
| 2026-12-05 | Referências Visuais | Preservar `Orbit_Actions_Referencias_Stitch.zip` intacto em `docs/design/references/`. | Garante integridade dos originais e rastreabilidade. |
| 2026-12-05 | Entrega do Design (Stitch) | Recebimento do design do Google Stitch via arquivos/ZIP enviados no chat; Stitch MCP dispensado por enquanto. | Zero configuração externa ou geração de API Key necessária nesta etapa. |
| 2026-12-05 | Conta GitHub e Git Local | Conta GitHub de referência definida como `td9251156-creator`; Git configurado localmente no repositório (sem alterar config global do Windows) com commit inicial na branch `main`. | Antes do primeiro `git push` futuro, confirmar o e-mail exato (`ID+td9251156-creator@users.noreply.github.com` ou e-mail verificado) para vincular commits ao perfil. |

## Decisões Pendentes

- **Design definitivo:** aguarda entrega do projeto/arquivos do **Google Stitch**.
- **Arquitetura do aplicativo:** comparar objetivamente `Tauri + Rust + React`, `Electron + React` e `C# + .NET` após recebimento do design e requisitos principais.
- **Licença open source definitiva:** comparar `MIT`, `Apache-2.0`, `GPLv3` e `MPL-2.0` e aprovar escolha antes da publicação pública.
- **GitHub remoto e `gh` CLI:** Git local já configurado (`td9251156-creator`); permanecem pendentes para a fase de publicação apenas a confirmação do e-mail exato do GitHub antes do 1º push, a criação/conexão do repositório remoto e a eventual instalação do `gh` CLI.
- **Validade do JetBrains Educational Pack:** verificação pendente pelo proprietário.
