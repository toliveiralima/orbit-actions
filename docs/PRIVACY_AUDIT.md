# Orbit Actions — Privacy & Neutrality Audit Report (V5.0)

> **Regra de higienização deste relatório (Protocolo V5.0 §§01–03):** nenhum dado pessoal real, nome de usuário, endereço pessoal ou caminho particular é reproduzido neste documento. São registrados exclusivamente a categoria encontrada, o arquivo afetado, a finalidade anterior, a correção aplicada e o estado de validação.

## 1. Resumo Executivo
- **Escopo auditado:** `src/`, `src-tauri/`, `tests/`, `scripts/` e estados persistidos/exportados.
- **Resultado:** `PASS` — 100% das configurações funcionais, modelos, receitas, prompts iniciais, ambientes, placeholders e testes genéricos foram neutralizados.
- **Isolamento institucional preservado:** os metadados institucionais previamente aprovados permanecem isolados exclusivamente em `src/core/developerLinks.ts`, `src/components/AboutPanel.tsx`, `src/components/DeveloperPanel.tsx`, `src-tauri/src/actions.rs` (links oficiais), `LICENSE`, `NOTICE` e `tests/branding.test.ts`.

## 2. Achados e Correções Aplicadas

| Categoria do Achado | Arquivo Afetado | Finalidade Anterior | Correção Aplicada | Validação |
|---|---|---|---|---|
| Assinatura e link pessoal em trechos iniciais | `src/core/workspaceStore.ts` | Preenchimento de exemplo em `clipboardSnippets` | Lista inicial redefinida para `[]` (vazia por padrão) | `PASS` (`privacyAudit.test.ts`) |
| Suposição de aplicativo não instalado e URL de repositório em automações/perfis/ambientes | `src/core/workspaceStore.ts` | Fluxo inicial, perfil de código e ambiente de exemplo | `automations: []`, 7 perfis neutros sem executáveis presumidos, 3 ambientes neutros, `AUTOMATION_STEP_META` com placeholders neutros (`Escolher aplicativo`, `Selecionar pasta`, `https://example.com`) | `PASS` (`privacyAudit.test.ts`, `workspaceStore.test.ts`) |
| Sugestões de validação com URL de repositório e caminhos fixos | `src/core/actionValidation.ts` | Mensagens de dica ao validar URLs e pastas | Substituídos por `https://example.com` e `%USERPROFILE%\Documents` | `PASS` (`actionValidation.test.ts`) |
| Placeholder de URL de repositório no inspetor de ação | `src/components/ActionInspector.tsx` | Exemplo de campo de destino URL | Substituído por `https://example.com` | `PASS` (`compile_applet`) |
| Exemplo de prompt pré-preenchido no Assistente | `src/components/AssistantPanel.tsx` & `ContextualAssistantTab.tsx` | Texto pré-carregado no campo objetivo/seleção | Campos inicializados vazios (`""`) com placeholders neutros | `PASS` (inspeção visual ao vivo) |
| Fixtures de teste com URLs de repositório ou caminhos absolutos em `D:\` | `tests/configStore.test.ts`, `tests/actionValidation.test.ts`, `src-tauri/src/actions.rs` | Testes unitários genéricos de URL e comando | Substituídos por domínios sintéticos (`https://example.com/...`) e caminhos sintéticos (`C:\Example\Workspace`) | `PASS` (`npm test`; Rust `BLOCKED` sem `cargo` no container) |
| Endpoint local / conectores legados | `src/core/workspaceStore.ts`, `AiIntegrationsTab.tsx`, `AssistantPanel.tsx`, `PromptChatStudio.tsx`, `promptCoach.ts` | Campos `localProvider`, `allowLocalProviderConnector` e `allowCustomApiConnector` | **Removidos integralmente** no Protocolo V8.0; migração não destrutiva limpa backups/storage antigos preservando dados do usuário | `PASS` (`privacyAudit.test.ts`, `v8Compliance.test.ts`) |

## 3. Proteções Permanentes Adicionadas
1. **Regressão automatizada de privacidade (`tests/privacyAudit.test.ts`):** valida em todo `npm test` com padrões genéricos/sintéticos que nenhum e-mail, perfil GitHub/LinkedIn, caminho `C:\Users\...`, caminho `D:\` ou `Code.exe` reapareça nos padrões funcionais.
2. **Regressão automatizada de conformidade V8.0 (`tests/v8Compliance.test.ts`):** garante ausência total de integrações proibidas (**OpenAI Codex**, **OpenRouter**, **NVIDIA API/NIM**, **Groq**, **OpenCode**, **Ollama**, **LM Studio**, **BYOK**, `:11434`, `:1234/v1`) em `src/` e `AI_BROWSER_DESTINATIONS`.
3. **Migração não destrutiva (`mergeWorkspaceState` / `stripLegacyProviderFields`):** preserva dados já configurados por usuários antigos (`promptHistory`, `promptProjects`, `customPromptTemplates`, `profiles`, `automations`) enquanto remove chaves de conectores descontinuados e sinaliza `deprecatedIntegrationsRemoved` / `legacyReviewPending` para revisão transparente.
4. **Orbit Private (`privacy.privateMode`):** pausa gravação de históricos e bloqueia abertura externa de IA, com botão de limpeza de buffers locais e explicação transparente dos limites do sistema operacional.
5. **Backup seguro (`buildSafeExportPayload`):** remove automaticamente `promptHistory`, `clipboardHistory` e qualquer chave legada de conector externo antes da exportação JSON.
