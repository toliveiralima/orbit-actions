---
name: orbit-release
description: >-
  Use this skill when preparing builds, Windows installers, checksums, release notes,
  dependency license audits, or authorized GitHub releases for Saturnus Actio.
---

# Orbit Release

Skill para empacotar, validar instaladores reais e preparar lançamentos seguros e gratuitos do Saturnus Actio.

## Quando usar
- Ao preparar um build distribuível, instalador, notas de versão ou verificação pré-release.

## Procedimento
Seguir o fluxo `Validar → Build → Documentar → Criar Draft Prerelease → Validar ao vivo → Publicar`:
1. **Validar:** confirmar com `orbit-quality` que todos os testes aplicáveis e auditorias de dependências/segredos estão em `PASS`.
2. **Verificar licenciamento:** confirmar licença OSI aprovada em `LICENSE` e compatibilidade das licenças de dependências, ícones, fontes e assets distribuídos.
3. **Build:** gerar artefatos e instalador reproduzível usando apenas fluxos gratuitos (ex.: GitHub Actions dentro da cota gratuita, quando configurado).
4. **Testar instalador:** validar instalação, execução e desinstalação no sistema operacional alvo; gerar checksums (SHA-256).
5. **Documentar:** atualizar `README.md`, `CHANGELOG.md` e release notes, incluindo eventuais limitações de assinatura digital (sem tentar contornar avisos legítimos do SO).
6. **Draft Prerelease e Publicação:** após todos os checks automatizados em `PASS`, executar `git push` seguro (sem `--force`) e criar/atualizar a **draft prerelease** no GitHub quando aplicável; aguardar validação ao vivo e aprovação explícita antes de publicar a release definitiva (remover status `draft`).

## Restrições
- Nunca executar `--force` push, alteração de visibilidade de repositório ou publicação definitiva (não-draft) sem autorização explícita.
- Nunca publicar sem licença open source aprovada.
- Nunca habilitar serviços pagos ou contornar avisos legítimos de segurança do sistema operacional.

## Critérios de conclusão
- Artefatos e checksums gerados, instalador validado e documentação atualizada, aguardando apenas aprovação para publicar.
