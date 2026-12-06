# Orbit Actions

> **Your actions. Within reach.**

[English](README.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Segurança](SECURITY.md)

Um lançador radial de ações gratuito e open source para Windows, criado para agilizar fluxos de trabalho, reduzir cliques desnecessários e aumentar a produtividade diária.

---

## Por que o Orbit Actions?

Alternar janelas, repetir atalhos desconfortáveis ou procurar comandos em menus interrompe a concentração. O **Orbit Actions** abre um disco radial sólido e discreto exatamente sob o cursor, mantendo suas ações mais frequentes em direções fixas para preservar a memória muscular.

- **100% gratuito e open source** — sem assinaturas, anúncios, recursos bloqueados ou telemetria.
- **Offline e local-first** — sem dependência de nuvem; fontes e ícones SVG embutidos funcionam offline.
- **Leve no sistema** — construído com Tauri v2, Rust, React e WebView2 nativo do Windows.

---

## Funcionalidades Reais (`v0.1.0-alpha.1`)

- **Disco Radial Sólido e Opaco (`380 × 380 px`):** fundo fosco com **Centro Seguro de `148 px`** (cancela com segurança) e botões de `76 × 76 px` distribuídos em setores de `45°`.
- **Ativação ao Segurar Botão Direito (`240 ms`):** segure brevemente o botão direito, deslize até uma ação e solte (ou solte no centro e clique). Cliques rápidos (`< 240 ms`) e arrastes (`> 10 px`) continuam funcionando nativamente via `SendInput`.
- **Alternativas de Ativação:** atalho global `Ctrl + Alt + Espaço` e ícone **Saturno (`Orbit Sigil`)** na bandeja do sistema.
- **Restauração de Foco:** captura a janela ativa (`HWND`) antes de abrir e devolve o foco antes de enviar atalhos como `Ctrl+C`, `Ctrl+V`, `Ctrl+Z` e `Ctrl+F`.
- **Integração Windows:** trava de instância única (`CreateMutexW`), binário GUI sem janela de prompt e opção de iniciar com o Windows na bandeja (`HKCU\...\Run` com `--autostart` silencioso).
- **Saturn Design System:** tema **Lunar** (padrão), **Alchemy** (alternativo) e modo independente **Silent** (redução de ornamentação).

### Sequência Ergonômica das 8 Ações (Sentido Horário a Partir de 12h)

| Posição | Ação | Comportamento no Windows |
| :--- | :--- | :--- |
| **12h** (`-90°`) | **Copiar** | Devolve o foco e envia `Ctrl + C` |
| **1h30** (`-45°`) | **Buscar** | Envia `Ctrl + F` no app ativo *(ou `Win + S` na Área de Trabalho)* |
| **3h** (`0°`) | **Capturar** | Abre Captura de Tela (`ms-screenclip:` / `Win + Shift + S`) |
| **4h30** (`45°`) | **Nova nota** | Abre o Bloco de Notas (`notepad.exe`) |
| **6h** (`90°`) | **Colar** | Devolve o foco e envia `Ctrl + V` *(oposto direto de Copiar)* |
| **7h30** (`135°`) | **Pasta** | Abre a pasta `Downloads` no Explorer |
| **9h** (`180°`) | **Desfazer** | Devolve o foco e envia `Ctrl + Z` |
| **10h30** (`225°`) | **Abrir link** | Valida URL `http(s)`/`www` da área de transferência e abre no navegador *(fallback Google)* |

---

## Requisitos, Instalação e Limitações

- **Sistema suportado:** Windows 10 (1803+) ou Windows 11 (64 bits) com WebView2 Runtime. *(Outros sistemas operacionais ainda não são suportados nem testados.)*
- **Guias técnicos:** [docs/INSTALLATION.md](docs/INSTALLATION.md), [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) e [docs/TESTING.md](docs/TESTING.md).
- **Limitações da versão `v0.1.0-alpha.1`:** as 8 ações, o tempo de `240 ms` e o atalho `Ctrl + Alt + Espaço` ainda são padrões fixos; o editor visual de configurações será entregue na próxima etapa ([ROADMAP.md](ROADMAP.md)). Binários alpha não possuem assinatura digital comercial.

## Licença e Créditos

- **Licença:** pendente de aprovação definitiva pelo mantenedor (`Apache-2.0` recomendada — compatibilidade verificada em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- **Autor e mantenedor:** **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)).
