# Orbit Actions

> **Your actions. Within reach.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/brand/orbit-actions-transparent.png" width="360">
  <img alt="Logotipo oficial do Orbit Actions" src="src/assets/brand/orbit-actions-icon-transparent.png" width="96">
</picture>

[Identidade visual e geração dos ícones](docs/BRANDING.md)

[English](README.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Segurança](SECURITY.md)

O Orbit Actions é um menu radial de código aberto para Windows 10 e 11 (x64). Pressione `Ctrl + Alt + Espaço` para abrir o menu. Na configuração padrão, Copiar fica no topo e Colar fica na parte inferior. Use `Esc` para cancelar.

[Instalação e compilação](docs/INSTALLATION.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Como contribuir](CONTRIBUTING.md)

---

## Por que o Orbit Actions?

Alternar janelas, repetir atalhos desconfortáveis ou procurar comandos em menus interrompe a concentração. O **Orbit Actions** abre um disco radial sólido e discreto exatamente sob o cursor, mantendo suas ações mais frequentes em direções fixas para preservar a memória muscular.

- **100% gratuito e open source** — sem assinaturas, anúncios, recursos bloqueados ou telemetria.
- **Offline e local-first** — sem dependência de nuvem; ícones SVG embutidos, estilos locais e configurações em `%APPDATA%\OrbitActions\config.json` funcionam totalmente offline.
- **Leve no sistema** — construído com Tauri v2, Rust, React e WebView2 nativo do Windows.

---

## Funcionalidades Reais (`v0.2.0-alpha.2`)

- **Disco Radial Sólido e Opaco (`380 × 380 px`):** fundo fosco com **Centro Seguro de `148 px`** (cancela com segurança), layouts configuráveis de `4` (`90°`), `6` (`60°`) ou `8` (`45°`) posições, preservação não destrutiva (`slotArchive`) e navegação completa por teclado (`Setas`, `Home`, `End`, `1–8`, `Esc`).
- **Janela de Configurações Desktop (`Configurações...`):** aberta sob demanda pela bandeja do sistema (`1120 × 760 px`) com cinco seções:
  - **Meu anel:** prévia interativa de `360 × 360 px`, reordenação horária/anti-horária, alternância `4/6/8` posições, modal `Testar 380 px`, inspetor de ações (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`, `empty`), biblioteca local de ícones SVG e upload sanitizado de ícone personalizado.
  - **Ativação:** escolha entre `Teclado`, `Mouse` ou `Ambos`, atalho global dinâmico (padrão `Ctrl + Alt + Espaço`), botão de mouse configurável (`right-hold`, `middle-click`, `xbutton1`, `xbutton2`), limiar (`120–600 ms`), tolerância de arraste (`4–32 px`), regras de cancelamento e área de teste segura.
  - **Preferências:** temas **Lunar** (padrão) e **Alchemy**, modo independente **Silent**, **Reduzir movimento**, rótulos nos slots, opacidade (`0.1–1.0`), simulador de posicionamento adaptativo (`100%`, `125%`, `150%`), inicialização automática sincronizada com o Windows e **Onboarding** opcional em 4 etapas.
  - **Sobre:** metadados verificados e logotipo oficial do Orbit Actions.
  - **Desenvolvedor / Developer:** autoria, canais oficiais, links do projeto e alternância de idioma PT-BR/EN.
- **Ativação e Restauração de Foco no Windows:** hook `WH_MOUSE_LL` exclusivo de mouse com replay `SendInput` (preservando cliques rápidos e arrastes nativos do botão direito), captura e restauração da janela ativa (`HWND`) antes de enviar atalhos de teclado.
- **Integração Windows:** trava de instância única (`CreateMutexW`), binário GUI sem console, persistência atômica local em JSON e inicialização opcional por usuário (`HKCU\...\Run` com `--autostart` silencioso).

### Sequência Ergonômica Padrão das 8 Ações (Sentido Horário a Partir de 12h)

| Posição | Ação | Comportamento no Windows |
| :--- | :--- | :--- |
| **12h** (`-90°`) | **Copiar** | Devolve o foco e envia `Ctrl + C` |
| **1h30** (`-45°`) | **Buscar** | Envia `Ctrl + F` no app ativo *(ou `Win + S` na Área de Trabalho)* |
| **3h** (`0°`) | **Capturar** | Abre Captura de Tela (`ms-screenclip:` / `Win + Shift + S`) |
| **4h30** (`45°`) | **Nova nota** | Abre o Bloco de Notas (`notepad.exe`) |
| **6h** (`90°`) | **Colar** | Devolve o foco e envia `Ctrl + V` *(oposto direto de Copiar)* |
| **7h30** (`135°`) | **Pasta** | Abre `%USERPROFILE%\Downloads` no Explorer |
| **9h** (`180°`) | **Desfazer** | Devolve o foco e envia `Ctrl + Z` |
| **10h30** (`225°`) | **Abrir link** | Valida URL `http(s)`/`www` da área de transferência e abre no navegador *(fallback Google)* |

---

## Requisitos, Instalação e Limitações

- **Sistema suportado:** Windows 10 (1803+) ou Windows 11 (64 bits) com WebView2 Runtime. *(Outros sistemas operacionais ainda não são suportados nem testados.)*
- **Guias técnicos:** [docs/INSTALLATION.md](docs/INSTALLATION.md), [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md) e [docs/RELEASE.md](docs/RELEASE.md).
- **Limitações atuais (`v0.2.0-alpha.2`):** suporte exclusivo ao Windows (`x86_64`); a maior parte da interface permanece em `pt-BR` (a página Desenvolvedor também oferece `en-US`); binários alpha ainda não possuem assinatura digital (o Windows SmartScreen pode exibir aviso de editor desconhecido); instalador `.msi` omitido enquanto houver sufixo `-alpha.x`; validação interativa ao vivo na sessão real do Windows registrada em [docs/TESTING.md](docs/TESTING.md).

## Licença e Créditos

- **Licença:** **Apache License 2.0** ([LICENSE](LICENSE) | [NOTICE](NOTICE) | [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- **Autor e mantenedor:** **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)).
- **Portfólio:** [toliveiralima.pages.dev](https://toliveiralima.pages.dev/) · **E-mail:** [toliveiralima.dev@outlook.com](mailto:toliveiralima.dev@outlook.com) · [LinkedIn](https://www.linkedin.com/in/thiagooliveiralima94/).
- **Projeto:** [Código-fonte](https://github.com/toliveiralima/orbit-actions) · [Reportar problemas](https://github.com/toliveiralima/orbit-actions/issues) · [Identidade visual](docs/BRANDING.md).
