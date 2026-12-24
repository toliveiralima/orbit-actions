---
name: orbit-build
description: >-
  Use this skill when implementing approved features, UI components, or native
  desktop integrations for Saturnus Actio following DESIGN.md and docs/DECISIONS.md.
---

# Orbit Build

Skill para implementar funcionalidades aprovadas com código simples, modular, tipado, leve e aderente aos requisitos reais de desktop.

## Quando usar
- Após aprovação do design e da arquitetura/plano da funcionalidade.
- Ao construir componentes de interface, lógica de ações, atalhos globais, overlay, bandeja do sistema ou persistência local.

## Procedimento
1. Consultar `DESIGN.md`, `docs/DECISIONS.md` e `docs/STATUS.md` antes de codificar.
2. Seguir o fluxo `Entender → Planejar → Implementar → Testar → Revisar → Documentar`.
3. Reaproveitar utilitários, tokens e componentes já existentes; manter funções pequenas, tipadas e sem lógica duplicada.
4. Garantir comportamento de UX aprovado: preservar memória muscular (posições estáveis, sem reorganização automática) e nunca acionar ações apenas por hover.
5. Priorizar renderização sob demanda, recursos vetoriais leves, baixo uso de RAM e CPU próxima de zero em repouso.
6. Validar integrações nativas no sistema operacional real (janelas flutuantes, transparência, foco, atalhos globais, mouse, múltiplos monitores, DPI), sem confundir preview web com funcionamento desktop.
7. Executar verificações locais da stack e atualizar `docs/STATUS.md`.

## Restrições
- Não iniciar implementação definitiva antes de receber o design e aprovar arquitetura/requisitos principais.
- Não adicionar dependências relevantes sem aprovação.
- Não implementar keylogger, captura indiscriminada de teclas, telemetria oculta ou privilégios administrativos desnecessários.

## Critérios de conclusão
- Funcionalidade implementada conforme critérios de aceitação e `DESIGN.md`.
- Código limpo, compilando/executando sem regressões e com verificações executadas registradas.
