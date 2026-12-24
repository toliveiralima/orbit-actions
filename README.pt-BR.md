# Saturnus Actio

> **Suas ações. Ao seu alcance.**

<img alt="Logotipo horizontal Saturnus Actio" src="src/assets/brand/saturnus/saturnus-actio-logo-horizontal.svg" width="320">

[English](README.md) · [Release v0.5.1 (NSIS + MSI)](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1) · [Rebranding](docs/REBRANDING.md) · [Migração](docs/MIGRATION.md) · [Changelog](CHANGELOG.md) · [Segurança](SECURITY.md)

[![Release](https://img.shields.io/badge/release-v0.5.1-7B50F7?style=flat-square)](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1)
![Plataforma](https://img.shields.io/badge/platform-Windows%2010%2F11%20(x64)-121212?style=flat-square)
![Stack](https://img.shields.io/badge/stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%20%C2%B7%20TypeScript-1A1A1A?style=flat-square)
[![Licença](https://img.shields.io/badge/license-Apache--2.0-D9A441?style=flat-square)](LICENSE)
[![Windows CI](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml/badge.svg)](https://github.com/toliveiralima/orbit-actions/actions/workflows/ci.yml)

O **Saturnus Actio** *(evolução de Orbit Actions)* é um lançador radial gratuito, open source e **local-first** para Windows 10 e 11 (x64). Pressione `Ctrl + Alt + Espaço` (ou segure o botão do mouse configurado) para abrir um disco radial sólido exatamente sob o cursor — mantendo Copiar às 12h, Colar às 6h e suas ações frequentes sempre ao alcance.

> **Nota de Identidade e Compatibilidade:** a URL do repositório, o `identifier` permanente do Tauri e o diretório `%APPDATA%\OrbitActions\` foram preservados nesta etapa para proteger usuários existentes até aprovação de migração quebrável. Consulte [docs/MIGRATION.md](docs/MIGRATION.md).

[Instalação e compilação](docs/INSTALLATION.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Identidade visual](docs/BRANDING.md) · [Como contribuir](CONTRIBUTING.md)

---

## Capturas e Demonstração (`v0.4.0`)

<p align="center">
  <img src="docs/screenshots/orbit-radial-demo.gif" alt="Demonstração animada do menu radial do Saturnus Actio percorrendo os 8 slots, Assistente contextual e Saturnus Ring" width="420">
</p>
<p align="center">
  <img src="docs/screenshots/radial-overlay-lunar.png" alt="Menu radial 380px do Saturnus Actio no tema Lunar" width="49%">
  <img src="docs/screenshots/ring-editor-lunar.png" alt="Editor Meus anéis com 8 posições no tema Lunar" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/appearance-alchemy.png" alt="Configurações de Aparência no tema dourado Alchemy com prévia ao vivo e simulador de bordas" width="49%">
  <img src="docs/screenshots/library-recipes.png" alt="Pacotes de produtividade da Biblioteca com comparação lado a lado" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/assistant-studio.png" alt="Estúdio local offline do Assistente de prompts" width="76%">
</p>
<p align="center">
  <sub><em>As 5 capturas PNG e o GIF animado acima foram atualizados na prévia web em Chromium headless (<code>Saturnus Actio v0.4.0</code>, execução simulada — não são capturas nativas do Windows).</em></sub>
</p>

---

## Por que o Saturnus Actio?

Alternar janelas, repetir atalhos desconfortáveis ou procurar comandos em menus interrompe a concentração. O **Saturnus Actio** abre um disco radial sólido e discreto exatamente sob o cursor, preservando memória muscular com direções fixas.

- **100% gratuito e open source** — sem assinaturas, anúncios, paywalls ou telemetria.
- **Offline e local-first** — fontes `Geist` / `JetBrains Mono` empacotadas localmente, ícones SVG embutidos e persistência em `%APPDATA%\OrbitActions\config.json`.
- **Leve no sistema** — construído com Tauri v2, Rust, React e WebView2 nativo do Windows, com orçamento de bundle verificado no CI (`entryCSS <= 25 KB`, `totalCSS <= 100 KB`).

---

## Funcionalidades (`v0.4.0`)

- **Disco Radial Sólido e Opaco (`380 × 380 px`):** fundo fosco com **Centro Seguro de `148 px`** (cancela com segurança), layouts configuráveis de `4` (`90°`), `6` (`60°`) ou `8` (`45°`) posições com geometria adaptativa, preservação não destrutiva (`slotArchive`) e navegação completa por teclado (`Setas`, `Home`, `End`, `1–8`, `Esc`).
- **Hub Desktop de 5 Áreas (`pt-BR` / `en-US`):** janela aberta sob demanda pela bandeja:
  - **Meus anéis:** prévia interativa de `360 × 360 px`, reordenação, `4/6/8` posições, modal seguro `Testar anel (380 px)`, inspetor completo (`open-url`, `keyboard-shortcut`, `system-tool`, `open-directory`, `custom-command`, `global-search`, `empty`), biblioteca local SVG e upload sanitizado.
  - **Biblioteca:** 31 ações pesquisáveis, 11 pacotes (**Saturnus Recipes**) com diff lado a lado e snapshots do anel.
  - **Automações:** fluxos locais em múltiplas etapas, 8 modelos neutros, reordenação por arraste e simulação segura.
  - **Assistente:** criação e revisão de prompts 100% offline, 25 modelos, 10 fluxos guiados, histórico/projetos locais e cópia manual para navegador (zero chaves de API, zero telemetria).
  - **Configurações:** 13 subáreas (**Geral**, **Mouse e teclado**, **Gestos**, **Saturnus Ring**, **Aparência** com 5 temas: `Lunar`, `Alchemy`, `Claro`, `Sistema`, `Alto contraste`, **Acessibilidade** com escala real `100%`/`115%`/`130%`, **Integrações**, **Privacidade**, **Backup**, **Desempenho**, **Diagnóstico**, **Sobre** e **Desenvolvedor**).
- **Saturnus Quick (`Ctrl + K`):** busca rápida em ações, receitas, modelos, configurações e calculadora/conversor seguro sem `eval` (`src/core/safeCalc.ts`).
- **Integração Nativa Windows:** hook `WH_MOUSE_LL` exclusivo de mouse com replay `SendInput`, restauração de foco (`HWND`), instância única (`CreateMutexW`), binário GUI sem console e `--autostart` silencioso opcional.

### Sequência Padrão das 8 Ações

| Posição | Ação | Comportamento no Windows |
| :--- | :--- | :--- |
| **12h** (`-90°`) | **Copiar** | Devolve o foco e envia `Ctrl + C` |
| **1h30** (`-45°`) | **Buscar** | Envia `Ctrl + F` no app ativo *(ou `Win + S` na Área de Trabalho)* |
| **3h** (`0°`) | **Capturar** | Abre Captura de Tela (`ms-screenclip:` / `Win + Shift + S`) |
| **4h30** (`45°`) | **Nova nota** | Abre o Bloco de Notas (`notepad.exe`) |
| **6h** (`90°`) | **Colar** | Devolve o foco e envia `Ctrl + V` |
| **7h30** (`135°`) | **Pasta** | Abre `%USERPROFILE%\Downloads` no Explorer |
| **9h** (`180°`) | **Desfazer** | Devolve o foco e envia `Ctrl + Z` |
| **10h30** (`225°`) | **Abrir link** | Valida URL `http(s)`/`www` da área de transferência e abre no navegador |

---

## Download e Instalação (`v0.5.1`)

Baixe os instaladores Windows x64 na [página da release v0.5.1](https://github.com/toliveiralima/orbit-actions/releases/tag/v0.5.1):

- `Saturnus.Actio_0.5.1_x64-setup.exe` (instalador **NSIS**)
- `Saturnus.Actio_0.5.1_x64_en-US.msi` (instalador **WiX MSI**)
- `orbit-actions.exe` (executável portátil Windows)
- `SHA256SUMS.txt` (checksums SHA-256 para verificação)

Consulte [docs/INSTALLATION.md](docs/INSTALLATION.md) para verificação de hash, notas sobre SmartScreen (os instaladores Windows da versão 0.5.1 não têm assinatura digital) e compilação a partir do código-fonte.

## Segurança, Privacidade e Licença

- **Local-first e menor privilégio:** zero telemetria, zero keylogger, comandos diretos sem shell (`custom-command` bloqueia interpretadores e metacaracteres), SVGs sanitizados, ações do GitHub Actions fixadas por SHA completo, **SonarCloud Security Rating A (`0` issues)** e revisões automáticas **CodeRabbit**.
- **Licença:** **Apache License 2.0** ([LICENSE](LICENSE) | [NOTICE](NOTICE) | [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
- **Autor:** **Thiago Oliveira Lima** ([@toliveiralima](https://github.com/toliveiralima)) · [toliveiralima.pages.dev](https://toliveiralima.pages.dev/) · [toliveiralima.dev@outlook.com](mailto:toliveiralima.dev@outlook.com) · [LinkedIn](https://www.linkedin.com/in/thiagooliveiralima94/).
