# Orbit Actions — V5.0 Implementation Plan (`IMPLEMENTATION_PLAN.md`)

| Fase | Escopo | Principais Arquivos | Status |
|---|---|---|---|
| **Fase 1** | Auditoria de privacidade, neutralidade universal e detecção inicial de idioma | `workspaceStore.ts`, `automationTemplates.ts`, `orbitRecipes.ts`, `actionValidation.ts`, `ActionInspector.tsx`, `actions.rs`, `tests/privacyAudit.test.ts` | `IMPLEMENTED` |
| **Fase 2** | Design System V2 (`#08090B` / `#0E0F12` / `#8B5CF6`) e navegação em 5 áreas com cabeçalho contextual | `tokens.css`, `desktop.css`, `SettingsShell.tsx`, `i18n.ts` | `IMPLEMENTED` |
| **Fase 3** | Redesenho de Automações (estúdio 3 colunas, 8 modelos neutros, menu `⋯`, `StepInspector` sob demanda) | `AutomationsPanel.tsx`, `StepInspector.tsx`, `automationTemplates.ts` | `IMPLEMENTED` |
| **Fase 4** | Brand Exploration Lab (5 propostas 16–256 px), Orbit Recipes (11 pacotes), Orbit Private, Orbit Context | `BrandExplorationLab.tsx`, `orbitContext.ts`, `PrivacyTab.tsx`, `LibraryPanel.tsx` | `IMPLEMENTED` |
| **Fase 5** | Assistente V5.0 (11 intenções, Projetos vazios, Histórico opt-in), Orbit Quick, Orbit Learn e Orbit Dial | `AssistantPanel.tsx`, `PromptBuilderTab.tsx`, `ContextualAssistantTab.tsx`, `PromptProjectsTab.tsx`, `PromptHistoryTab.tsx`, `OrbitSearchModal.tsx`, `RadialMenu.tsx`, `OrbitDialTab.tsx` | `IMPLEMENTED` |
| **Fase 6** | Hub unificado de Configurações em 13 áreas, Acessibilidade WCAG 2.2 AA, Desempenho/Diagnóstico e religação do shell | `SettingsHubPanel.tsx`, `AccessibilityTab.tsx`, `PerformanceDiagnosticsTab.tsx`, `SettingsWorkspaceApp.tsx` | `IMPLEMENTED` |
| **Fase 7** | Testes automatizados (`50/50`), orçamento de bundle e validação visual em navegador real (`1440×900` e `1280×720`) | `tests/privacyAudit.test.ts`, `tests/v5Features.test.ts`, `scripts/check-bundle-budget.mjs` | `PASS` |
| **Fase 8** | Pacote completo de documentação V5.0 e handoff para Antigravity | `docs/PRODUCT_SPEC.md` … `docs/ANTIGRAVITY_HANDOFF.md`, `docs/STATUS.md`, `docs/DECISIONS.md` | `IMPLEMENTED` |
| **Fase 9 (Windows local)** | Validação Rust (`cargo fmt/check/test/clippy`), build Tauri/NSIS e teste ao vivo no Windows 10/11 | `src-tauri/` (em ambiente Windows com Rust toolchain) | `NOT RUN` (aguardando ambiente Windows no Antigravity) |
