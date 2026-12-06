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
| 2026-12-05 | Conta GitHub e Git Local | Identidade inicial provisória atualizada em 2026-12-06 para **Thiago Oliveira Lima** (`toliveiralima`, repositório `https://github.com/toliveiralima/orbit-actions`), sem reescrever histórico anterior. | Antes do primeiro `git push`, confirmar e-mail verificado/noreply da conta `toliveiralima`. |
| 2026-12-05 | Identidade e Escopo MVP | Tema padrão **Lunar**, toggle independente **Silent (Reduzir ornamentação)**, tema opcional **Alchemy** e **8 posições** como padrão inicial. | Resolve dualidade entre tema e acessibilidade e fixa dimensões (`380 px` overlay / `360 px` editor). |
| 2026-12-05 | Atalho Padrão Windows | Adotar `Ctrl + Alt + Espaço` como atalho global padrão no Windows (substituindo o exemplo `Alt + Espaço`). | Evita conflito com o menu de janela nativo do Windows; permanece personalizável com suporte futuro a botão auxiliar do mouse. |
| 2026-12-05 | Ativação por Mouse (Hold) | Adotar **segurar botão direito do mouse (`>= 260ms`, tolerância de 10px)** como ativação principal solicitada pelo proprietário, mantendo `Ctrl + Alt + Espaço` e clique na bandeja como alternativas. | Preserva 100% o clique direito rápido e o arraste direito nativos do Windows; permite deslizar até uma ação e soltar, ou soltar no centro e clicar. |
| 2026-12-05 | Inicialização Automática e Sem Console | Compilar executável release com subsistema **Windows GUI** (sem janela de prompt), proteção de instância única (`CreateMutexW`) e registro opcional na inicialização do usuário (`HKCU\...\Run\OrbitActions` com `--autostart`). | Abre silenciosamente na bandeja ao iniciar o Windows e não exige terminal aberto nem privilégios de administrador. |
| 2026-12-05 | Sequência Ergonômica e Execução Nativa | Ordenar as 8 ações em pares opostos (`12h Copiar ↔ 6h Colar`, `1h30 Buscar`, `3h Capturar`, `4h30 Nova nota`, `7h30 Pasta`, `9h Desfazer`, `10h30 Abrir link`) e executar ações Win32 reais com restauração de foco (`SetForegroundWindow`) + validação estrita de URL `http(s)`. | Preserva memória muscular, evita erro de foco ao disparar `Ctrl+C`/`V`/`Z`/`F` e bloqueia esquemas inseguros no clipboard. |
| 2026-12-05 | Arquitetura Desktop | Aprovado **Tauri v2 + Rust + React (TypeScript)**, iniciando por uma prova de conceito (PoC) nativa curta no Windows real. | Menor uso de RAM (~40-90 MB) aproveitando WebView2 já instalado e reuso direto dos tokens/SVGs do Stitch. Requer Rustup + VS 2022 C++ Build Tools (custo zero); RustRover (Non-Commercial) adiado para pós-PoC. |
| 2026-12-06 | Versionamento e Segurança Pré-Publicação | Versão inicial definida como `v0.1.0-alpha.1`; CSP rígida habilitada em `tauri.conf.json`; backup local criado na branch `backup/pre-github-publication` (commit `d99d701`). | Prepara repositório para CI Windows gratuito e futura revisão pública sem alterar comportamento nativo. |

| 2026-12-06 | Licença Apache-2.0 e Tratamento dos ZIPs (`2A`) | Adotada oficialmente a licença **Apache License 2.0** (`LICENSE`, `NOTICE`, metadados SPDX); removidos os dois ZIPs de referência do rastreamento da branch `main` (`git rm --cached`), mantendo o repositório privado até resolução do histórico anterior (`9c47732` e `21854e6`). | Garante conformidade OSI, atribuições completas e isolamento seguro antes de eventual exposição pública. |

## Decisões Pendentes

- **Visibilidade pública final (pós-CI):** o repositório `toliveiralima/orbit-actions` será criado como **privado**, validado no `Windows CI` e preparado com draft prerelease `v0.1.0-alpha.1` antes de confirmação explícita para alternar para `--public`.
- **IDE JetBrains (pós-PoC):** avaliar instalação única de **RustRover** (licença gratuita **Non-Commercial** ou Educational Pack caso válido).
