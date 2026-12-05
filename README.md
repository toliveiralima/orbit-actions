# Orbit Actions

Aplicativo desktop de produtividade com **menu radial flutuante** para acesso rápido a ações, atalhos, comandos e ferramentas — projetado para reduzir cliques, movimentos desnecessários, interrupções e esforço cognitivo.

- **Modelo:** 100% gratuito e open source (finalidade inicial não comercial).
- **Identidade visual:** planeta **Saturno** (minimalismo orbital, astronomia clássica e ocultismo discreto).

> **Note for the international community:** Orbit Actions is a free, open-source desktop radial action menu currently in its environment-setup phase. Public English documentation, contribution guidelines, and an OSI-approved license will be added prior to the first public release.

## Estado Atual

- **Ambiente de desenvolvimento:** configurado e validado localmente no Google Antigravity.
- **Design definitivo:** **pendente** (sendo desenvolvido no Google Stitch).
- **Arquitetura desktop:** **pendente** (será definida após o recebimento do design e aprovação dos requisitos principais).
- **Licença definitiva:** **pendente** (uma licença reconhecida pela OSI — MIT, Apache-2.0, GPLv3 ou MPL-2.0 — será avaliada e escolhida antes da publicação).

## Estrutura Atual do Workspace

```text
orbit-actions/
├── .agents/
│   └── skills/          # 7 skills sob demanda (orbit-plan, orbit-design, orbit-build, orbit-fix, orbit-quality, orbit-release, orbit-community)
├── .github/             # Reservado para workflows e templates futuros
├── docs/
│   ├── design/
│   │   └── references/  # Originais preservados de referências e entregas do Google Stitch
│   ├── DECISIONS.md     # Registro de decisões aprovadas e pendências
│   └── STATUS.md        # Estado atual do ambiente, auditoria e próximos passos
├── AGENTS.md            # Regras permanentes e papéis especializados
├── DESIGN.md            # Identidade visual e especificação de design (aguardando Stitch)
├── README.md            # Apresentação do projeto
├── .editorconfig        # Padrão neutro de formatação
└── .gitignore           # Regras de exclusão de caches, builds e segredos
```

## Próximo Passo

Receber o design definitivo do Google Stitch e analisá-lo com a skill `orbit-design` antes de definir a arquitetura do aplicativo.
