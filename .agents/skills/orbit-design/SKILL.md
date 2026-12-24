---
name: orbit-design
description: >-
  Use this skill when receiving, importing, analyzing, or implementing designs
  from Google Stitch (links, Stitch MCP, DESIGN.md, PNG, SVG, HTML/CSS, tokens,
  or prototypes) while preserving Saturnus Actio's Saturn identity and accessibility.
---

# Orbit Design

Skill para receber o design definitivo do Google Stitch, extrair tokens e componentes reutilizáveis, preservar originais e garantir fidelidade visual e acessibilidade no desktop.

## Quando usar
- Ao receber link do Google Stitch, acesso via Stitch MCP, `DESIGN.md`, PNG, SVG, capturas, código HTML/CSS, tokens ou protótipos.
- Ao mapear componentes visuais para implementação ou revisar fidelidade contra `DESIGN.md`.

## Procedimento
Executar as 13 etapas na ordem abaixo:
1. **Identificar os arquivos:** listar todo material recebido (MCP, links, `DESIGN.md`, PNG, SVG, HTML/CSS, assets).
2. **Verificar integridade:** confirmar leitura, dimensões e ausência de arquivos corrompidos ou incompletos.
3. **Preservar os originais:** armazenar entregas brutas em `docs/design/references/` sem sobrescrever nem alterar os originais.
4. **Analisar a experiência:** revisar fluxo de uso, clareza de leitura, zona neutra central, prevenção de ativações acidentais e memória muscular.
5. **Extrair componentes reutilizáveis:** decompor elementos do menu radial, centro funcional, arcos de seleção e janela de configurações.
6. **Identificar cores, fontes e espaçamentos:** mapear valores exatos presentes no design recebido.
7. **Organizar tokens em `DESIGN.md`:** atualizar `DESIGN.md` como fonte única da verdade (substituindo o estado pendente apenas pelo que estiver confirmado).
8. **Identificar estados e interações:** documentar repouso, foco, seleção direcional, confirmação, cancelamento, erro e variação silenciosa.
9. **Avaliar acessibilidade:** verificar contraste, legibilidade, navegação por teclado, escalas DPI e feedback não dependente apenas de cor.
10. **Identificar inconsistências:** apontar divergências entre telas, tokens ou nomenclaturas.
11. **Avaliar viabilidade desktop:** verificar transparência, overlay, renderização vetorial leve, múltiplos monitores e impacto de CPU/RAM.
12. **Propor melhorias relevantes:** sugerir ajustes objetivos sem descaracterizar a identidade visual aprovada.
13. **Preparar plano de implementação:** detalhar componentes, ordem de construção e critérios de validação visual.

## Restrições
- Não modificar projetos no Google Stitch sem autorização explícita.
- Não tratar código HTML/CSS exportado pelo Stitch como arquitetura final do aplicativo.
- Preservar **Saturno** como assinatura visual (nunca usar "Arcana").
- Sobre `google-labs-code/stitch-skills` (Apache-2.0): avaliar seletivamente apenas skills que agreguem valor real (ex.: extração de tokens/componentes) sem duplicar este fluxo.

## Critérios de conclusão
- Originais preservados intactos em `docs/design/references/`.
- `DESIGN.md` atualizado com tokens, componentes, estados e pendências/inconsistências registradas.
- Plano de implementação pronto para aprovação e execução com `orbit-build`.
