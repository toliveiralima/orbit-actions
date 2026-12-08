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

## 4. Otimizações Já Aplicadas e Próximas Oportunidades

- **Já aplicada (`ORBIT-037`, commit `5481e3a`):** `MoveThrottle` (`16 ms` / ~60 Hz + deduplicação de coordenadas) em `src-tauri/src/mouse_hold.rs`, evitando rajadas de 500–1000 Hz de `orbit://cursor-move` durante arraste com o botão direito.
- **Oportunidades futuras (somente com medição antes/depois):**
  - Avaliar `lto = "thin"` e `strip = true` em `[profile.release]` no `Cargo.toml` para reduzir o tamanho do executável `orbit-actions.exe` (`9.71 MB`) sem prejudicar estabilidade.
  - Medir o impacto de `MoveThrottle` e latência de abertura (`ORBIT-021`) em sessão interativa real do Windows.
  - Avaliar code-splitting da tela `Settings` no Vite para reduzir o JS carregado exclusivamente pela janela `radial` (`338.72 kB` hoje carrega ambos os modos).
