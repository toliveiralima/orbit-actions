# Linha de Base de Desempenho — Orbit Actions

**Data da medição:** 2026-12-08  
**Commit / Build:** `d347dec` (`v0.2.0-alpha.1` + hardening Fase 2, perfil `release` otimizado)  
**Hardware de referência:** Intel Celeron J4125 (4 núcleos lógicos) · 7,8 GB RAM  
**Sistema operacional:** Windows 11 Home 26H2 (x64) · Microsoft Edge WebView2 nativo

> Todos os números abaixo foram coletados em execuções reais no hardware acima. Nenhum valor foi estimado ou interpolado.

---

## 1. Metodologia de Medição

- **Modo avaliado:** `orbit-actions.exe --autostart` (inicia silenciosamente na bandeja com a janela `radial` pré-aquecida oculta e a janela `settings` não criada).
- **Repetições:** 3 execuções consecutivas (`Run 1` = inicialização fria; `Run 2` e `Run 3` = inicializações quentes).
- **Árvore de processos:** contabilizado o processo nativo `orbit-actions.exe` **mais** todos os subprocessos descendentes (`msedgewebview2.exe`) resolvidos recursivamente via `Win32_Process.ParentProcessId`.
- **Memória:** registrados separadamente **Private Memory** (`PrivateMemorySize64`, memória exclusiva comprometida) e **Working Set** (`WorkingSet64`, inclui páginas/DLLs compartilhadas entre subprocessos WebView2 e o sistema operacional — somar `WorkingSet64` de múltiplos processos superestima a RAM física exclusiva, por isso ambos os valores são reportados).
- **CPU em repouso:** delta de `TotalProcessorTime` da árvore inteira ao longo de 5 segundos (entre `t + 4s` e `t + 9s` após inicialização), normalizado por `5000 ms × 4 núcleos lógicos`.
- **Limitações conhecidas:** latência física ponta-a-ponta entre pressionar o botão direito real e o primeiro frame pintado na tela (`ORBIT-021`) e uso prolongado com abertura/fechamento repetido de `settings` permanecem `NOT RUN` (requerem medição interativa na sessão desktop).

---

## 2. Tamanho dos Artefatos (`ORBIT-038`)

| Artefato | Versão `v0.2.0-alpha.1` (`f519f3c`) | Pós-Fase 2 (`d347dec`) | Diferença |
| :--- | :---: | :---: | :---: |
| Executável GUI (`orbit-actions.exe`) | `10,294,784` bytes (`9.82 MB`) | `10,178,560` bytes (`9.71 MB`) | `-116 KB` |
| Instalador NSIS (`x64-setup.exe`) | `2,265,789` bytes (`2.16 MB`) | *Não reempacotado ainda* | — |
| Bundle JS (`dist/assets/index-*.js`) | `341.70 kB` (`103.02 kB` gzip) | `338.72 kB` (`102.02 kB` gzip) | `-2.98 kB` |
| Bundle CSS (`dist/assets/index-*.css`) | `31.41 kB` (`5.60 kB` gzip) | `31.41 kB` (`5.60 kB` gzip) | `0 kB` |

---

## 3. Resultados Reais (`ORBIT-033` – `ORBIT-036`)

| Execução | Tipo | WebView2 Pronto (ms) | Processos WebView2 | Rust Private (MB) | Rust WS (MB) | WebView2 Private (MB) | WebView2 WS (MB) | **Total Private (MB)** | Total WS (MB) | **CPU Repouso (%)** | Órfãos após 2s |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Run 1 | Fria | `4,901` | `6` | `5.70` | `26.59` | `124.68` | `341.61` | **`130.38`** | `368.20` | `1.792%` | `0` |
| Run 2 | Quente | `1,936` | `6` | `5.70` | `26.59` | `123.87` | `330.89` | **`129.56`** | `357.49` | `0.704%` | `0` |
| Run 3 | Quente | `1,422` | `6` | `5.74` | `26.73` | `122.17` | `332.88` | **`127.91`** | `359.61` | `0.624%` | `0` |

### Análise Técnica da Linha de Base
1. **Backend Rust ultraleve:** o processo nativo `orbit-actions.exe` (hook `WH_MOUSE_LL`, bandeja, atalho global, estado e configuração) consome apenas **`5.7 MB`** de memória privada.
2. **Custo real do WebView2:** **`~95,6%`** da memória privada total (`~123 MB` de `~129 MB`) corresponde aos 6 processos `msedgewebview2.exe` da janela `radial` mantida pronta em segundo plano.
3. **Decisão arquitetural confirmada:** manter a janela `settings` (`1120 × 760 px`) criada apenas sob demanda evita duplicar o custo de renderização WebView2 durante o uso cotidiano em segundo plano.
4. **CPU em repouso:** estabiliza em **`~0.62% – 0.70%`** em um Intel Celeron J4125 (CPU de entrada de 4 núcleos) nos segundos imediatamente após o boot quente.
5. **Encerramento limpo:** **`0` processos órfãos** em todas as execuções (`3/3`).

---

## 4. Evolução `v0.2.0` → `v0.2.1` (`2026-12-20`)

| Artefato | Linha de Base (`v0.2.0-alpha.1`) | **`v0.2.0` Publicada (`f0f9b8f`)** | **`v0.2.1` Otimizado (`PR #29`, `50652494947`)** | Orçamento / Meta |
| :--- | :---: | :---: | :---: | :---: |
| Executável GUI (`orbit-actions.exe`) | `10,294,784` bytes (`9.82 MB`) | `10,178,560` bytes (`9.71 MB` em `d347dec`) | **`9,936,384` bytes (`9.48 MB`, `−242 KB`)** | — |
| Instalador NSIS (`x64-setup.exe`) | `2,265,789` bytes (`2.16 MB`) | `2,646,763` bytes (`2.52 MB`) | **`2,642,069` bytes (`2.52 MB`, `v0.3.0`, `−4.7 KB`)** | — |
| Instalador MSI (`x64_en-US.msi`) | *Bloqueado (`alpha.1`)* | `3,702,784` bytes (`3.53 MB`) | **`3,682,304` bytes (`3.51 MB`, `v0.3.0`, `−20.5 KB`)** | — |
| Entry JS (`dist/assets/index-*.js`) | `341.70 kB` (`103.02 kB` gzip) | **`278.7 KB` (`88.7 KB` gzip)** | `278.7 KB` (`88.7 KB` gzip) | `<= 500 KB` / `<= 160 KB` gzip |
| Entry CSS (`dist/assets/index-*.css`) | `31.41 kB` (`5.60 kB` gzip) | **`24.1 KB` (`4.7 KB` gzip)** | `24.1 KB` (`4.7 KB` gzip) | `<= 25 KB` |
| Total JS (43 chunks `React.lazy`) | `341.70 kB` (sem split) | `751.5 KB` (carregado sob demanda) | `751.5 KB` | `>= 8` chunks |
| Total CSS | `31.41 kB` | `98.1 KB` | `98.1 KB` | `<= 100 KB` |

*(Medição frontend via `npm run check:budget` no Vite 6.4.6; `v0.2.0` via run `50647088598`; `v0.2.1` via run `50652494947` com `lto = "thin"`, `strip = "symbols"`, `codegen-units = 1`.)*

### Otimizações Aplicadas e Próximas Oportunidades

- **Já aplicada (`ORBIT-037`, commit `5481e3a`):** `MoveThrottle` (`16 ms` / ~60 Hz + deduplicação de coordenadas) em `src-tauri/src/mouse_hold.rs`.
- **Já aplicada (`v0.2.0`):** isolamento total do overlay radial (`?view=radial`) via `React.lazy` para `SettingsWorkspaceApp.tsx` + realocação de seletores exclusivos do workspace de `tokens.css` para `desktop.css` (`entryCSS`: `31.41 kB` → **`24.1 KB`**, `entryJS`: `341.70 kB` → **`278.7 KB`**).
- **Aplicada em `v0.2.1` (em medição no CI):** `[profile.release]` em `src-tauri/Cargo.toml` com `lto = "thin"`, `strip = "symbols"` e `codegen-units = 1`, mais log automático de tamanho de `orbit-actions.exe` e `-setup.exe` no `verify-windows`.
- **Oportunidades futuras:**
  - Medir latência física ponta-a-ponta (`ORBIT-021`) e uso prolongado em sessão desktop real.
