---
name: orbit-fix
description: >-
  Use this skill when investigating bugs, regressions, build errors, or native
  desktop issues in Saturnus Actio using root-cause analysis and regression testing.
---

# Orbit Fix

Skill para diagnosticar e corrigir falhas de forma metódica, evitando alterações aleatórias ou soluções paliativas.

## Quando usar
- Diante de erros de compilação, falhas visuais, bugs de interação radial, problemas de foco/overlay/atalhos ou regressões em testes.

## Procedimento
Seguir rigorosamente: `Reproduzir → Investigar → Identificar causa → Corrigir → Testar regressão`.
1. **Reproduzir:** confirmar passos exatos e ambiente (web, integração ou desktop nativo Windows).
2. **Investigar:** ler logs, mensagens de erro e apenas os trechos de código relevantes.
3. **Identificar causa raiz:** isolar o motivo real da falha antes de editar arquivos.
4. **Corrigir:** aplicar a menor alteração segura e limpa que resolva a causa raiz sem quebrar fluxos existentes.
5. **Testar regressão:** validar o cenário corrigido e os testes relacionados; registrar o resultado real (`PASS`, `FAIL`, `NOT RUN`, `BLOCKED`).

## Restrições
- Não aplicar tentativas aleatórias sem entender a causa.
- Não mascarar falhas removendo validações ou relaxando asserções de teste.
- Se duas tentativas falharem, parar e reavaliar a hipótese com evidências antes de insistir.

## Critérios de conclusão
- Causa raiz documentada objetivamente.
- Correção aplicada e teste de regressão executado com resultado `PASS` verificado após a última edição.
