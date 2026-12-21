# Backlog Estratégico — Orbit Actions

> **Nota de histórico (2026-12-20):** Este documento preserva o backlog da fase `v0.2.0-alpha.1` (`2026-12-08`). O estado atual oficial (**`v0.4.0`** publicada em release estável) está em [docs/STATUS.md](STATUS.md) e no [ROADMAP.md](../ROADMAP.md).

**Última atualização:** 2026-12-08 (registro histórico)
**Referência base:** `main` (`f519f3c`, `v0.2.0-alpha.1`)  
**Fontes de estado oficial:** [docs/STATUS.md](STATUS.md) · [docs/DECISIONS.md](DECISIONS.md) · [docs/HANDOFF.md](HANDOFF.md)

Este backlog consolida os 50 itens estratégicos (`ORBIT-001` a `ORBIT-050`) com base em **verificação real do código** (sem tratar itens como defeitos sem evidência e sem confundir implementação com validação).

**Legenda de status:** `Validada` · `Implementada` · `Em andamento` · `Pronta` · `Bloqueada` · `Delegada` · `Proposta`  
**Prioridades:** `P0` (Crítica) · `P1` (Alta) · `P2` (Média) · `P3` (Baixa)

---

## 1. Achados Prioritários Confirmados na Auditoria (2026-12-08)

| ID | Prioridade | Achado confirmado no código | Arquivo / Evidência | Ação recomendada |
| :--- | :---: | :--- | :--- | :--- |
| **ORBIT-025** | **P0/P1** | ~~`validate_and_split_custom_command` não bloqueava extensões de script nem caminhos UNC.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/src/actions.rs` | Bloqueio de `.bat/.cmd/.ps1/.vbs/.js/.hta/.scr/.pif`, `conhost/rundll32/regsvr32` e caminhos UNC (`\\`) em `custom-command` e `open-directory` + testes de regressão (`27/27 PASS`). |
| **ORBIT-026** | **P1** | ~~`sanitize_slot` no backend Rust aceitava qualquer `data:image/*` até 512 KB.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/src/config.rs` | Paridade com `customIcon.ts` (allowlist MIME, limite `96 KB`, decoder Base64 puro sem crates novas, bloqueio de SVG ativo) + teste de regressão (`PASS`). |
| **ORBIT-022** | **P1** | ~~`capabilities/default.json` expunha permissões amplas e `execute_action` legado.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/capabilities/default.json`, `lib.rs`, `platformAdapter.ts` | Reduzido a `core:default` + `core:event:default`; removido `execute_action` legado e fallbacks `plugin:*` ociosos (`50/50 PASS`). |
| **ORBIT-037** | **P1** | ~~`WM_MOUSEMOVE` emitia `orbit://cursor-move` sem throttling/coalescing.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/src/mouse_hold.rs` | Adicionado `MoveThrottle` (`16 ms` / ~60 Hz + deduplicação de coordenadas) na thread worker + teste unitário (`PASS`). |
| **ORBIT-020** | **P1** | ~~`EXECUTING_ACTION` podia ficar travado em `true` em caso de panic.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/src/lib.rs` | Adicionado `ExecutingActionGuard` (RAII `Drop`) em `execute_action` e `execute_ring_action` + teste `catch_unwind` (`PASS`). |
| **ORBIT-019** | **P1** | ~~Soltar fora do raio máximo do anel mantinha o menu aberto como no Safe Center.~~ **Corrigido e validado (2026-12-08).** | `src/core/radialGeometry.ts`, `src/components/RadialMenu.tsx` | Criado `classifyRadialPoint` (`safe-center` vs `outside-ring` vs `slot`), fechando ao soltar fora do anel + teste unitário (`23/23 PASS`). |
| **ORBIT-010** | **P1** | ~~Blocos `unsafe` Win32 sem `// SAFETY:` e hook `WH_MOUSE_LL` sem `WM_QUIT`.~~ **Corrigido e validado (2026-12-08).** | `src-tauri/src/mouse_hold.rs`, `autostart.rs`, `actions.rs`, `lib.rs` | Adicionados comentários `// SAFETY:` e `stop_right_hold_listener()` com `PostThreadMessageW(WM_QUIT)` no encerramento. |
| **ORBIT-033** | **P1** | ~~Sem medições reais consolidadas de RAM, WebView2, CPU e inicialização.~~ **Concluído e validado (2026-12-08).** | `docs/PERFORMANCE.md` | 3 execuções reais no Celeron J4125 (`d347dec` release): Rust `5.7 MB` priv + WebView2 `~123.9 MB` priv (`~129.6 MB` total), CPU repouso `0.62–0.70%`, warm boot `1.42–1.94s`, `0` órfãos. |

---

## 2. Mapa Completo das 50 Atividades (`ORBIT-001` a `ORBIT-050`)

### Fundação e Diagnóstico (`ORBIT-001` – `ORBIT-005`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-001 | P0 | Diagnóstico do ambiente (Node `26.13.1`, npm `11.20.0`, Rust `1.100.1`, Windows 11 26H2) | Antigravity / Codex | **Validada** | Verificado via CLI em 2026-12-08; hardware Celeron J4125 / 7,8 GB RAM. |
| ORBIT-002 | P0 | Inventário real de funcionalidades (`src/`, `src-tauri/src/`) | Antigravity / Codex | **Validada** | 16 componentes React, 7 módulos `src/core/`, 7 módulos Rust auditados. |
| ORBIT-003 | P0 | Auditoria do Git (`main` limpa em `f519f3c`, remote `toliveiralima/orbit-actions`) | Antigravity / Codex | **Validada** | `git status --short` vazio, `git remote -v` confirmado. |
| ORBIT-004 | P0 | Contexto persistente e handoff (`AGENTS.md`, `STATUS.md`, `DECISIONS.md`, `BACKLOG.md`, `HANDOFF.md`) | Antigravity | **Validada** | Reaproveitados `STATUS.md` e `DECISIONS.md`; criados `BACKLOG.md` e `HANDOFF.md`. |
| ORBIT-005 | P1 | Verificação de versões (`package.json`, `Cargo.toml`, `tauri.conf.json`, `README.md`) | Antigravity | **Validada** | Todos sincronizados em `0.2.0-alpha.1` (divergência antiga já resolvida). |

### Qualidade Técnica (`ORBIT-006` – `ORBIT-010`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-006 | P0 | Build de referência frontend (`tsc --noEmit && vite build`) | Antigravity / Codex | **Validada** | `PASS` em 2026-12-08 (`4.17s`, JS `341.70 kB`, CSS `31.41 kB`). |
| ORBIT-007 | P0 | Testes e lint Rust (`cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`) | Antigravity / Codex | **Validada** | `PASS` em 2026-12-08 (`fmt` ok, `clippy` 0 warnings, `23/23` testes em `0.09s`). |
| ORBIT-008 | P0 | Verificação TypeScript e testes unitários frontend (`npm.cmd run lint`, `npm.cmd test`) | Antigravity | **Validada** | `PASS` em 2026-12-08 (`22/22` testes em `922ms`). |
| ORBIT-009 | P1 | Auditoria de dependências (`package.json`, `Cargo.toml`, `npm audit`, licenças) | Codex / Antigravity | **Implementada** | `npm audit --omit=dev` (`0 vulnerabilities`, `PASS` em 2026-12-08); falta `cargo audit` (não instalado localmente). |
| ORBIT-010 | P1 | Revisão de código `unsafe` Win32 e invariantes `// SAFETY:` | Antigravity / Codex | **Validada** | Comentários `// SAFETY:` adicionados em `mouse_hold.rs`, `autostart.rs` e `actions.rs` + `clippy` 0 warnings. |

### Integração Nativa Windows (`ORBIT-011` – `ORBIT-016`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-011 | P0 | Auditoria dos hooks (`WH_MOUSE_LL`, `SendInput` replay, shutdown limpo `WM_QUIT`) | Antigravity / Codex | **Implementada** | `stop_right_hold_listener()` + `PostThreadMessageW(WM_QUIT)` adicionados; resta validação física com mouse real. |
| ORBIT-012 | P1 | Atalhos globais (`parse_global_shortcut`, conflitos, fallback) | Codex | **Implementada** | Testes unitários em `lib.rs`; falta validação física de conflitos no Windows. |
| ORBIT-013 | P0 | Gerenciamento de foco (`capture_foreground_target`, `restore_target_focus`, `BLUR_GRACE_MS`) | Codex | **Implementada** | Implementado com `AttachThreadInput`; requer teste físico em múltiplos apps e janelas maximizadas. |
| ORBIT-014 | P1 | Múltiplos monitores (coordenadas negativas, desconexão, monitor primário) | Codex | **Implementada** | Testes matemáticos em `positioning.rs` (`PASS`); teste físico multi-monitor `NOT RUN`. |
| ORBIT-015 | P1 | DPI e escala (`100%`, `125%`, `150%`, `200%`, `screen_to_overlay_logical`) | Codex | **Implementada** | Testes matemáticos em `positioning.rs` e `radialGeometry.ts`; teste físico em DPIs `NOT RUN`. |
| ORBIT-016 | P1 | Ciclo de vida das janelas (`radial` oculta, `settings` sob demanda, bandeja, encerramento) | Codex | **Implementada** | Validado no ciclo NSIS (`STATUS.md`); revisar desligamento do hook no `quit`. |

### Menu Radial (`ORBIT-017` – `ORBIT-021`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-017 | P1 | Geometria radial (`4/6/8` setores, ângulos, wrap `360°/0°`) | Antigravity / Codex | **Validada** | `radialGeometry.ts` + testes unitários `PASS`; ampliar testes de borda exata e coordenadas negativas. |
| ORBIT-018 | P1 | Seleção e limites (hover, clique, setas, teclas `1–8`, `Home/End`) | Antigravity | **Implementada** | Revisado em `RadialMenu.tsx`; falta teste de componente para fluxo teclado/hover. |
| ORBIT-019 | P1 | Safe Center (distinção `safe-center` vs `outside-ring` no `releaseEvent`) | Antigravity | **Validada** | `classifyRadialPoint` implementado em `radialGeometry.ts` + `RadialMenu.tsx` + teste unitário (`23/23 PASS`). |
| ORBIT-020 | P0 | Prevenção de ações duplicadas (`ExecutingActionGuard` RAII + `confirmedIndexRef`) | Antigravity / Codex | **Validada** | RAII guard (`Drop`) implementado em `lib.rs` com teste `catch_unwind` (`PASS` em 2026-12-08). |
| ORBIT-021 | P1 | Latência de abertura do menu radial | Codex | **Pronta** | Sem medição real ainda; vincular a `ORBIT-033` (`docs/PERFORMANCE.md`). |

### Segurança e Persistência (`ORBIT-022` – `ORBIT-027`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-022 | P0 | Capabilities do Tauri (`src-tauri/capabilities/default.json` menor privilégio) | Antigravity / Codex | **Validada** | Reduzido a `core:default` e `core:event:default` (sem permissões amplas de janela/atalho no WebView). |
| ORBIT-023 | P0 | Comandos IPC expostos (`invoke_handler` em `lib.rs`, remoção de `execute_action` legado) | Antigravity / Codex | **Validada** | `execute_action` legado e fallbacks `plugin:*` removidos; somente `execute_ring_action` e comandos validados expostos. |
| ORBIT-024 | P0 | Validação de ações no backend (`validate_ring_action`, URLs, diretórios, bloqueio UNC) | Antigravity / Codex | **Validada** | Bloqueio de caminhos UNC (`\\` / `//`) em `open-directory` e `custom-command` validado com testes Rust (`PASS`). |
| ORBIT-025 | P0 | Execução segura de `custom-command` (bloquear `.bat/.cmd/.ps1/.vbs/.js/.hta`, launchers indiretos e UNC) | Antigravity / Codex | **Validada** | Implementado em `actions.rs` com testes de regressão (`27/27 PASS` em 2026-12-08). |
| ORBIT-026 | P1 | Sanitização de configurações e ícones customizados no backend Rust (`config.rs`) | Antigravity / Codex | **Validada** | Paridade completa com `customIcon.ts` em Rust puro (sem novas crates) + teste de regressão (`PASS`). |
| ORBIT-027 | P1 | Persistência atômica e recuperação de JSON corrompido (`config.rs`) | Codex | **Validada** | Gravação `.tmp` + fallback seguro testados em `config.rs` (`save_and_load_round_trip_and_corrupt_fallback`). |

### Interface e Sistema Saturn (`ORBIT-028` – `ORBIT-032`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-028 | P1 | Auditoria do Sistema de Design Saturn (`DESIGN.md` vs `tokens.css` e `desktop.css`) | Antigravity | **Validada** | Auditado em 2026-12-08: `0` cores hex hardcoded em `desktop.css` (100% via tokens Saturn de `tokens.css`). |
| ORBIT-029 | P1 | Consistência visual entre overlay (`420×420`), editor (`360×360`) e Settings (`1120×760`) | Antigravity | **Pronta** | Revisar alinhamento visual dos temas Lunar, Alchemy e modo Silent. |
| ORBIT-030 | P1 | Experiência de configuração (`RingEditor`, `ActionInspector`, `ActivationPanel`, `PreferencesPanel`) | Antigravity | **Pronta** | Revisar clareza de fluxos, estados vazios, erros e feedback de salvamento. |
| ORBIT-031 | P1 | Acessibilidade (WCAG 2.2 AA: contraste, foco visível, ARIA, teclado, `reducedMotion`) | Antigravity | **Implementada** | `9` regras `:focus-visible` confirmadas em `desktop.css` + ARIA em `RadialMenu.tsx`; falta auditoria visual/leitor de tela ao vivo. |
| ORBIT-032 | P2 | Animações, micro-interações e feedback (`--motion-*`, `Silent`, `reducedMotion`) | Antigravity | **Pronta** | Verificar orçamentos de animação (`90–180 ms`) e zero animações sob `reducedMotion`. |

### Desempenho (`ORBIT-033` – `ORBIT-038`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-033 | P1 | Linha de base de desempenho documentada (`docs/PERFORMANCE.md`) | Antigravity | **Validada** | 3 execuções reais em `d347dec` release no Celeron J4125 registradas em `docs/PERFORMANCE.md`. |
| ORBIT-034 | P1 | Consumo de CPU (repouso e durante arraste/interação) | Antigravity | **Implementada** | Repouso medido: `0.624% – 0.704%` (quente) em 4 núcleos; uso ativo com mouse real permanece `NOT RUN`. |
| ORBIT-035 | P1 | Consumo de memória (processo Rust + processos WebView2 + encerramento limpo) | Antigravity | **Validada** | Rust `5.70 MB` priv + `6` WebView2 `~123.87 MB` priv = `~129.56 MB` priv total; `0` órfãos após exit (`3/3`). |
| ORBIT-036 | P1 | Tempo de inicialização fria e quente (`--autostart` até WebView2 pronto) | Antigravity | **Validada** | Fria: `4,901 ms`; quente: `1,422 – 1,936 ms` (`docs/PERFORMANCE.md`). |
| ORBIT-037 | P1 | Otimização de eventos e IPC (`MoveThrottle` `16 ms` + deduplicação em `orbit://cursor-move`) | Antigravity / Codex | **Validada** | Implementado em `mouse_hold.rs` com teste unitário (`PASS` em 2026-12-08). |
| ORBIT-038 | P2 | Tamanho dos artefatos (`orbit-actions.exe` `10.29 MB`, NSIS `2.27 MB`, JS `341.7 kB`) | Codex / Antigravity | **Implementada** | Linha de base de tamanho já conhecida; avaliar `lto`/`strip`/code-splitting só com medição. |

### Distribuição (`ORBIT-039` – `ORBIT-043`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-039 | P1 | Integração contínua (`.github/workflows/ci.yml`, `release-draft.yml`, Dependabot) | Codex | **Validada** | `Windows CI` em `PASS` com `permissions: contents: read`, cache npm/Cargo e build `--no-bundle`. |
| ORBIT-040 | P1 | Build de produção (`orbit-actions.exe` subsistema Windows GUI) | Codex | **Validada** | `PE Subsystem = 2`, `10,294,784` bytes (`STATUS.md`). |
| ORBIT-041 | P1 | Instalador Windows NSIS + `SHA256SUMS.txt` | Codex | **Validada** | `Orbit Actions_0.2.0-alpha.1_x64-setup.exe` (`2,265,789` bytes). |
| ORBIT-042 | P1 | Teste de instalação/desinstalação e uso físico ao vivo | Mantenedor | **Bloqueada** | Ciclo automatizado NSIS em `PASS`; validação física humana com mouse/teclado/multi-monitor `NOT RUN`. |
| ORBIT-043 | P1 | Preparação de release (próxima prerelease `v0.2.0-alpha.2` ou `beta.1` após correções P0/P1) | Codex | **Proposta** | `v0.2.0-alpha.1` já publicada como prerelease; preparar próxima somente após fechar P0/P1. |

### Portfólio Internacional (`ORBIT-044` – `ORBIT-050`)

| ID | Prioridade | Descrição | Responsável | Status | Evidência / Critério |
| :--- | :---: | :--- | :---: | :---: | :--- |
| ORBIT-044 | P1 | README internacional (`README.md` e `README.pt-BR.md`) | Antigravity | **Implementada** | Ambos existem e estão sincronizados com `v0.2.0-alpha.1`; incluir demonstração visual real quando pronta. |
| ORBIT-045 | P1 | Documentação de arquitetura (`docs/ARCHITECTURE.md`) | Codex / Antigravity | **Implementada** | Existe; sincronizar após correções P0/P1 de segurança/IPC. |
| ORBIT-046 | P1 | Demonstração visual real (screenshots limpos + GIF curto do menu radial e Settings) | Mantenedor / Antigravity | **Pronta** | Capturar em ambiente limpo sem dados pessoais. |
| ORBIT-047 | P1 | Estudo de caso técnico bilíngue (PT-BR e EN) com evidências e métricas reais | Antigravity | **Validada** | Criado `docs/CASE-STUDY.md` com arquitetura, segurança e métricas reais de `docs/PERFORMANCE.md`. |
| ORBIT-048 | P1 | Guia de contribuição e saúde open source (`CONTRIBUTING.md`, `SECURITY.md`, issues reais) | Antigravity | **Implementada** | Templates `.github/` e licença `Apache-2.0` prontos; revisar aderência após consolidar P0/P1. |
| ORBIT-049 | P1 | Guia de preparação para entrevistas técnicas (PT-BR + inglês simples baseado no código real) | Antigravity | **Validada** | Criado `docs/INTERVIEW-GUIDE.md` baseado nos arquivos reais do repositório. |
| ORBIT-050 | P1 | Revisão independente final pré-candidatura | Antigravity + Codex | **Proposta** | Executar após concluir Fases 2–6. |
