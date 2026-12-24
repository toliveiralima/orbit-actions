# Plano e Registro de Rebranding — Orbit Actions → Saturnus Actio

Este documento registra o que foi migrado, o que foi preservado intencionalmente para compatibilidade e os passos pendentes para validação nativa no Windows.

## 1. Mapa de Nomenclatura Aplicado

| Nome anterior | Nome novo | Onde foi atualizado |
| :--- | :--- | :--- |
| Orbit Actions | **Saturnus Actio** | HTML, locales, Sidebar, About, Developer, Onboarding, ErrorBoundary, Privacy, Automations, Backup, Diagnostics, Brand Lab, Tauri titles/tray |
| Orbit Dial | **Saturnus Ring** *(Controle giratório)* | `ControlsPanel`, `OrbitDialTab`, `SettingsHubPanel`, `OrbitDialOverlaySimulator`, `SettingsWorkspaceApp`, `OrbitSearchModal`, `en-US.json`, `orbitRecipes.ts` |
| Orbit Quick | **Saturnus Quick** | `OrbitSearchModal`, `SettingsWorkspaceApp`, `AccessibilityTab`, `workspaceStore.ts` |
| Orbit Recipes | **Saturnus Recipes** | `LibraryPanel`, `OrbitSearchModal`, `pt-BR.json`, `en-US.json` |
| Orbit Assistant | **Saturnus Assistant** | `AssistantPanel`, `PromptBuilderTab`, `PromptChatStudio`, `OrbitSearchModal` |
| Orbit Private | **Saturnus Private** | `SettingsShell`, `PrivacyTab`, `PromptHistoryTab`, `PerformanceDiagnosticsTab`, `OrbitSearchModal`, `SettingsWorkspaceApp` |
| Orbit Context | **Saturnus Context** | `ContextualAssistantTab`, `AssistantPanel` |

## 2. Identificadores Técnicos Preservados Intencionalmente

Para evitar quebra de atualizações, perda de dados de usuários existentes, invalidação de links remotos ou falhas em scripts de CI, os itens abaixo foram **preservados**:

| Item | Valor preservado | Motivo |
| :--- | :--- | :--- |
| `tauri.conf.json` → `identifier` | `io.github.toliveiralima.orbit-actions` | Evita quebrar MSI UpgradeCode e diretório de dados |
| `src-tauri/Cargo.toml` → `name` / lib | `orbit-actions` / `orbit_actions_lib` | Mantém `orbit-actions.exe` alinhado ao CI atual até aprovação |
| Mutex instância única (`lib.rs`) | `Local\OrbitActions_SingleInstance` | Compatibilidade com instalações existentes |
| Registro Windows (`autostart.rs`) | `HKCU\...\Run\OrbitActions` | Evita entradas duplicadas na inicialização do Windows |
| Pasta nativa (`config.rs`) | `%APPDATA%\OrbitActions\` | Preserva `config.json` e `workspace.json` reais do usuário |
| Eventos IPC | `orbit://*` | Evita regressão frontend ↔ Rust antes do build Windows |
| URLs remotas (`developerLinks.ts`, `actions.rs`) | `https://github.com/toliveiralima/orbit-actions` | Repositório remoto ainda não foi renomeado |
| Ativos legados (`src/assets/brand/orbit-actions-*.png`, `src-tauri/icons/*`) | Intactos | Garantem `tests/branding.test.ts` e `check-windows-icons.mjs` até rasterização oficial |

## 3. Ativos Criados

- **15 variantes vetoriais SVG** em `src/assets/brand/saturnus/`
- **Favicon vetorial** em `public/favicon.svg`
- **Componentes React temáticos** em `src/components/SaturnusLogo.tsx` (com wrappers compatíveis em `OrbitBrandLogo.tsx` e `OrbitBrandMark.tsx`)
- **Helper puro de migração não destrutiva** em `src/core/legacyMigration.ts`
- **Suite de testes** em `tests/saturnusBrandAndMigration.test.ts`

## 4. Próximas Decisões do Mantenedor

1. Verificar disponibilidade jurídica da marca **Saturnus Actio** antes de uso comercial/Store.
2. Aprovar (ou não) o renomeio futuro do repositório GitHub para `toliveiralima/saturnus-actio`, do executável para `saturnus-actio.exe` e do `identifier` Tauri.
3. Gerar e inspecionar os PNGs/ICO/ICNS nativos do Saturnus Actio no Windows / CI (`tauri icon`) e atualizar `tests/branding.test.ts`.
