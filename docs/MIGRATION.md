# Guia de Migração e Rollback — Orbit Actions → Saturnus Actio

A migração foi projetada para ser **não destrutiva, idempotente e reversível**. Nenhum dado legado é apagado automaticamente.

## 1. Chaves de Armazenamento (Web Preview / Frontend)

| Dado | Chave legada (Orbit Actions) | Chave nova (Saturnus Actio) | Backup automático | Recuperação de corrompido |
| :--- | :--- | :--- | :--- | :--- |
| Configuração web | `orbit_actions_web_demo_config_v1` | `saturnus_actio_web_demo_config_v1` | — | `saturnus_actio_web_demo_config_v1_recovery` |
| Workspace | `orbit_actions_workspace_state_v2` | `saturnus_actio_workspace_state_v2` | `saturnus_actio_workspace_backup_v2` | `saturnus_actio_workspace_state_v2_recovery` |
| Marcador de migração/reset | — | `saturnus_actio_migration_state_v1` | — | — |

### Comportamento (`src/core/legacyMigration.ts`)
1. Se a chave nova existir e passar na validação estrutural (`isValidOrbitConfigCandidate` / `isValidWorkspaceCandidate`), usa-a diretamente (`source: "current"`).
2. Se a chave nova existir, porém estiver **corrompida ou inválida**, **preserva-a intacta**, copia para `*_recovery` (se ainda vazio) e retorna `source: "invalid-current"` — nunca sobrescreve com a chave legada (`loadWorkspaceState()` tenta recuperação segura a partir de `saturnus_actio_workspace_backup_v2`).
3. Se houver marcador de restauração autorizada (`status: "reset"` em `saturnus_actio_migration_state_v1`), **não reimporta automaticamente** os dados legados (`source: "reset"`), mantendo-os intactos para rollback manual (`clearLegacyMigrationSuppression`).
4. Caso contrário, verifica se a chave legada existe e é estruturalmente válida; se sim, grava cópia de segurança na chave de backup (se vazia), copia para a chave nova e registra `status: "migrated"` (`migrated: true`, `source: "legacy"`).
5. **A chave legada permanece intacta** — permitindo rollback seguro sem perda de dados.
6. Se o JSON legado estiver corrompido/inválido, ignora-o sem modificar nada (`source: "invalid-legacy"`); se o storage lançar erro, retorna `source: "storage-unavailable"`.

## 2. Compatibilidade de Backup JSON

- Novos arquivos exportados usam o nome padrão **`saturnus-actio-backup.json`**.
- O payload exportado inclui tanto `saturnusBackupVersion: 2` quanto `orbitBackupVersion: 2` para manter compatibilidade com importadores antigos e novos.
- A importação aceita tanto `saturnus-actio-backup.json` quanto arquivos legados `orbit-actions-backup.json`.

## 3. Dados Nativos no Windows (`src-tauri/`)

Nesta etapa, `%APPDATA%\OrbitActions\config.json` e `%APPDATA%\OrbitActions\workspace.json`, o registro `HKCU\...\Run\OrbitActions`, o mutex `Local\OrbitActions_SingleInstance` e o `identifier` `io.github.toliveiralima.orbit-actions` permanecem preservados.

Isso garante que usuários atualizando a partir da `v0.4.0` mantenham:
- Todas as posições e perfis do anel;
- Todas as automações, receitas e modelos;
- A entrada de inicialização automática sem duplicidade;
- Atualização segura pelo instalador existente.

## 4. Checklist de Validação no Windows / GitHub Actions

Execute após sincronizar esta branch em um ambiente Windows com Rust/MSVC:

```powershell
# Frontend
npm ci
npm run lint
npm test
npm run build
npm run check:budget

# Rust / Tauri (não disponível no container Linux)
cd src-tauri
cargo fmt --check
cargo check --locked
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
```

## 5. Procedimento de Rollback

1. Reverter para a tag estável anterior (`v0.4.0`) via Git (`git checkout v0.4.0` ou revert do commit de rebranding em nova branch — nunca `push --force` em `main`).
2. Como as chaves legadas (`orbit_actions_*`) e `%APPDATA%\OrbitActions\` não foram removidas nem alteradas em formato incompatível, a versão `v0.4.0` lê automaticamente os dados intactos do usuário.
