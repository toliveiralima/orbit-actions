# Identidade Visual e Guia de Marca — Saturnus Actio

> **Status:** evolução de marca concluída a partir de **Orbit Actions** (sem afirmação de registro ou disponibilidade jurídica da marca — verificar INPI / USPTO / EUIPO antes de uso comercial).

## 1. Identidade Oficial Proposta

| Atributo | Valor |
| :--- | :--- |
| **Nome comercial** | **Saturnus Actio** |
| **Nome curto** | **Saturnus** |
| **Slug** | `saturnus-actio` |
| **Slogan internacional** | `Your actions. Within reach.` |
| **Slogan brasileiro** | `Suas ações. Ao seu alcance.` |
| **Desenvolvedor** | `toliveiralima.dev` (Thiago Oliveira Lima) |
| **Licença** | `Apache-2.0` |
| **Filosofia** | Gratuito, open source, local-first, offline, leve e sem telemetria |

*Saturnus* remete a Saturno em latim; *Actio* representa ação e execução. A marca comunica precisão, movimento orbital e eficiência em software profissional de produtividade — evitando estética infantil, excesso de brilho ou visual de jogo espacial.

## 2. Sistema de Logotipos SVG (`src/assets/brand/saturnus/`)

Todas as 15 variantes são vetores SVG estáticos, puros, sem `<script>`, sem URLs externas e com geometria de **lacuna orbital transparente** (sem máscaras dependentes de fundo):

- Planeta centrado em `(32, 32)`, inclinação `-22°`, esfera `R = 14.8`, anel `rx = 27.5`, `ry = 5.4`, traço `4.2`, lacuna transparente `2.1`.

| # | Arquivo | Finalidade |
| :-: | :--- | :--- |
| 1 | `saturnus-actio-logo-horizontal.svg` | Logotipo horizontal completo |
| 2 | `saturnus-actio-logo-vertical.svg` | Logotipo vertical empilhado |
| 3 | `saturnus-actio-mark.svg` | Símbolo isolado (Saturno minimalista) |
| 4 | `saturnus-actio-wordmark.svg` | Wordmark `Saturnus Actio` |
| 5 | `saturnus-actio-mono-white.svg` | Monocromático branco (fundos escuros) |
| 6 | `saturnus-actio-mono-black.svg` | Monocromático preto (fundos claros/impressão) |
| 7 | `saturnus-actio-light.svg` | Versão para fundo claro (`#111827`) |
| 8 | `saturnus-actio-dark.svg` | Versão para fundo escuro (`#F8FAFC`) |
| 9 | `saturnus-actio-violet.svg` | Versão oficial violeta (`#7B50F7` / `#A78BFA`) |
| 10 | `saturnus-actio-alchemy.svg` | Versão dourada Alchemy (`#D9A441`) |
| 11 | `saturnus-actio-tray.svg` | Ícone simplificado `32×32` para bandeja do Windows |
| 12 | `saturnus-actio-favicon.svg` | Favicon vetorial (espelhado em `public/favicon.svg`) |
| 13 | `saturnus-actio-app-icon.svg` | Ícone do aplicativo (`512×512` squircle) |
| 14 | `saturnus-actio-github-social.svg` | Banner social GitHub (`1280×640`) |
| 15 | `saturnus-actio-msstore-tile.svg` | Tile Microsoft Store (`300×300`) |

## 3. Paleta Oficial

| Token | Nome | Hex | Uso |
| :--- | :--- | :--- | :--- |
| `--saturnus-deep-space` | Deep Space | `#000000` | Fundo principal escuro |
| `--saturnus-lunar-surface` | Lunar Surface | `#121212` | Superfícies foscas e cartões |
| `--saturnus-violet` | Saturn Violet | `#7B50F7` | Acento primário da marca |
| `--saturnus-amethyst` | Amethyst | `#A78BFA` | Destaque em temas escuros |
| `--saturnus-lavender` | Lavender | `#C4B5FD` | Foco e alto contraste |
| `--saturnus-alchemy-gold` | Alchemy Gold | `#D9A441` | Tema Alchemy |
| `--saturnus-light-surface` | Light Surface | `#F8FAFC` | Fundo claro |
| `--saturnus-text-dark` | Primary Text Dark | `#F8FAFC` | Texto principal sobre escuro |
| `--saturnus-text-light` | Primary Text Light | `#111827` | Texto principal sobre claro |

## 4. Tipografia Offline

- **Geist** (`public/fonts/geist-latin-wght-normal.woff2`, SIL OFL 1.1): interface, títulos e comunicação.
- **JetBrains Mono** (`public/fonts/jetbrains-mono-latin-wght-normal.woff2`, SIL OFL 1.1): atalhos, contadores tabulares e dados técnicos.
- Zero dependência de CDN ou fontes externas.

## 5. Ícones Nativos Rasterizados e Ativos Históricos

Os ícones nativos do **Saturnus Actio** já foram rasterizados em **RGBA transparente (8 bits, canto `(0,0)` com alpha `0`)** via Chromium a partir da geometria vetorial oficial (`16, 20, 24, 32, 48, 64, 128, 256, 512` e `1024 px` em `src-tauri/icons/`, `128x128@2x.png`, `icon.png` e `src/assets/brand/saturnus/saturnus-actio-icon-1024.png`), usando traço reforçado sem círculo tracejado em `16–32 px` para legibilidade na bandeja/favicon. O `src-tauri/icons/icon.ico` contém os 6 frames multirresolução (`16, 24, 32, 48, 64, 256 px`, `16.599 bytes`) e está espelhado em `public/favicon.ico` (e `32x32.png` em `public/icons/32x32.png`), validados por `tests/branding.test.ts`.

Os ativos PNG históricos em `src/assets/brand/orbit-actions-*.png` foram preservados para rastreabilidade. O arquivo `src-tauri/icons/icon.icns` (macOS) não é usado no Windows e pode ser regenerado futuramente via `npx tauri icon src/assets/brand/saturnus/saturnus-actio-icon-1024.png`.

## 6. Nota Jurídica

O nome **Saturnus Actio** é uma identidade proposta pelo mantenedor. Antes de registro comercial, submissão à Microsoft Store ou proteção formal de marca, realize busca de anterioridade jurídica nos órgãos competentes.
