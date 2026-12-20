import { useState } from "react";
import { clampRadialOpacity } from "../core/configStore";
import { clampOverlayPosition } from "../core/radialGeometry";
import type { OrbitConfigV1 } from "../core/types";
import type {
  ExtendedTheme,
  OrbitWorkspaceState,
  RingDiameterPx,
} from "../core/workspaceStore";
import { useLanguage } from "../locales/LanguageContext";
import { RadialMenu } from "./RadialMenu";

interface AppearancePanelProps {
  config: OrbitConfigV1;
  workspace: OrbitWorkspaceState;
  onUpdateConfig: (next: OrbitConfigV1, notice?: string) => void;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

const THEME_OPTIONS: readonly {
  id: ExtendedTheme;
  labelPt: string;
  labelEn: string;
  descPt: string;
  descEn: string;
  swatches: [string, string, string];
}[] = [
  {
    id: "lunar",
    labelPt: "Lunar",
    labelEn: "Lunar",
    descPt: "Grafite profundo e violeta",
    descEn: "Deep graphite & violet",
    swatches: ["#09090B", "#151518", "#8B5CF6"],
  },
  {
    id: "alchemy",
    labelPt: "Alchemy",
    labelEn: "Alchemy",
    descPt: "Obsidiana e ouro fosco",
    descEn: "Obsidian & matte gold",
    swatches: ["#0D0E11", "#1B1C21", "#C5AA75"],
  },
  {
    id: "light",
    labelPt: "Claro",
    labelEn: "Light",
    descPt: "Superfícies claras e nítidas",
    descEn: "Crisp light surfaces",
    swatches: ["#F6F7F9", "#FFFFFF", "#6D28D9"],
  },
  {
    id: "system",
    labelPt: "Sistema",
    labelEn: "System",
    descPt: "Acompanha o tema do SO",
    descEn: "Matches OS preference",
    swatches: ["#151518", "#F6F7F9", "#8B5CF6"],
  },
  {
    id: "high-contrast",
    labelPt: "Alto contraste",
    labelEn: "High contrast",
    descPt: "Máxima legibilidade WCAG AAA",
    descEn: "Maximum WCAG AAA legibility",
    swatches: ["#000000", "#0A0A0D", "#FDE047"],
  },
];

const RING_SIZES: readonly RingDiameterPx[] = [280, 340, 380, 440, 500];

export function AppearancePanel({
  config,
  workspace,
  onUpdateConfig,
  onUpdateWorkspace,
}: AppearancePanelProps) {
  const { l } = useLanguage();
  const [simCursor, setSimCursor] = useState({ x: 1840, y: 120 });
  const extras = workspace.appearanceExtras;
  const opacityPct = Math.round(clampRadialOpacity(config.appearance.opacity, 1) * 100);

  const clamped = clampOverlayPosition(
    simCursor.x,
    simCursor.y,
    extras.ringSizePx,
    { x: 0, y: 0, width: 1920, height: 1080 },
    100,
    12,
  );
  const wasClamped = clamped.clampedX || clamped.clampedY;

  const handleSelectTheme = (theme: ExtendedTheme) => {
    const coreTheme = theme === "alchemy" ? "alchemy" : "lunar";
    const meta = THEME_OPTIONS.find((t) => t.id === theme);
    onUpdateWorkspace(
      {
        ...workspace,
        appearanceExtras: { ...extras, extendedTheme: theme },
      },
      l(
        `Tema alterado para ${meta?.labelPt ?? theme}.`,
        `Theme switched to ${meta?.labelEn ?? theme}.`,
      ),
    );
    if (config.appearance.theme !== coreTheme) {
      onUpdateConfig({
        ...config,
        appearance: { ...config.appearance, theme: coreTheme },
      });
    }
  };

  return (
    <div className="settings-two-col preferences-layout">
      <section className="panel form-stack" aria-label={l("Configurações de aparência", "Appearance settings")}>
        <div>
          <h2 className="panel-title">{l("Tema visual", "Visual theme")}</h2>
          <p className="panel-desc">
            {l(
              "Superfícies sólidas, bordas de 1 px e contraste AA/AAA sem desfoque pesado.",
              "Solid surfaces, crisp 1 px borders, and AA/AAA contrast without heavy blur.",
            )}
          </p>
        </div>

        <div className="theme-cards-5" role="group" aria-label={l("Selecionar tema", "Select theme")}>
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="theme-card"
              aria-pressed={extras.extendedTheme === t.id}
              onClick={() => handleSelectTheme(t.id)}
            >
              <div className="theme-swatch-row" aria-hidden="true">
                {t.swatches.map((hex, i) => (
                  <span key={i} className="theme-swatch" style={{ background: hex }} />
                ))}
              </div>
              <div>
                <div className="item-row-title">{l(t.labelPt, t.labelEn)}</div>
                <div className="item-row-sub" style={{ whiteSpace: "normal" }}>
                  {l(t.descPt, t.descEn)}
                </div>
              </div>
            </button>
          ))}
        </div>

        <hr className="hairline-divider" style={{ margin: "4px 0" }} />

        <div className="field">
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <span className="field-label">{l("Tamanho do anel", "Ring diameter")}</span>
            <span className="range-value">{extras.ringSizePx} px</span>
          </div>
          <div className="segmented appearance-size-seg" role="group" aria-label={l("Diâmetro do anel", "Ring diameter")}>
            {RING_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                className="segmented-btn mono-tabular"
                aria-pressed={extras.ringSizePx === sz}
                onClick={() =>
                  onUpdateWorkspace(
                    {
                      ...workspace,
                      appearanceExtras: { ...extras, ringSizePx: sz },
                    },
                    l(
                      `Tamanho do anel ajustado para ${sz} px.`,
                      `Ring diameter set to ${sz} px.`,
                    ),
                  )
                }
              >
                {sz} px
              </button>
            ))}
          </div>
          <span className="field-hint">
            {l("Padrão equilibrado: 380 px.", "Balanced default: 380 px.")}
          </span>
        </div>

        <div className="field-row">
          <div className="field">
            <div className="panel-header" style={{ marginBottom: 2 }}>
              <label className="field-label" htmlFor="app-opacity">
                {l("Opacidade do anel", "Ring opacity")}
              </label>
              <span className="range-value">{opacityPct}%</span>
            </div>
            <input
              id="app-opacity"
              type="range"
              className="range-input"
              min={10}
              max={100}
              step={5}
              value={opacityPct}
              onChange={(e) =>
                onUpdateConfig(
                  {
                    ...config,
                    appearance: {
                      ...config.appearance,
                      opacity: Number(e.target.value) / 100,
                    },
                  },
                  l(
                    `Opacidade ajustada para ${e.target.value}%.`,
                    `Opacity set to ${e.target.value}%.`,
                  ),
                )
              }
            />
          </div>

          <div className="field">
            <div className="panel-header" style={{ marginBottom: 2 }}>
              <label className="field-label" htmlFor="app-icon-size">
                {l("Tamanho dos ícones", "Icon size")}
              </label>
              <span className="range-value">{extras.iconSizePx} px</span>
            </div>
            <input
              id="app-icon-size"
              type="range"
              className="range-input"
              min={16}
              max={28}
              step={1}
              value={extras.iconSizePx}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  appearanceExtras: { ...extras, iconSizePx: Number(e.target.value) },
                })
              }
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <div className="panel-header" style={{ marginBottom: 2 }}>
              <label className="field-label" htmlFor="app-safe-center">
                {l("Centro seguro", "Safe center")}
              </label>
              <span className="range-value">{extras.safeCenterPx} px</span>
            </div>
            <input
              id="app-safe-center"
              type="range"
              className="range-input"
              min={112}
              max={172}
              step={4}
              value={extras.safeCenterPx}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  appearanceExtras: { ...extras, safeCenterPx: Number(e.target.value) },
                })
              }
            />
          </div>

          <div className="field">
            <div className="panel-header" style={{ marginBottom: 2 }}>
              <label className="field-label" htmlFor="app-thickness">
                {l("Espessura da borda", "Border thickness")}
              </label>
              <span className="range-value">{extras.ringThicknessPx} px</span>
            </div>
            <input
              id="app-thickness"
              type="range"
              className="range-input"
              min={1}
              max={3}
              step={0.5}
              value={extras.ringThicknessPx}
              onChange={(e) =>
                onUpdateWorkspace({
                  ...workspace,
                  appearanceExtras: { ...extras, ringThicknessPx: Number(e.target.value) },
                })
              }
            />
          </div>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="appearance-panel-toggle-1">{l("Mostrar rótulos das ações", "Show action labels")}</span>
            <span className="toggle-desc">
              {l(
                "Exibe o nome de cada ação junto ao ícone no anel.",
                "Displays each action's name alongside its icon in the ring.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="appearance-panel-toggle-1"
            className="switch"
            aria-checked={config.appearance.showLabels}
            onClick={() =>
              onUpdateConfig({
                ...config,
                appearance: { ...config.appearance, showLabels: !config.appearance.showLabels },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="appearance-panel-toggle-2">
              {l("Exibir atalhos no centro seguro", "Show shortcuts in safe center")}
            </span>
            <span className="toggle-desc">
              {l(
                "Mostra o atalho (ex.: Ctrl+C) abaixo do nome da ação ativa.",
                "Displays the key chord (e.g. Ctrl+C) beneath the highlighted action.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="appearance-panel-toggle-2"
            className="switch"
            aria-checked={extras.showShortcuts}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                appearanceExtras: { ...extras, showShortcuts: !extras.showShortcuts },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="appearance-panel-toggle-3">
              {l("Modo Silent (minimalismo extremo)", "Silent mode (minimal chrome)")}
            </span>
            <span className="toggle-desc">
              {l(
                "Oculta guias orbitais decorativas e mantém apenas os setores essenciais.",
                "Hides decorative orbital guides and keeps only essential action sectors.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="appearance-panel-toggle-3"
            className="switch"
            aria-checked={config.appearance.silent}
            onClick={() =>
              onUpdateConfig({
                ...config,
                appearance: { ...config.appearance, silent: !config.appearance.silent },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="appearance-panel-toggle-4">{l("Movimento reduzido", "Reduced motion")}</span>
            <span className="toggle-desc">
              {l(
                "Desativa animações de abertura e transições de escala.",
                "Disables opening animations and scale transitions.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="appearance-panel-toggle-4"
            className="switch"
            aria-checked={config.appearance.reducedMotion}
            onClick={() =>
              onUpdateConfig({
                ...config,
                appearance: {
                  ...config.appearance,
                  reducedMotion: !config.appearance.reducedMotion,
                },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="appearance-panel-toggle-5">
              {l("Sons discretos opcionais", "Optional subtle sounds")}
            </span>
            <span className="toggle-desc">
              {l(
                "Desativado por padrão; feedback sonoro sutil ao confirmar.",
                "Disabled by default; subtle audio feedback on action confirmation.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="appearance-panel-toggle-5"
            className="switch"
            aria-checked={extras.soundsEnabled}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                appearanceExtras: { ...extras, soundsEnabled: !extras.soundsEnabled },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </section>

      <div className="form-stack">
        <section className="panel form-stack" aria-label={l("Prévia ao vivo do anel", "Live ring preview")}>
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">{l("Prévia em tempo real", "Live preview")}</h2>
              <p className="panel-desc">
                {extras.ringSizePx} px · {l("Opacidade", "Opacity")} {opacityPct}% ·{" "}
                {config.appearance.silent ? "Silent" : "Orbital"}
              </p>
            </div>
          </div>

          <div className="ring-canvas-well">
            <div className="ring-canvas-scaler">
              <RadialMenu
                variant="editor"
                silent={config.appearance.silent}
                theme={config.appearance.theme}
                showLabels={config.appearance.showLabels}
                opacity={config.appearance.opacity}
                reducedMotion={config.appearance.reducedMotion}
                openToken={0}
                slots={config.slots}
                slotCount={config.slotCount}
                onCancel={() => undefined}
              />
            </div>
          </div>
        </section>

        <section
          className="panel form-stack"
          aria-label={l("Simulador de posicionamento adaptativo", "Adaptive edge positioning simulator")}
        >
          <div>
            <h2 className="panel-title">
              {l("Posicionamento adaptativo nas bordas", "Adaptive edge positioning")}
            </h2>
            <p className="panel-desc">
              {l(
                "Clique em qualquer ponto da tela simulada (1920 × 1080) para ver como o anel nunca corta nas bordas.",
                "Click anywhere on the simulated 1920 × 1080 display to verify the ring never clips off-screen.",
              )}
            </p>
          </div>

          <div
            className="screen-sim-stage"
            role="button"
            tabIndex={0}
            aria-label={l(
              "Tela simulada 1920 por 1080; clique ou use as teclas para mover o cursor",
              "Simulated 1920 by 1080 screen; click or press keys to move the cursor",
            )}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - rect.left) / rect.width) * 1920);
              const y = Math.round(((e.clientY - rect.top) / rect.height) * 1080);
              setSimCursor({ x, y });
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 120 : 40;
              if (e.key === "ArrowLeft") setSimCursor((p) => ({ ...p, x: Math.max(0, p.x - step) }));
              else if (e.key === "ArrowRight") setSimCursor((p) => ({ ...p, x: Math.min(1920, p.x + step) }));
              else if (e.key === "ArrowUp") setSimCursor((p) => ({ ...p, y: Math.max(0, p.y - step) }));
              else if (e.key === "ArrowDown") setSimCursor((p) => ({ ...p, y: Math.min(1080, p.y + step) }));
              else if (e.key === "Enter" || e.key === " ") setSimCursor({ x: 960, y: 540 });
              else return;
              e.preventDefault();
            }}
          >
            <div className="screen-sim-grid" />
            <div
              className="screen-sim-cursor"
              style={{
                left: `${(simCursor.x / 1920) * 100}%`,
                top: `${(simCursor.y / 1080) * 100}%`,
              }}
            />
            <div
              className="screen-sim-dial"
              style={{
                left: `${(clamped.originX / 1920) * 100}%`,
                top: `${(clamped.originY / 1080) * 100}%`,
                width: `${(extras.ringSizePx / 1920) * 100}%`,
                height: `${(extras.ringSizePx / 1080) * 100}%`,
              }}
            >
              {extras.ringSizePx}
            </div>
          </div>

          <div className="meta-inline mono-tabular">
            <span>
              Cursor: ({simCursor.x}, {simCursor.y})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {l("Anel", "Ring")}: ({Math.round(clamped.originX)}, {Math.round(clamped.originY)})
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {wasClamped
                ? l("Ajustado para dentro da borda", "Clamped inside viewport edge")
                : l("Centralizado no cursor", "Centered on cursor")}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
