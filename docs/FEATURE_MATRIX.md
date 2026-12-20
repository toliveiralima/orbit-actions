# Orbit Actions — Feature Matrix (V5.0)

Legenda de estado: `IMPLEMENTED` (pronto na camada Web/TypeScript e/ou Rust), `WEB_SIMULATED` (simulado com transparência no navegador; execução nativa depende do Windows Tauri v2), `PENDING_WINDOWS_LIVE` (implementado no código, pendente de validação ao vivo em máquina Windows física).

| Funcionalidade | Camada Frontend (React/TS) | Camada Nativa Windows (Rust/Tauri) | Status |
|---|---|---|---|
| Menu radial flutuante (4/6/8 posições + Centro Seguro) | `RadialMenu.tsx`, `SaturnCore.tsx`, `radialGeometry.ts` | `positioning.rs`, `mouse_hold.rs`, `lib.rs` | `IMPLEMENTED` / `PENDING_WINDOWS_LIVE` |
| Privacidade e neutralidade universal V5.0 | `workspaceStore.ts`, `automationTemplates.ts`, `orbitRecipes.ts`, `privacyAudit.test.ts` | `actions.rs` (testes neutros; links oficiais isolados) | `IMPLEMENTED` |
| Navegação principal em 5 áreas + cabeçalho contextual | `SettingsShell.tsx`, `SettingsWorkspaceApp.tsx` | N/A | `IMPLEMENTED` |
| Hub unificado de Configurações em 13 subáreas + busca | `SettingsHubPanel.tsx` | N/A | `IMPLEMENTED` |
| Automações em 3 colunas + 8 modelos neutros + `StepInspector` | `AutomationsPanel.tsx`, `StepInspector.tsx`, `automationTemplates.ts` | Execução de etapas nativas via comandos seguros | `IMPLEMENTED` / `WEB_SIMULATED` |
| Orbit Quick (`Ctrl+K` + digitar letra no anel aberto) | `OrbitSearchModal.tsx`, `RadialMenu.tsx` | Atalho global de busca no host Tauri | `IMPLEMENTED` |
| Orbit Context (4 níveis progressivos + classificador local) | `orbitContext.ts`, `ContextualAssistantTab.tsx` | Detecção de app ativo sem leitura silenciosa | `IMPLEMENTED` |
| Assistente V5.0 (11 intenções, Projetos vazios, Histórico opt-in) | `AssistantPanel.tsx`, `PromptBuilderTab.tsx`, `PromptProjectsTab.tsx`, `PromptHistoryTab.tsx` | N/A (100% local-first) | `IMPLEMENTED` |
| Orbit Private (Modo privado) | `PrivacyTab.tsx`, `SettingsShell.tsx`, `AssistantPanel.tsx` | Sincronização de exclusões e suspensão | `IMPLEMENTED` |
| Orbit Recipes (11 pacotes neutros + prévia + desfazer) | `orbitRecipes.ts`, `LibraryPanel.tsx`, `SettingsWorkspaceApp.tsx` | Persistência no anel via config JSON | `IMPLEMENTED` |
| Brand Exploration Lab (5 propostas vetoriais 16–256 px) | `BrandExplorationLab.tsx` | Isolado; assets oficiais preservados | `IMPLEMENTED` |
| Orbit Learn (dicas contextuais discretas) | `AccessibilityTab.tsx`, `RadialMenu.tsx` | N/A | `IMPLEMENTED` |
| Orbit Dial (8 modos, hover-only, redução de dicas) | `OrbitDialTab.tsx` | Integração de volume/mídia Windows (próxima etapa nativa) | `IMPLEMENTED` / `WEB_SIMULATED` |
| Acessibilidade WCAG 2.2 AA (contraste, canhoto, dwell, escala) | `AccessibilityTab.tsx`, `tokens.css`, `desktop.css` | N/A | `IMPLEMENTED` |
| Backup JSON seguro com validação e prévia | `workspaceStore.ts`, `SystemBackupTab.tsx` | Persistência de `config.json` e `workspace.json` | `IMPLEMENTED` |
| Ferramentas rápidas offline (Calc, Unidades, JSON, UUID, Diff, Cor, Timer) | `safeCalc.ts`, `ClipboardToolsTab.tsx` | N/A | `IMPLEMENTED` |
