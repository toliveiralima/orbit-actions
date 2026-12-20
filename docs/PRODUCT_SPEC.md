# Orbit Actions — Product Specification (V5.0)

## 1. Visão e Identidade do Produto
- **Nome:** Orbit Actions
- **Categoria:** Aplicativo desktop de produtividade para Windows com menu radial flutuante sob demanda.
- **Licença e Modelo:** 100% gratuito, open source (`Apache-2.0`), política estrita de custo zero, sem telemetria e sem contas obrigatórias.
- **Stack:** Tauri v2 + Rust (backend nativo Windows de menor privilégio) + React 19 + TypeScript + Vite (interface desktop e overlay radial).
- **Hardware de Referência:** Intel Celeron J4125 (4 núcleos) e 7,8 GB de RAM — todas as decisões priorizam baixo uso de RAM, zero blur pesado, code-splitting agressivo e zero loops ociosos.
- **Assinatura Visual:** Planeta Saturno (minimalismo orbital, precisão geométrica, sem usar termos proibidos como "Arcana").

## 2. Regra Permanente de Privacidade e Neutralidade (Prioridade Máxima)
1. O Orbit Actions inicia sempre em **estado neutro universal**, detectando inicialmente o idioma do sistema (`pt-BR` / `en-US`) e oferecendo ações padrão universais do sistema operacional.
2. **Separação estrita:** metadados institucionais do produto (`src/core/developerLinks.ts`, `AboutPanel.tsx`, `DeveloperPanel.tsx`, `LICENSE`, `NOTICE`, `tests/branding.test.ts`) permanecem isolados das configurações funcionais dos usuários.
3. Nenhum perfil, automação, modelo, trecho, prompt, projeto, histórico ou teste genérico contém dados pessoais, caminhos pessoais (`C:\Users\...`, `D:\...`) ou suposições de aplicativos não instalados (`Code.exe`).
4. Usuários com configurações anteriores preservam seus dados de forma não destrutiva e recebem aviso discreto de revisão local (`legacyReviewPending`).

## 3. Arquitetura de Navegação (5 Áreas Principais)
| Área Principal | Propósito | Cabeçalho Contextual |
|---|---|---|
| **Meus anéis** | Editor visual de posições (4/6/8), perfis por aplicativo, Undo/Redo e teste do menu radial | `+ Novo perfil` · `Testar anel` |
| **Biblioteca** | Catálogo de ações prontas (`Ações prontas`) + 11 pacotes neutros (`Orbit Recipes`) com prévia e desfazer | `Orbit Recipes` · `Criar ação` |
| **Automações** | Estúdio em 3 colunas (lista/modelos à esquerda, etapas limpas ao centro, `StepInspector` sob demanda à direita) + `Ambientes` | `+ Nova automação` · `Simular` |
| **Assistente** | `Criar` (11 intenções rápidas, Criador, Orbit Context, Diagnóstico), `Modelos`, `Fluxos`, `Projetos` (vazio por padrão), `Histórico` (opt-in) | `Buscar modelos` · `Novo prompt` |
| **Configurações** | Hub unificado em **13 subáreas** com busca dedicada no cabeçalho | `Pesquisar configurações...` |

Controles discretos no rodapé da barra lateral: **Modo privado (`Orbit Private`)** e **Ajuda** (reabre onboarding).

## 4. Capacidades Centrais V5.0
- **Orbit Quick (`Ctrl+K` ou digitar letra com anel aberto):** busca unificada offline por ações, receitas, modelos de automação, 13 subáreas de configurações, prompts, perfis, ambientes, calculadora segura e conversor de unidades.
- **Orbit Context (4 níveis progressivos):** App ativo → Perfil → Tipo de conteúdo fornecido pelo usuário (`Texto`, `Código`, `Link`, `Número`, `Arquivo`, `Pasta`) → Seleção explícita sob demanda, sem monitoramento silencioso.
- **Orbit Private:** desliga gravação de históricos e bloqueia abertura externa de IA, com limpeza de buffers locais e comunicação honesta dos limites do sistema operacional.
- **Orbit Recipes:** 11 pacotes neutros (`Uso cotidiano`, `Escritório`, `Estudos`, `Programação`, `Design`, `Engenharia`, `Reuniões`, `Comunicação`, `Multimídia`, `Inteligência artificial`, `Acessibilidade`) com pré-visualização, confirmação e desfazer.
- **Orbit Learn:** dicas contextuais discretas sob o anel (desativáveis em Acessibilidade).
- **Orbit Dial:** controle giratório com interceptação restrita ao foco/hover do controle e opção de reduzir instruções.
- **Acessibilidade WCAG 2.2 AA:** alto contraste, modo canhoto, escala de texto (`100%/115%/130%`), tolerância a movimento involuntário, ativação por permanência (Dwell) opcional, movimento reduzido e navegação 100% por teclado.
