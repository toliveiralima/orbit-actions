# DESIGN — Saturnus Actio (Saturn Design System)

> [!IMPORTANT]
> **ESTADO: APROVADO PARA PoC NATIVA (`Tauri v2 + Rust + React`)**
> Os dados abaixo foram extraídos da entrega oficial do Google Stitch preservada em [stitch_orbit_actions_interface_design.zip](docs/design/references/stitch_orbit_actions_interface_design.zip), com os ajustes de produto aprovados pelo proprietário aplicados para a PoC.

## 1. Fonte Preservada e Escopo do Pacote

- **Entrega oficial preservada (intacta):** `docs/design/references/stitch_orbit_actions_interface_design.zip` (`79.259` bytes, 25 entradas):
  - `orbit_actions_saturn_design_system.md` (especificação principal do Saturn Design System).
  - `pasted_text_2_8c539d.txt` (prompt mestre de design).
  - **11 telas HTML/CSS de referência:** `proposta_a_lunar_menu_radial`, `proposta_b_alchemy_menu_radial`, `proposta_c_silent_modo_essencial`, `painel_comparativo_e_recomenda_o`, `configura_es_meu_anel`, `configura_es_ativa_o`, `configura_es_prefer_ncias`, `posicionamento_adaptativo_e_contexto`, `matriz_de_estados_e_varia_es_4_6_e_8_posi_es`, `identidade_visual_saturno_e_orbit_sigil`, `primeira_experi_ncia_onboarding`.
- **Referências conceituais anteriores:** `docs/design/references/Orbit_Actions_Referencias_Stitch.zip` (mantido intacto apenas como histórico conceitual).

## 2. Direção Visual e Identidade

- **Proporção estética orientadora:** 55% minimalismo funcional · 25% tecnologia contemporânea · 15% astronomia e geometria orbital · 5% simbolismo hermético discreto.
- **Direções e modos recebidos:**
  - **Lunar (identidade principal recomendada):** preto, superfícies neutras, violeta e ametista do portfólio.
  - **Alchemy (alternativa opcional):** obsidiana profunda, superfícies quentes, destaque em dourado envelhecido e octógono geométrico sutil.
  - **Silent (modo essencial / redução de ornamentação):** mesma arquitetura funcional com remoção de marcações angulares e Saturno vetorial simplificado.
- **Assinatura visual:** sistema vetorial oficial **Saturnus Actio** (`src/assets/brand/saturnus/`, 15 variantes SVG estáticas sem máscara, geometria `cx=32, cy=32, rotate(-22), R=14.8, rx=27.5, ry=5.4, stroke=4.2, gap=2.1`), com ícones rasterizados transparentes (`16–1024 px` e `icon.ico` de 6 frames) em `src-tauri/icons/`. O centro seguro (`SafeCenter`) consome diretamente `SaturnusMark` de `src/components/SaturnusLogo.tsx`. Os ativos históricos `Orbit Actions` permanecem apenas como referência de compatibilidade.
- **Restrições obrigatórias (Don'ts):**
  - Nunca usar **Arcana** como nome ou subtítulo.
  - Nunca usar estética medieval, pergaminho, tipografia gótica, caveiras, pentagramas dominantes ou neon/cyberpunk.
  - Nunca aplicar desfoque pesado em tempo real (`backdrop-blur`), gradientes excessivos ou animações contínuas/looping (sem rotação permanente de Saturno).
  - Nunca substituir ícones funcionais convencionais por símbolos esotéricos; ornamentos devem usar `pointer-events: none`.

## 3. Tokens Exatos (Recebidos do Stitch)

### 3.1 Cores (`Lunar`, Estados Semânticos e `Alchemy`)

```yaml
colors:
  # Lunar (Identidade Principal)
  background: "#000000"
  on-background: "#F5F5F5"
  surface: "#121212"
  on-surface: "#F5F5F5"
  surface-elevated: "#1A1A1A"
  on-surface-elevated: "#F5F5F5"
  surface-variant: "#121212"
  on-surface-variant: "#A3A3A3"
  primary: "#A78BFA"
  on-primary: "#000000"
  secondary: "#A3A3A3"
  on-secondary: "#000000"
  border: "#333333"
  ornament: "#555555"
  focus: "#C4B5FD"

  # Semântica de Estado
  success: "#4ADE80"
  on-success: "#0B1F13"
  warning: "#FBBF24"
  on-warning: "#1F1604"
  error: "#F87171"
  on-error: "#260909"

  # Alchemy (Alternativa)
  alchemy-background: "#0D0E11"
  alchemy-on-background: "#EEE6D7"
  alchemy-surface: "#1B1C21"
  alchemy-on-surface: "#EEE6D7"
  alchemy-elevated: "#25262B"
  alchemy-on-elevated: "#EEE6D7"
  alchemy-secondary: "#A39D92"
  alchemy-border: "#484136"
  alchemy-accent: "#C5AA75"
  alchemy-on-accent: "#0D0E11"
```

### 3.2 Tipografia

- **Famílias:** `Geist` (interface funcional) e `JetBrains Mono` (navegação, ação primária, links do desenvolvedor, atalhos de teclado e números tabulares `tabular-nums`). Tipografia ornamental nunca é usada em botões, configurações, atalhos ou nomes de ações.
- **Requisito desktop:** as telas exportadas carregam fontes e ícones via CDN; no aplicativo real, `Geist`, `JetBrains Mono` e os ícones SVG devem ser **empacotados localmente** (100% offline).

```yaml
typography:
  display-lg:         { fontFamily: "Geist", fontSize: "36px", fontWeight: 600, lineHeight: "44px", letterSpacing: "-0.5px" }
  display-lg-mobile:  { fontFamily: "Geist", fontSize: "28px", fontWeight: 600, lineHeight: "36px", letterSpacing: "-0.25px" }
  headline-lg:        { fontFamily: "Geist", fontSize: "24px", fontWeight: 600, lineHeight: "32px", letterSpacing: "-0.25px" }
  headline-md:        { fontFamily: "Geist", fontSize: "18px", fontWeight: 600, lineHeight: "26px", letterSpacing: "-0.15px" }
  title-sm:           { fontFamily: "Geist", fontSize: "15px", fontWeight: 600, lineHeight: "22px", letterSpacing: "0px" }
  body-md:            { fontFamily: "Geist", fontSize: "14px", fontWeight: 400, lineHeight: "22px", letterSpacing: "0px" }
  body-sm:            { fontFamily: "Geist", fontSize: "12px", fontWeight: 400, lineHeight: "18px", letterSpacing: "0.1px" }
  label-lg:           { fontFamily: "Geist", fontSize: "13px", fontWeight: 600, lineHeight: "18px", letterSpacing: "0.15px" }
  label-sm:           { fontFamily: "Geist", fontSize: "11px", fontWeight: 500, lineHeight: "16px", letterSpacing: "0.25px" }
  mono-sm:            { fontFamily: "JetBrains Mono", fontSize: "12px", fontWeight: 500, lineHeight: "16px", letterSpacing: "0px" }
```

### 3.3 Espaçamento, Formas, Elevação e Motion

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px

rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px

motion:
  state-change:  { duration: 90ms,  delay: 0ms, timingFunction: "ease-out" }
  radial-open:   { duration: 120ms, delay: 0ms, timingFunction: "cubic-bezier(0.2, 0, 0, 1)" }
  orbit-pulse:   { duration: 150ms, delay: 0ms, timingFunction: "ease-out" }
  surface-enter: { duration: 180ms, delay: 0ms, timingFunction: "cubic-bezier(0.2, 0, 0, 1)" }
```

- **Elevação:** camadas tonais foscas (`background` → `surface` → `surface-elevated`) + bordas sutis de `1px` (`border`), sem glassmorphism pesado.
- **Dimensões radiais no sistema:** referência de `280px` a `360px` lógicos no `design_system.md`, áreas interativas >= `44px` lógicos (ver inconsistência de `360px` vs `380px` na Seção 6).
- **Redução de movimento:** `prefers-reduced-motion` (e opção em Preferências) desativa expansões orbitais e mantém apenas transições instantâneas de contraste e contorno.

### 3.4 Voz e Conteúdo (`pt-BR`)

- Tom claro, direto e humano em português brasileiro; sem jargões herméticos nos controles visíveis (*Saturn Core*, *Orbit Pulse* e *Safe Center* ficam apenas na documentação).
- Capitalização em *sentence case* (`Meu anel`, `Testar meu anel`, `Adicionar ação`, `Alterações salvas`) e verbos orientados a resultado.
- Mensagens de erro informam o que ocorreu, o motivo quando conhecido e a ação de correção (ex.: abrir `Editar ação`).

## 4. Inventário das 11 Telas e Componentes Reutilizáveis

| Grupo | Telas do Stitch | Componentes Extraídos |
| :--- | :--- | :--- |
| **Menu Radial & Identidade** | `proposta_a_lunar_menu_radial`, `proposta_b_alchemy_menu_radial`, `proposta_c_silent_modo_essencial`, `painel_comparativo_e_recomenda_o`, `identidade_visual_saturno_e_orbit_sigil` | `RadialMenu` (8 posições padrão), `SaturnCore / SafeCenter` (cancela ao clicar/retornar), `OrbitArcFeedback` (arco direcional), `ActionSlot` e recorte compacto do Saturno a partir do logotipo oficial (16/24/32 px). |
| **Variações, Estados & Contexto** | `matriz_de_estados_e_varia_es_4_6_e_8_posi_es`, `posicionamento_adaptativo_e_contexto` | Variantes de `4` (90°), `6` (60°) e `8` (45°) posições; estados `Repouso`, `Selecionado`, `Foco teclado`, `Confirmação`, `Posição vazia`, `Indisponível/Bloqueada`, `Erro`; clamp em bordas/cantos mantendo posições estáveis (memória muscular). |
| **Configurações** | `configura_es_meu_anel`, `configura_es_ativa_o`, `configura_es_prefer_ncias` | `SettingsShell` (sidebar `Meu anel` / `Ativação` / `Preferências` + indicador `Orbit ativo`), `RingEditor`, `ActionInspector` (tipos: `Abrir URL`, `Atalho de teclado`, `Ferramenta do sistema`, `Abrir diretório`, `Comando personalizado`, `Pesquisa global`, `Posição livre` + confirmação opcional), `ShortcutRecorder` (`Teclado`, `Mouse`, `Ambos` + detector de conflito), `PreferencesPanel` + prévia instantânea. |
| **Primeira Experiência** | `primeira_experi_ncia_onboarding` | `OnboardingFlow` opcional em 4 passos (sem login/cadastro, botão `Pular`, área interativa de teste e link para Configurações). |

## 5. Estados de Interação Mapeados

- **Menu radial:** `Estado inicial` → `Ação destacada` (arco acompanha o ângulo e centro exibe nome/contexto) → `Confirmação` (`Orbit Pulse` breve) ou `Cancelamento` (`Esc` ou clique/retorno ao `Safe Center`).
- **Action Slot (comunicado por forma, borda, ícone e rótulo):** `Repouso`, `Selecionado`, `Foco teclado`, `Confirmação`, `Posição vazia`, `Indisponível (Bloqueada)`, `Erro` (banner/mensagem acionável com `Editar ação`).

## 6. Acessibilidade, Viabilidade Desktop e Inconsistências Encontradas

### Pontos fortes validados no pacote
- Zero uso de `backdrop-blur` / `backdrop-filter` nas 11 telas (ideal para Celeron J4125 / UHD 600).
- Zero ocorrências de `"Arcana"` nas 11 telas.
- Contraste planejado para WCAG 2.2 AA (`>= 4,5:1`) e boa base de atributos `aria-*` / `role`.
- Ícones vetoriais de Saturno já pensados em versão simplificada para `16 px`, `24 px` e `32 px` (bandeja do sistema e app icon).

### Inconsistências e decisões aplicadas para a PoC
1. **Pasta `components/` referenciada, mas ausente:** sem impacto — os componentes equivalentes estão presentes nas 11 telas HTML e são extraídos na implementação.
2. **Dimensões do menu radial (aprovado):** `380 × 380 px` (centro seguro `148 px`, slots `76 × 76 px`) para o overlay flutuante e variante compacta `360 × 360 px` para a futura prévia do editor.
3. **Dependência de CDNs no HTML exportado:** eliminado no app real — tipografia local (`Geist`, `Segoe UI`, `system-ui`), CSS compilado e ícones SVG embutidos 100% offline/local-first.
4. **Atalho padrão no Windows (aprovado):** substituído `Alt + Espaço` por `Ctrl + Alt + Espaço` para evitar conflito com o menu de janela nativo do Windows (personalizável + suporte futuro a botão auxiliar do mouse).
5. **Modelo de `Silent` (aprovado):** **Tema** (`Lunar` padrão ou `Alchemy` opcional) + toggle independente **Silent (Reduzir ornamentação)**, mantendo **8 posições** como padrão inicial.
6. **Artefatos menores de exportação:** comentários HTML vazados na Proposta A descartados e conjunto inicial das 8 ações organizado em sequência ergonômica horária a partir de 12h (`12h Copiar`, `1h30 Buscar`, `3h Capturar`, `4h30 Nova nota`, `6h Colar`, `7h30 Pasta`, `9h Desfazer`, `10h30 Abrir link`).
