# Contributing to Saturnus Actio

Thank you for your interest in **Saturnus Actio** *(formerly Orbit Actions)*!

## Core Principles

1. **User needs first:** reduce clicks, movement, and cognitive load.
2. **Simplicity & performance:** keep idle CPU near zero and avoid heavy dependencies, `backdrop-blur`, or unnecessary background work.
3. **Local-first & privacy:** never add telemetry, keyloggers, hidden network calls, or unapproved external services.
4. **Preserve Saturn Design System:** follow the tokens and rules in [DESIGN.md](DESIGN.md) (never use "Arcana" as a product name or subtitle).

## Branching Workflow

- `main`: reviewed, verified state.
- `feature/*`: new features or UI screens.
- `fix/*`: bug fixes with regression checks.
- `experiment/*`: isolated prototypes or UI lab work.

## Local Setup & Verification

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for prerequisites. Before opening a Pull Request, run:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
cd src-tauri
cargo fmt --check
cargo clippy --offline --all-targets -- -D warnings
cargo test --offline
```

When reporting checks in a PR, always use explicit states: `PASS`, `FAIL`, `NOT RUN`, or `BLOCKED` (never claim untested native Windows interactions passed).

## Translations (i18n)

Core navigation, page headers, and shared actions live in external JSON catalogs (`src/locales/pt-BR.json` and `src/locales/en-US.json`). To contribute a new language, copy `src/locales/en-US.json` to `src/locales/<code>.json`, translate every leaf string, register it in `src/locales/i18n.ts` (`SUPPORTED_LANGUAGES` and `TRANSLATION_CATALOGS`), and run `npm.cmd test` — `tests/i18nAndTabs.test.ts` verifies full recursive key parity and non-empty strings.

## Pull Request Guidelines

- Keep changes focused and modular.
- Update relevant documentation (`DESIGN.md`, `CHANGELOG.md`, `docs/STATUS.md`) when behavior changes.
- Confirm that no secrets, credentials, personal paths, or unlicensed third-party assets are included.
