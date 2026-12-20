# Orbit Actions — Continuation Guide (`CONTINUATION.md`)

## 1. Como Retomar no Antigravity (Windows Local)
1. Leia `docs/ANTIGRAVITY_HANDOFF.md`, `docs/VALIDATION_REPORT.md` e `docs/PENDING_TASKS.md`.
2. Verifique o estado local com `git status` e execute a suíte web/Node para confirmar base verde:
   ```bash
   npm test
   npm run build
   npm run check:budget
   ```
3. Valide a camada Rust nativa no diretório `src-tauri/`:
   ```bash
   cargo fmt --check
   cargo check
   cargo test
   cargo clippy -- -D warnings
   ```
4. Execute `npm run tauri dev` para validação ao vivo no Windows 10/11 (mouse hold, atalho global, overlay `?view=radial`, `Orbit Quick`, `Orbit Private` e `BrandExplorationLab`).

## 2. Regras Invioláveis para Continuidade
- **Privacidade e neutralidade:** nunca inserir dados pessoais do desenvolvedor/operador ou caminhos particulares em defaults, templates, receitas, prompts, ambientes ou testes (`tests/privacyAudit.test.ts` protege automaticamente).
- **Custo zero e local-first:** não introduzir APIs pagas, telemetria, keylogging ou dependências desnecessárias.
- **Hardware modesto (Celeron J4125 / 7,8 GB RAM):** preservar `npm run check:budget` (`entryCSS <= 25 KB`, `chunks >= 8`) e superfícies sólidas sem `backdrop-filter`.
- **Assets oficiais intactos:** não substituir ícones oficiais da marca sem aprovação prévia a partir do `BrandExplorationLab`.
