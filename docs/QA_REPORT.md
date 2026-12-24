# Relatório de QA — Saturnus Actio (Rebranding & Evolução)

**Data:** 2026-12-23
**Escopo:** Evolução de marca Orbit Actions → **Saturnus Actio**, sistema vetorial de 15 SVGs, paleta oficial `--saturnus-*`, padronização de nomenclatura (`pt-BR`/`en-US`), migração legada não destrutiva, correção de porcentagem pós-fixa no `safeCalc` e validação visual em navegador real.

## 1. Comparativo Antes vs Depois

| Métrica | Linha de base (Orbit Actions) | Pós-rebranding (Saturnus Actio) | Status |
| :--- | :---: | :---: | :---: |
| Testes unitários (`npm run test`) | `85/85 PASS` | **`93/93 PASS`** | `PASS` |
| TypeScript (`tsc --noEmit`) | `PASS` | **`PASS`** | `PASS` |
| Build Vite (`npm run build`) | `PASS` (`417 ms`) | **`PASS`** (`384 ms`) | `PASS` |
| `entryJS` (limite `500 KB`) | `489.5 KB` (`148.1 KB` gzip) | **`494.8 KB`** (`149.3 KB` gzip) | `PASS` |
| `entryCSS` (limite `25 KB`) | `23.4 KB` | **`23.6 KB`** (`4.6 KB` gzip) | `PASS` |
| `totalCSS` (limite `100 KB`) | `94.6 KB` | **`94.8 KB`** | `PASS` |
| Chunks (mínimo `8`) | `42` | **`42`** | `PASS` |
| Ocorrências de `Orbit Actions` na UI renderizada | Presente | **`0`** (`Home`, `Radial`, `Library`, `Brand Lab`, `About`, `Developer`) | `PASS` |
| Erros / warnings no console Chromium | `0` / `0` | **`0` / `0`** | `PASS` |
| Overflow horizontal (`1440×900`) | `false` | **`false`** | `PASS` |

## 2. Defeitos Encontrados e Corrigidos na Auditoria

1. **`safeCalc.ts` (`240*15%` retornava erro/vazio):** o placeholder do **Saturnus Quick** anunciava `240*15%`, mas o parser tratava `%` apenas como módulo binário ou `"X% de Y"`. Corrigido para suportar porcentagem pós-fixa (`240*15% = 36`, `50% = 0.5`) preservando módulo binário (`10%3 = 1`), com teste unitário e verificação ao vivo via Playwright (`= 36`).
2. **`LibraryPanel.tsx` (categoria `"Orbit"`):** o filtro de categoria exibia `"Orbit"` em vez de `"Saturnus"`. Atualizada a exibição em `pt-BR` e `en-US` preservando a chave interna `"Orbit"`.
3. **`actionLibrary.ts` (`"Orbit Search"`):** renomeado para `"Saturnus Quick"` mantendo palavras-chave de busca legadas.
4. **`BrandExplorationLab.tsx` / `saturnus-actio-favicon.svg` / `errorBoundary.test.ts`:** removida prop `showSlogan` inexistente, sincronizado `aria-label` do favicon vetorial e atualizado o teste do `OrbitErrorBoundary` para `"Saturnus Actio pausado"`.

## 3. Verificação Visual em Chromium Headless (`playwright-cli`)

Capturas salvas em `.playwright-cli/` (encerramento limpo do browser ao final):
- `saturnus_home_lunar.png` (`1440×900`): marca SVG, sidebar, Safe Center e guia orbital concêntrica **PASS**.
- `saturnus_radial_overlay.png` (`480×480`): disco radial `380×380`, lacunas orbitais limpas e `aria-label="Menu radial Saturnus Actio"` **PASS**.
- `saturnus_appearance_alchemy.png` (`1440×900`): adaptação dourada `#D9A441` **PASS**.
- `saturnus_appearance_light.png` (`1440×900`): adaptação clara `#111827` / `#F8FAFC` / `#7B50F7` **PASS**.
- `saturnus_library_fixed.png` (`1440×900`): categoria `"Saturnus"` e `"Packages · Saturnus Recipes (11)"` **PASS**.
- `saturnus_brand_lab.png` (`1440×900`): vitrine oficial com 6 cards (`violet`, `alchemy`, `light`, `mono-white`/`tray`, `mono-black`, escala `16–48 px`) **PASS**.
- `saturnus_about.png` & `saturnus_developer.png` (`1440×900`): lockup horizontal vetorial, créditos `toliveiralima.dev` e versão `v0.4.0` **PASS**.
- `saturnus_quick_calc_verified.png` (`1440×900`): `240*15%` exibindo `= 36` **PASS**.

*Observação menor de polimento:* nos cards `Mono white` e `Mono black` do Brand Lab, o rótulo `32 / 24 / 16px` quebra em duas linhas (`16px` isolado), sem corte nem impacto funcional.

## 4. Limitações do Ambiente e Itens Pendentes (`BLOCKED` / `NOT RUN`)

- **Rust / Tauri / NSIS / WiX:** `cargo` e `rustc` não estão instalados neste container Linux (`BLOCKED`). Executar `cargo fmt --check`, `cargo check --locked`, `cargo test --locked` e `cargo clippy --locked --all-targets -- -D warnings` no Windows ou GitHub Actions.
- **Rasterização nativa PNG/ICO/ICNS:** `rsvg-convert` e Pillow não estão disponíveis neste ambiente (`BLOCKED`). Regenerar `src-tauri/icons/*` e `public/favicon.ico` via `tauri icon` no Windows / CI após aprovação do ícone final (ver `docs/BRANDING.md`).
- **Teste físico Windows 10/11:** bandeja do sistema, tooltip `"Saturnus Actio — ..."`, título da janela de configurações, atalhos globais e **Saturnus Ring** (`WM_MOUSEWHEEL`) permanecem `NOT RUN`.
- **Verificação jurídica de marca e assinatura de código:** não verificados / não aplicáveis neste ambiente (`Pendente`).
- **Renomeio remoto do repositório / `identifier` Tauri / executável:** mantidos preservados intencionalmente até aprovação explícita (`Pendente`).
