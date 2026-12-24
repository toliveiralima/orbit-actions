---
name: orbit-quality
description: >-
  Use this skill when running code reviews, tests, security and privacy checks,
  accessibility audits, performance measurements, or visual fidelity verification against DESIGN.md.
---

# Orbit Quality

Skill para assegurar qualidade técnica, segurança, privacidade, acessibilidade, desempenho e fidelidade visual do Saturnus Actio.

## Quando usar
- Antes de concluir qualquer entrega relevante, integração nativa ou preparação de release.
- Para auditar segurança, dependências, acessibilidade, regressões ou conformidade com `DESIGN.md`.

## Procedimento
1. Verificar o escopo da mudança e selecionar as verificações adequadas à stack ativa (linters, tipagem estrita, testes unitários/integração, testes nativos, auditoria de dependências/segredos).
2. Revisar segurança e privacidade:
   - Estratégia local-first e menor privilégio.
   - Validação de entradas e comandos executados.
   - Ausência de segredos versionados, telemetria não autorizada, keylogger ou execução remota arbitrária.
3. Revisar acessibilidade (contraste, foco, teclado, legibilidade em diferentes DPIs).
4. Avaliar desempenho com medições reais (memória, CPU em repouso, tempo de resposta), nunca inventando benchmarks.
5. Comparar UI implementada com `DESIGN.md` e referências originais.
6. Emitir relatório objetivo classificando cada verificação exclusivamente como `PASS`, `FAIL`, `NOT RUN` ou `BLOCKED`, diferenciando testes web, integração e nativos.

## Restrições
- Nunca reportar teste não executado como aprovado.
- Não instalar ferramentas redundantes de análise se as existentes já cobrem a necessidade.

## Critérios de conclusão
- Todas as verificações aplicáveis executadas após a última edição e reportadas com estado explícito e evidências observadas.
