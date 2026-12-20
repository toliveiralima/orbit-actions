# Orbit Actions — Screen Matrix (V5.0)

| # | Área / Subárea | Componente Principal | Cabeçalho Contextual | Estados Suportados |
|---|---|---|---|---|
| 01 | **Meus anéis** | `RingEditor.tsx` | `+ Novo perfil` · `Testar anel` | 4/6/8 posições, hover, selecionado, vazio, bloqueado, erro, Undo/Redo, troca de perfil |
| 02 | **Overlay Radial (Teste / Nativo)** | `RadialMenu.tsx` | Modal ou janela transparente (`?view=radial`) | Idle, hover, confirmar, centro seguro Saturno, digitar letra → Orbit Quick, dica Orbit Learn |
| 03 | **Biblioteca — Ações prontas** | `LibraryPanel.tsx` | `Orbit Recipes` · `Criar ação` | Busca, categorias, favoritos, recentes, adicionar a posição livre ou escolhida |
| 04 | **Biblioteca — Orbit Recipes** | `LibraryPanel.tsx` + `orbitRecipes.ts` | `Ver ações prontas` · `Criar ação` | 11 pacotes neutros, prévia de diff antes de aplicar, confirmação, desfazer aplicação |
| 05 | **Automações — Fluxos e Modelos** | `AutomationsPanel.tsx` + `StepInspector.tsx` | `+ Nova automação` · `Simular` | 3 colunas, 8 modelos neutros, `"Configuração necessária"`, menu `⋯`, `StepInspector` sob demanda, progresso/interromper/detalhes |
| 06 | **Automações — Ambientes** | `AutomationsPanel.tsx` (aba `Ambientes`) | `+ Nova automação` · `Simular` | 3 ambientes neutros iniciais + criação/edição/simulação local |
| 07 | **Assistente — Estúdio / Formulário / Revisar / Contexto** | `AssistantPanel.tsx`, `PromptChatStudio.tsx`, `PromptBuilderTab.tsx`, `ContextualAssistantTab.tsx`, `PromptDiagnosticTab.tsx` | `Novo prompt` | 100% offline zero-API, 14 domínios, Undo/Redo, comparação com versão anterior (`Diff`), exportação `.md`/`.txt`, diagnóstico estrutural e alerta de dados sensíveis |
| 08 | **Assistente — Modelos & Fluxos** | `PromptTemplatesTab.tsx`, `PromptFlowsTab.tsx` | `Novo prompt` | 25 modelos + modelos locais exportáveis, 10 fluxos guiados |
| 09 | **Assistente — Projetos & Histórico** | `PromptProjectsTab.tsx`, `PromptHistoryTab.tsx` | `Novo prompt` | Inicia vazio (`0`), busca local (`>= 2` itens), criação/aplicação local de projetos, histórico opt-in respeitando Orbit Private |
| 10 | **Orbit Quick (`Ctrl+K`)** | `OrbitSearchModal.tsx` | Modal flutuante | Ações, receitas, modelos, 13 subáreas de configurações, prompts, perfis, calculadora, conversor, `Tab` para atribuir |
| 11 | **Configurações → Geral** | `SettingsHubPanel.tsx`, `SystemBackupTab.tsx`, `ClipboardToolsTab.tsx` | `Pesquisar configurações...` | Idioma (`pt-BR`/`en-US`), autostart, onboarding, área de transferência e 8 ferramentas rápidas offline |
| 12 | **Configurações → Mouse e teclado** | `MouseKeyboardTab.tsx`, `ProfilesTab.tsx` | `Pesquisar configurações...` | Atalho global, botão/atraso do mouse, perfis por app e troca automática |
| 13 | **Configurações → Gestos** | `GesturesTab.tsx` | `Pesquisar configurações...` | 8 direções, zona de cancelamento, treinamento interativo |
| 14 | **Configurações → Controle giratório** | `OrbitDialTab.tsx` | `Pesquisar configurações...` | 8 modos, roda restrita ao hover/ativo, redução de instruções |
| 15 | **Configurações → Aparência & Brand Lab** | `AppearancePanel.tsx`, `BrandExplorationLab.tsx` | `Pesquisar configurações...` | 5 temas, diâmetro, opacidade, simulador de bordas + 5 propostas vetoriais (16–256 px) |
| 16 | **Configurações → Acessibilidade** | `AccessibilityTab.tsx` | `Pesquisar configurações...` | Alto contraste, escala `100/115/130%`, modo canhoto, deadzone, Dwell opcional, Orbit Learn |
| 17 | **Configurações → Integrações** | `AiIntegrationsTab.tsx` | `Pesquisar configurações...` | Destinos HTTPS manuais no navegador (custo zero) + painel transparente de modo 100% local e aviso de migração segura (sem conectores externos) |
| 18 | **Configurações → Privacidade** | `PrivacyTab.tsx` | `Pesquisar configurações...` | `Orbit Private`, opt-in históricos, apps excluídos, aviso de revisão legada, limpeza total |
| 19 | **Configurações → Backup** | `SystemBackupTab.tsx` | `Pesquisar configurações...` | Exportação JSON segura (remove históricos/endpoints), validação e prévia de importação |
| 20 | **Configurações → Desempenho & Diagnóstico** | `PerformanceDiagnosticsTab.tsx` | `Pesquisar configurações...` | Modo leve, suspensão temporária, matriz honesta Web vs Tauri v2, auditoria do anel ativo |
| 21 | **Configurações → Sobre & Desenvolvedor** | `AboutPanel.tsx`, `DeveloperPanel.tsx` | `Pesquisar configurações...` | Licença `Apache-2.0`, metadados institucionais isolados, links oficiais |
| 22 | **Onboarding (60s)** | `OnboardingFlow.tsx` | Modal opcional (`?onboarding=1` ou botão `Ajuda`) | 4 etapas rápidas, ignorável com `?autostart=1` |
