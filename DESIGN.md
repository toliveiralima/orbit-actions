# DESIGN — Orbit Actions (Saturn Design System)

> [!IMPORTANT]
> **ESTADO: RECEBIDO E ANALISADO (Google Stitch) — aguardando aprovação final dos ajustes e escolha da arquitetura para iniciar implementação.**
> Os dados abaixo foram extraídos diretamente da entrega oficial do Google Stitch preservada em [stitch_orbit_actions_interface_design.zip](docs/design/references/stitch_orbit_actions_interface_design.zip). Itens marcados como **Ajuste pendente** aguardam aprovação antes da codificação.

## 1. Fonte Preservada e Escopo do Pacote

- **Entrega oficial preservada (intacta):** `docs/design/references/stitch_orbit_actions_interface_design.zip` (`79.259` bytes, 25 entradas):
  - `orbit_actions_saturn_design_system.md` (especificação principal do Saturn Design System).
  - `pasted_text_2_8c539d.txt` (prompt mestre de design).
  - **11 telas HTML/CSS de referência:** `proposta_a_lunar_menu_radial`, `proposta_b_alchemy_menu_radial`, `proposta_c_silent_modo_essencial`, `painel_comparativo_e_recomenda_o`, `configura_es_meu_anel`, `configura_es_ativa_o`, `configura_es_prefer_ncias`, `posicionamento_adaptativo_e_contexto`, `matriz_de_estados_e_varia_es_4_6_e_8_posi_es`, `identidade_visual_saturno_e_orbit_sigil`, `primeira_experi_ncia_onboarding`.
- **Referências conceituais anteriores:** `docs/design/references/Orbit_Actions_Referencias_Stitch.zip` (mantido intacto apenas como histórico conceitual).

## 2. Direção Visual e Identidade

- **Proporção estética orientadora:** 55% minimalismo funcional · 25% tecnologia contemporânea · 15% astronomia e geometria orbital · 5% simbolismo hermético discreto.
- **Direções e modos recebidos:**
  - **Lunar (identidade principal recomendada):** grafite profundo, superfícies foscas, Saturno prateado e geometria orbital de precisão.
  - **Alchemy (alternativa opcional):** obsidiana profunda, superfícies quentes, destaque em dourado envelhecido e octógono geométrico sutil.
  - **Silent (modo essencial / redução de ornamentação):** mesma arquitetura funcional com remoção de marcações angulares e Saturno vetorial simplificado.
- **Assinatura visual:** planeta **Saturno** (`Saturn Core` no centro do menu radial e `Orbit Sigil` para marca, bandeja do sistema e ícone do aplicativo em `16 px`, `24 px`, `32 px` e variantes monocromática/positiva).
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
  background: "#101216"
  on-background: "#E7ECF2"
  surface: "#20252C"
  on-surface: "#E7ECF2"
  surface-elevated: "#2A3039"
  on-surface-elevated: "#E7ECF2"
  surface-variant: "#181C22"
  on-surface-variant: "#9EA9B7"
  primary: "#AEBBC9"
  on-primary: "#101216"
  secondary: "#9EA9B7"
  on-secondary: "#101216"
  border: "#39424E"
  ornament: "#4B5665"
  focus: "#D7E4F3"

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

- **Famílias:** `Inter` (interface funcional) e `JetBrains Mono` (atalhos de teclado e números tabulares `tabular-nums`). Tipografia ornamental nunca é usada em botões, configurações, atalhos ou nomes de ações.
- **Requisito desktop:** as telas exportadas carregam fontes e ícones via CDN; no aplicativo real, `Inter`, `JetBrains Mono` e os ícones SVG devem ser **empacotados localmente** (100% offline).

```yaml
typography:
  display-lg:         { fontFamily: "Inter", fontSize: "36px", fontWeight: 600, lineHeight: "44px", letterSpacing: "-0.5px" }
  display-lg-mobile:  { fontFamily: "Inter", fontSize: "28px", fontWeight: 600, lineHeight: "36px", letterSpacing: "-0.25px" }
  headline-lg:        { fontFamily: "Inter", fontSize: "24px", fontWeight: 600, lineHeight: "32px", letterSpacing: "-0.25px" }
  headline-md:        { fontFamily: "Inter", fontSize: "18px", fontWeight: 600, lineHeight: "26px", letterSpacing: "-0.15px" }
  title-sm:           { fontFamily: "Inter", fontSize: "15px", fontWeight: 600, lineHeight: "22px", letterSpacing: "0px" }
  body-md:            { fontFamily: "Inter", fontSize: "14px", fontWeight: 400, lineHeight: "22px", letterSpacing: "0px" }
  body-sm:            { fontFamily: "Inter", fontSize: "12px", fontWeight: 400, lineHeight: "18px", letterSpacing: "0.1px" }
  label-lg:           { fontFamily: "Inter", fontSize: "13px", fontWeight: 600, lineHeight: "18px", letterSpacing: "0.15px" }
  label-sm:           { fontFamily: "Inter", fontSize: "11px", fontWeight: 500, lineHeight: "16px", letterSpacing: "0.25px" }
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
  sm: 4px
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
| **Menu Radial & Identidade** | `proposta_a_lunar_menu_radial`, `proposta_b_alchemy_menu_radial`, `proposta_c_silent_modo_essencial`, `painel_comparativo_e_recomenda_o`, `identidade_visual_saturno_e_orbit_sigil` | `RadialMenu` (8 posições padrão), `SaturnCore / SafeCenter` (cancela ao clicar/retornar), `OrbitArcFeedback` (arco direcional), `ActionSlot`, `OrbitSigil` (detalhado e simplificado 16/24/32 px). |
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

### Inconsistências e ajustes necessários antes da implementação
1. **Pasta `components/` referenciada, mas ausente:** `orbit_actions_saturn_design_system.md` cita `@components/badge.html`, `button.html`, `card.html`, `input-field.html` e `toggle.html`, porém a pasta não veio no ZIP. *(Sem impacto: os padrões equivalentes estão presentes nas 11 telas HTML e serão extraídos na implementação.)*
2. **Divergência dimensional do menu radial:** `design_system.md` cita `280–360 px`; Propostas A/B/C e Onboarding usam `380 × 380 px` (centro `152 px` no HTML, embora a legenda da Proposta A diga `144 px`; slots `76 × 76 px`); `Configurações — Meu Anel` usa `360 × 360 px` (centro `144 px`, slots `72 × 72 px`). **Ação:** padronizar token único para o overlay (ex.: `380 px` / centro `144–152 px` / slot `76 px`) e variante compacta (`360 px`) para o editor em Configurações.
3. **Dependência de CDNs no HTML exportado:** as 11 telas carregam `cdn.tailwindcss.com`, Google Fonts e `Material Symbols Outlined` via rede. **Ação:** na arquitetura real, empacotar `Inter`, `JetBrains Mono`, CSS compilado e ícones SVG localmente (100% offline/local-first).
4. **Conflito do atalho padrão `Alt + Espaço` no Windows:** `Alt + Space` abre o menu de sistema das janelas nativas do Windows e conflita com launchers comuns. **Ação (ajuste pendente de aprovação):** adotar outro atalho padrão livre de conflito no Windows (ex.: `Ctrl + Alt + Espaço`) mantendo personalização completa.
5. **Dualidade de `Silent` (Tema vs Acessibilidade):** `Silent` aparece como card em *Aparência* (`Lunar | Alchemy | Silent`) e também como toggle *Reduzir ornamentação (modo Silent)* em *Acessibilidade*. **Ação (ajuste pendente de aprovação):** definir modelo único sem ambiguidade (ex.: `Tema` = `Lunar` ou `Alchemy`, com toggle independente `Reduzir ornamentação — modo Silent`, ou sincronização explícita entre ambos).
6. **Artefatos menores de exportação:**
   - `proposta_a_lunar_menu_radial/code.html` possui comentários HTML mal fechados (`x=190, y=54 -->` etc.) vazando no texto visível — descartar na implementação.
   - As 8 ações de demonstração do Onboarding diferem parcialmente das 8 ações das Propostas (`Copiar, Abrir link, Capturar, Nova nota, Pasta, Colar, Buscar, Desfazer`) — padronizar conjunto inicial único.
