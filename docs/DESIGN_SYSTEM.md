# Design System — Saturnus Actio

Sistema de design focado em **clareza, leveza, contraste WCAG e identidade orbital discreta**, sem `backdrop-filter: blur` pesado e totalmente offline.

## 1. Design Tokens Semânticos (`src/styles/tokens.css`)

Os tokens canônicos `--saturnus-*` centralizam a paleta oficial e alimentam os aliases `--orbit-*` existentes (evitando quebrar temas ou componentes legados):

- **Deep Space:** `#000000` (`--saturnus-deep-space`)
- **Lunar Surface:** `#121212` (`--saturnus-lunar-surface`)
- **Saturn Violet:** `#7B50F7` (`--saturnus-violet`)
- **Amethyst:** `#A78BFA` (`--saturnus-amethyst`)
- **Lavender:** `#C4B5FD` (`--saturnus-lavender`)
- **Alchemy Gold:** `#D9A441` (`--saturnus-alchemy-gold`)
- **Light Surface:** `#F8FAFC` (`--saturnus-light-surface`)
- **Primary Text Dark:** `#F8FAFC` (`--saturnus-text-dark`)
- **Primary Text Light:** `#111827` (`--saturnus-text-light`)

## 2. Temas Suportados

1. **Lunar (padrão):** preto profundo, superfícies foscas `#121212`, bordas `1px`, acento violeta/ametista.
2. **Alchemy:** superfícies escuras aquecidas com acento dourado `#D9A441`.
3. **Claro (`Light`):** fundo `#F8FAFC` e tipografia `#111827` com bordas suaves.
4. **Sistema (`System`):** acompanha `prefers-color-scheme` automaticamente.
5. **Alto contraste (`High Contrast`):** foco reforçado em `#C4B5FD`, bordas explícitas e contraste reforçado para acessibilidade.
6. **Modo Silencioso (`Silent`):** toggle independente que remove guias ornamentais (incluindo o anel orbital interno no menu radial) e reduz movimento.

## 3. Componentes de Marca (`src/components/SaturnusLogo.tsx`)

- `<SaturnusMark variant="..." size={...} />` — renderiza o símbolo orbital vetorial em `theme`, `violet`, `alchemy`, `mono-white`, `mono-black`, `light`, `dark` ou `tray`.
- `<SaturnusLogo variant="..." height={...} />` — logotipo horizontal com wordmark `Saturnus Actio` em `viewBox="0 0 320 64"` (uso direto em `AboutPanel` e `DeveloperPanel`).
- `OrbitBrandLogo.tsx` e `OrbitBrandMark.tsx` permanecem apenas como wrappers `@deprecated` de compatibilidade apontando para `SaturnusLogo` / `SaturnusMark`.

## 4. Menu Radial

- Geometria opaca de `380 × 380 px` (overlay) e `360 × 360 px` (editor), com **Centro Seguro** de `148 px`.
- Guia orbital concêntrica sutil (`safeCenterRadius + 6`) adicionada em `OrbitArcFeedback.tsx` (oculta automaticamente em modo `Silent`).
- Suporte a `4`, `6` ou `8` posições com `aria-label` padronizado (`"Menu radial Saturnus Actio"` / `"Saturnus Actio radial menu"`).
- Transições curtas (`200ms`) respeitando `prefers-reduced-motion` e `[data-reduced-motion="true"]`.

## 5. Orçamento de CSS e Desempenho

- Mantemos `entryCSS <= 25 KB`, `totalCSS <= 100 KB` e `entryJS <= 500 KB` (validados por `scripts/check-bundle-budget.mjs`).
- Nenhum efeito de sombra pesada, blur em tempo real ou animação contínua em repouso.

## 6. Tipografia e Acessibilidade

- **Geist** para interface e **JetBrains Mono** para atalhos/valores numéricos (`tabular-nums`).
- Escala de texto ajustável (`100%`, `115%`, `130%`) via `--text-scale`.
- Navegação completa por teclado (`Tab`, `Shift+Tab`, `Setas`, `Home`, `End`, `1–8`, `Ctrl+K`, `Esc`) e switches `role="switch"` com `aria-labelledby`.
