---
name: orbit-plan
description: >-
  Use this skill when understanding new user needs, scoping features, comparing
  architectural options, or planning milestones for Saturnus Actio before implementation.
---

# Orbit Plan

Skill para estruturar requisitos, avaliar alternativas simples e definir planos objetivos antes de escrever código ou alterar o sistema.

## Quando usar
- Ao iniciar uma nova funcionalidade, mudança de UX ou avaliação de arquitetura desktop.
- Quando houver necessidade de comparar stacks (`Tauri + Rust + React`, `Electron + React`, `C# + .NET`) após definição dos requisitos principais.

## Procedimento
1. Ler `docs/STATUS.md` e `docs/DECISIONS.md` para recuperar contexto e decisões já aprovadas.
2. Clarificar o problema real do usuário, priorizando redução de cliques, movimentos, interrupções e esforço cognitivo.
3. Definir escopo mínimo viável e critérios de aceitação verificáveis.
4. Quando o tema for escolha arquitetural, comparar objetivamente as opções quanto a memória, CPU em repouso, inicialização, latência, overlay transparente, atalhos globais, mouse, foco, múltiplos monitores, DPI, segurança, instalação e manutenção; se necessário, propor uma PoC pequena e reversível.
5. Agrupar decisões que exigem aprovação do proprietário (arquitetura definitiva, novas dependências relevantes, permissões sensíveis, UX crítica).
6. Após aprovação, registrar a decisão em `docs/DECISIONS.md` e atualizar `docs/STATUS.md`.

## Restrições
- Não criar arquiteturas prematuras nem funcionalidades especulativas.
- Não instalar stacks completas apenas para testar possibilidades.
- Não repetir perguntas já respondidas em `docs/DECISIONS.md`.

## Critérios de conclusão
- Requisitos, opção recomendada (mais simples e aderente), riscos e critérios de aceitação documentados de forma objetiva.
- Aprovações pendentes claramente agrupadas, quando aplicável.
