# Orbit Actions — Integrations & Local-First Boundaries (`INTEGRATIONS.md`)

> **Atualizado sob Protocolo V8.0:** todas as integrações com conectores locais/endpoints externos (**Ollama**, **LM Studio**, **OpenRouter**, **NVIDIA API / NIM**, **Groq**, **OpenCode**, **OpenAI Codex** e **BYOK**) foram **removidas** do aplicativo ativo e marcadas como descontinuadas.

## 1. Política de Custo Zero e Menor Privilégio
- O Orbit Actions **não depende** de serviços pagos, backends na nuvem, chaves de API embutidas, login obrigatório ou servidores locais de LLM.
- Nenhuma requisição de rede é disparada em segundo plano.

## 2. Integrações de IA (Navegador — Custo Zero e Fluxo Manual)
Localizadas em **Configurações → Integrações** e acionadas sob demanda pelo **Assistente**:
- **Destinos pré-listados (somente HTTPS, abertura manual no navegador):** ChatGPT, Gemini, Claude, Microsoft Copilot, GitHub Copilot, Perplexity e Google AI Studio — além de destinos HTTP/HTTPS personalizados adicionados explicitamente pelo usuário.
- **Fluxo seguro:** o Orbit monta e refina o prompt determinístico **100% offline**, alerta sobre possíveis dados sensíveis (`detectSensitiveData`), copia o texto sob ação explícita e permite que o usuário revise antes de colar no navegador.
- **Respeito ao Orbit Private:** quando o Modo privado está ativo, o envio/abertura externa de IA e o histórico local ficam bloqueados até desativação explícita.

## 3. Tecnologias Descontinuadas / Proibidas (V8.0)
Não são utilizadas, instaladas, configuradas nem recomendadas como fallback:
- OpenAI Codex
- OpenRouter
- NVIDIA API / NVIDIA NIM
- Groq
- OpenCode
- Ollama
- LM Studio
- Conectores BYOK / `custom-openai-compatible`

Configurações legadas encontradas em `localStorage` ou backups JSON antigos são removidas automaticamente e com segurança por `stripLegacyProviderFields` em `src/core/workspaceStore.ts`, preservando integralmente prompts, projetos, modelos, perfis e automações do usuário.

## 4. Integrações Nativas do Windows (Tauri v2 / Rust)
| Recurso | Prévia Web (Navegador) | Windows Nativo (Tauri v2) |
|---|---|---|
| Persistência de `config.json` e `workspace.json` | `localStorage` (simulação/prévia) | Pasta de configuração local via Rust (`config.rs`) |
| Atalho global e hook de segurar botão do mouse | Simulado dentro da janela | `tauri-plugin-global-shortcut` + `mouse_hold.rs` |
| Execução de ações (atalhos, URLs, pastas, ferramentas) | Simulação segura (sem comando no SO) | `actions.rs` com validação estrita e sem shell injection |
| Posicionamento multi-monitor e DPI | Simulador visual em Aparência | `positioning.rs` |
| Iniciar com o Windows | Estado salvo para sincronizar | `autostart.rs` |
| Detecção de aplicativo ativo (perfis automáticos) | Manual via seletor de perfil | Evento `orbit://active-app` (somente processo em foco, sem leitura de conteúdo) |
