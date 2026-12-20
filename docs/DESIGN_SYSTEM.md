# Orbit Actions — Design System V2 (`DESIGN_SYSTEM.md`)

## 1. Filosofia Visual
- **Precisão orbital e contenção:** superfícies sólidas foscas, bordas nítidas de `1 px`, hierarquia clara por contraste e espaçamento, zero `backdrop-filter` pesado (essencial para desempenho no Intel Celeron J4125 e WebView2).
- **Um foco principal por tela:** ações primárias em violeta sólido (`#8B5CF6`); controles secundários em superfície elevada (`#202126`) com borda sutil (`#27282D`).

## 2. Tokens Semânticos (`src/styles/tokens.css`)
| Token | Valor (Tema Lunar) | Uso |
|---|---|---|
| `--orbit-bg` | `#08090B` | Fundo principal da janela |
| `--orbit-surface` | `#0E0F12` | Painéis, barra lateral e cartões |
| `--orbit-surface-elevated` | `#17181C` | Campos, etapas e blocos internos |
| `--orbit-surface-hover` | `#202126` | Estado hover de controles |
| `--orbit-surface-active` | `#282930` | Estado ativo/pressionado |
| `--orbit-border-subtle` | `#27282D` | Divisórias e bordas padrão (1 px) |
| `--orbit-border` | `#33343B` | Bordas de campos e superfícies destacadas |
| `--orbit-primary` | `#8B5CF6` | Ação primária, seleção e acento Saturno |
| `--orbit-accent` | `#B497FF` | Realce sutil, ícones ativos e arcos |
| `--orbit-on-bg` | `#F5F5F7` | Texto primário |
| `--orbit-secondary` | `#A1A1AA` | Texto secundário e metadados |
| `--orbit-success` | `#34D399` | Estado pronto, confirmação e Orbit Private |
| `--orbit-warning` | `#FBBF24` | Configuração necessária e alertas de privacidade |
| `--orbit-error` | `#F87171` | Erros de validação e falhas |

### Temas Suportados
1. **Lunar** (padrão grafite profundo + violeta).
2. **Alchemy** (obsidiana + ouro fosco `#C5AA75`).
3. **Claro** (superfícies claras nítidas `#F6F7F9` / `#FFFFFF` + `#6D28D9`).
4. **Sistema** (acompanha `prefers-color-scheme`).
5. **Alto contraste** (WCAG AAA, preto puro `#000000` + foco amarelo `#FDE047`).

## 3. Tipografia Local
- **UI:** `Geist` (`public/fonts/geist-latin-wght-normal.woff2`) com fallback de sistema.
- **Monoespaçada / Atalhos / Números:** `JetBrains Mono` (`public/fonts/jetbrains-mono-latin-wght-normal.woff2`) + `font-variant-numeric: tabular-nums`.
- **Escala de Acessibilidade:** `html[data-text-scale="100"|"115"|"130"]` (`100%`, `115%`, `130%`).

## 4. Laboratório de Exploração Visual da Marca (`BrandExplorationLab.tsx`)
Localizado de forma isolada em **Configurações → Aparência → Exploração visual da marca (5 propostas)** sem substituir os assets oficiais:
- **A — Classic:** Saturno minimalista refinado.
- **B — Radial:** Saturno integrado à geometria do menu radial.
- **C — Minimal:** símbolo orbital monocromático de alto rendimento em tamanhos pequenos.
- **D — Signature:** monograma `O` com órbita inclinada.
- **B + D — Híbrida (`Radial Signature`):** combina monograma orbital com arcos radiais externos.

Cada proposta é avaliada em: versão isolada, horizontal escura, horizontal clara, modo monocromático, barra lateral, centro radial, bandeja (`16 px`), ícone de aplicativo e tira exata de legibilidade em `16 / 24 / 32 / 48 / 64 / 128 / 256 px`.

## 5. Responsividade e Ergonomia
- Validado sem overflow horizontal de `1280×720` (`scrollWidth === innerWidth`) até `1920×1080`.
- `html[data-left-handed="true"]` adapta ergonomicamente o editor do anel para usuários canhotos.
- Notificações de salvamento usam toast flutuante no canto inferior direito (`.orbit-floating-toast`), preservando a largura útil do cabeçalho contextual em telas compactas.
