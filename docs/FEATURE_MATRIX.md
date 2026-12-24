# Saturnus Actio — Feature Matrix (`v0.4.0`)

Legenda de estado: `IMPLEMENTED` (pronto na camada Web/TypeScript e/ou Rust), `WEB_SIMULATED` (simulado com transparência no navegador; execução nativa depende do Windows Tauri v2), `PENDING_WINDOWS_LIVE` (implementado no código, pendente de validação ao vivo em máquina Windows física).

| Funcionalidade | Camada Frontend (React/TS) | Camada Nativa Windows (Rust/Tauri) | Status |
|---|---|---|---|
| Menu radial flutuante (4/6/8 posições + Centro Seguro) | `RadialMenu.tsx`, `SafeCenter.tsx`, `SaturnusLogo.tsx`, `radialGeometry.ts` | `positioning.rs`, `mouse_hold.rs`, `lib.rs` | `IMPLEMENTED` / `PENDING_WINDOWS_LIVE` |
| Privacidade e neutralidade universal V5.0/V8.0 | `workspaceStore.ts`, `automationTemplates.ts`, `orbitRecipes.ts`, `privacyAudit.test.ts` | `actions.rs` (testes neutros; links oficiais isolados) | `IMPLEMENTED` |
| Navegação principal em 5 áreas + cabeçalho contextual | `SettingsShell.tsx`, `SettingsWorkspaceApp.tsx` | N/A | `IMPLEMENTED` |
| Hub unificado de Configurações em 13 subáreas + busca | `SettingsHubPanel.tsx` | N/A | `IMPLEMENTED` |
| **Saturnus Automations** (3 colunas + 8 modelos neutros + `StepInspector`) | `AutomationsPanel.tsx`, `StepInspector.tsx`, `automationTemplates.ts` | Execução de etapas nativas via comandos seguros (próxima etapa) | `IMPLEMENTED` / `WEB_SIMULATED` |
| **Saturnus Quick** (`Ctrl+K` + digitar letra no anel aberto) | `OrbitSearchModal.tsx`, `RadialMenu.tsx` | Atalho global de busca no host Tauri | `IMPLEMENTED` |
| **Saturnus Context** (4 níveis progressivos + classificador local) | `orbitContext.ts`, `ContextualAssistantTab.tsx` | Detecção de app ativo sem leitura silenciosa (`QueryFullProcessImageNameW`) | `IMPLEMENTED` |
| **Saturnus Assistant** (100% offline, 14 domínios, `Undo`/`Redo`/`Diff`) | `AssistantPanel.tsx`, `PromptChatStudio.tsx`, `promptCoach.ts` | N/A (100% local-first) | `IMPLEMENTED` |
| **Saturnus Private** (Modo privado) | `PrivacyTab.tsx`, `SettingsShell.tsx`, `AssistantPanel.tsx` | Sincronização de exclusões e suspensão | `IMPLEMENTED` |
| **Saturnus Library & Recipes** (31 ações, 11 pacotes + diff + snapshots) | `orbitRecipes.ts`, `LibraryPanel.tsx`, `SettingsWorkspaceApp.tsx` | Persistência no anel via config JSON | `IMPLEMENTED` |
| Identidade vetorial oficial **Saturnus Actio** (15 SVGs + ícones RGBA) | `src/assets/brand/saturnus/`, `SaturnusLogo.tsx` | `src-tauri/icons/` (`16–1024 px` + `icon.ico` 6 frames) | `IMPLEMENTED` |
| Brand Exploration Lab (5 propostas vetoriais 16–256 px) | `BrandExplorationLab.tsx` | Isolado; assets oficiais preservados | `IMPLEMENTED` |
| **Saturnus Learn** (dicas contextuais discretas) | `AccessibilityTab.tsx`, `RadialMenu.tsx` | N/A | `IMPLEMENTED` |
| **Saturnus Ring** (8 modos, hover-only, `WM_MOUSEWHEEL` com gate) | `OrbitDialTab.tsx`, `RadialMenu.tsx`, `dialModes.ts` | `mouse_hold.rs` + `lib.rs` (`set_dial_wheel_enabled`, `orbit://dial-wheel`) | `IMPLEMENTED` / `PENDING_WINDOWS_LIVE` |
| Acessibilidade WCAG 2.2 AA (contraste, canhoto, dwell, escala `100–130%`) | `AccessibilityTab.tsx`, `tokens.css`, `desktop.css` | N/A | `IMPLEMENTED` |
| Backup JSON seguro e migração legada não destrutiva | `workspaceStore.ts`, `legacyMigration.ts`, `SystemBackupTab.tsx` | Persistência de `config.json` e `workspace.json` | `IMPLEMENTED` |
| Ferramentas rápidas offline (Calc `%`/módulo, Unidades, JSON, UUID, Diff, Cor, Timer) | `safeCalc.ts`, `ClipboardToolsTab.tsx` | N/A | `IMPLEMENTED` |
