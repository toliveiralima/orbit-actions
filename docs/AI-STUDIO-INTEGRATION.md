# Google AI Studio Integration Strategy

This document defines how **Google AI Studio** may be used in future milestones to evolve the **Saturnus Actio** *(formerly Orbit Actions)* **Settings UI** without compromising the native Tauri v2 desktop layer or `main` branch stability.

## Scope Reserved for AI Studio UI Evolution

- **Meu anel (My Ring):** interactive visual editor for radial slots.
- **Ativação (Activation):** shortcut recorder, auxiliary mouse button options, and hold threshold controls.
- **Preferências (Preferences):** live theme/Silent/label/reduced-motion controls.
- **Persistent Settings UI:** binding frontend forms to future local Tauri persistence commands.
- **Layout Variations:** `4`, `6`, and `8` orbital positions.
- **Accessibility & Internationalization:** keyboard navigation, contrast, `en-US` and `pt-BR` strings.

## Strict Guardrails

1. **Never push directly to `main`:** all AI Studio-assisted UI iterations must land on an isolated branch or separate lab repository and undergo human + `orbit-quality` review before merging.
2. **Preserve native Tauri architecture:** never replace Rust Win32 features (`mouse_hold.rs`, `actions.rs`, `positioning.rs`, `autostart.rs`) with browser simulations.
3. **Preserve Saturn Design System:** enforce `DESIGN.md` tokens, zero `backdrop-blur`, 100% offline assets, and never use "Arcana".
4. **Zero secrets & zero code sent now:** no code has been sent to Google AI Studio in this publication stage.

## Recommended Isolation Approach

- **Primary Option (when branch selection is supported):** create an isolated branch **`ai-studio/settings`** from `main` inside `toliveiralima/orbit-actions` strictly for Settings UI prototyping and token alignment, then cherry-pick or PR reviewed React components into `feature/settings-ui`.
- **Fallback Option (if direct repo/branch isolation is not supported cleanly):** use a separate private lab repository **`orbit-actions-ui-lab`** containing only React + CSS tokens from `DESIGN.md` and typed mock IPC interfaces, then port verified components back into `orbit-actions` via PR.
