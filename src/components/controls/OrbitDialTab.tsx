import { useState } from "react";
import { DIAL_MODE_SPECS, stepDialValue } from "../../core/dialModes";
import type { OrbitWorkspaceState } from "../../core/workspaceStore";
import { setNativeDialWheelEnabled } from "../../core/platformAdapter";
import { useLanguage } from "../../locales/LanguageContext";

interface OrbitDialTabProps {
  workspace: OrbitWorkspaceState;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

export function OrbitDialTab({ workspace, onUpdateWorkspace }: OrbitDialTabProps) {
  const { l } = useLanguage();
  const [dialValue, setDialValue] = useState(65);
  const [dialMuted, setDialMuted] = useState(false);
  const [dialHovered, setDialHovered] = useState(false);

  const dialModes = DIAL_MODE_SPECS.map((m) => ({
    ...m,
    label: l(m.labelPt, m.labelEn),
    unit: l(m.unitPt, m.unitEn),
  }));

  const activeDialMeta = dialModes.find((m) => m.id === workspace.dial.activeMode) ?? dialModes[0];
  const dialRatio = Math.max(0, Math.min(1, dialValue / activeDialMeta.max));
  const dialRadius = 78;
  const dialCirc = 2 * Math.PI * dialRadius;
  const dialDashOffset = dialCirc * (1 - dialRatio);

  return (
    <div className="split-grid">
      <section
        className="panel form-stack"
        aria-label={l("Prévia interativa do Saturnus Ring", "Interactive Saturnus Ring preview")}
      >
        <div>
          <h2 className="panel-title">{l("Saturnus Ring (Controle giratório)", "Saturnus Ring (Rotary control)")}</h2>
          <p className="panel-desc">
            {l(
              "A roda do mouse só ajusta o mostrador quando o cursor está sobre ele, preservando a rolagem normal da página.",
              "The mouse wheel only adjusts the dial while hovered, keeping normal page scrolling intact.",
            )}
          </p>
        </div>

        <div
          className="dial-stage"
          onMouseEnter={() => setDialHovered(true)}
          onMouseLeave={() => setDialHovered(false)}
          onWheel={(e) => {
            if (!dialHovered) return;
            e.preventDefault();
            setDialMuted(false);
            setDialValue((prev) =>
              stepDialValue(prev, e.deltaY, workspace.dial.stepSize, activeDialMeta.max),
            );
          }}
        >
          <svg
            width="200"
            height="200"
            viewBox="0 0 200 200"
            role="img"
            aria-label={`${activeDialMeta.label}: ${dialMuted ? l("Silenciado", "Muted") : `${dialValue}${activeDialMeta.unit}`}`}
            style={{ cursor: "pointer" }}
            onClick={() => {
              if (workspace.dial.clickToMuteOrReset) {
                setDialMuted((m) => !m);
              }
            }}
          >
            <circle
              cx="100"
              cy="100"
              r={dialRadius}
              fill="var(--orbit-surface)"
              stroke="var(--orbit-border)"
              strokeWidth="12"
            />
            <circle
              cx="100"
              cy="100"
              r={dialRadius}
              fill="none"
              stroke={dialMuted ? "var(--orbit-secondary)" : "var(--orbit-accent)"}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={dialCirc}
              strokeDashoffset={dialDashOffset}
              transform="rotate(-90 100 100)"
            />
            <text
              x="100"
              y="94"
              textAnchor="middle"
              fill="var(--orbit-on-bg)"
              fontSize="26"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {dialMuted ? l("Mudo", "Mute") : `${dialValue}${activeDialMeta.unit}`}
            </text>
            <text
              x="100"
              y="118"
              textAnchor="middle"
              fill="var(--orbit-secondary)"
              fontSize="12"
            >
              {activeDialMeta.label}
            </text>
          </svg>

          <div className="range-row" style={{ width: "100%", maxWidth: 280 }}>
            <input
              id="orbit-dial-tab-field-1"
              type="range"
              aria-label={l("Valor simulado do Saturnus Ring", "Simulated Saturnus Ring value")}
              className="range-input"
              min={0}
              max={activeDialMeta.max}
              value={dialValue}
              onChange={(e) => {
                setDialMuted(false);
                setDialValue(Number(e.target.value));
              }}
            />
          </div>

          {!workspace.dial.reducedInstructions && (
            <div className="meta-inline meta-inline--spaced">
              <span>{l("Girar sobre o disco para ajustar", "Scroll over dial to adjust")}</span>
              <span>{l("Clique para silenciar/redefinir", "Click to mute/reset")}</span>
            </div>
          )}
        </div>
      </section>

      <section
        className="panel form-stack"
        aria-label={l("Configuração do Saturnus Ring", "Saturnus Ring configuration")}
      >
        <h2 className="panel-title">{l("Modos do Saturnus Ring", "Saturnus Ring modes")}</h2>
        <div
          className="ai-dest-grid"
          role="group"
          aria-label={l("Selecionar modo do Saturnus Ring", "Select Saturnus Ring mode")}
        >
          {dialModes.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ai-dest-card"
              aria-pressed={workspace.dial.activeMode === m.id}
              onClick={() => {
                onUpdateWorkspace({
                  ...workspace,
                  dial: { ...workspace.dial, activeMode: m.id },
                });
                setDialValue(m.defaultVal);
                setDialMuted(false);
              }}
            >
              <span className="item-row-title">{m.label}</span>
              <span className="item-row-sub">
                {l("Padrão", "Default")}: {m.defaultVal}
                {m.unit}
              </span>
            </button>
          ))}
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="orbit-dial-tab-toggle-1">
              {l("Interceptar roda apenas com Orbit ativo", "Intercept wheel only when Orbit is active")}
            </span>
            <span className="toggle-desc">
              {l(
                "Garantia obrigatória: a rolagem normal do Windows nunca é bloqueada fora do menu.",
                "Strict guarantee: normal Windows scrolling is never blocked outside the radial menu.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="orbit-dial-tab-toggle-1"
            className="switch"
            aria-checked={workspace.dial.onlyWhenOrbitActive}
            onClick={() => {
              const nextEnabled = !workspace.dial.onlyWhenOrbitActive;
              void setNativeDialWheelEnabled(nextEnabled);
              onUpdateWorkspace({
                ...workspace,
                dial: {
                  ...workspace.dial,
                  onlyWhenOrbitActive: nextEnabled,
                },
              });
            }}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="toggle-row">
          <div className="toggle-copy">
            <span className="toggle-title" id="orbit-dial-tab-toggle-2">
              {l("Reduzir instruções na tela do disco", "Reduce on-screen dial hints")}
            </span>
            <span className="toggle-desc">
              {l(
                "Oculta dicas repetitivas após você se acostumar com o controle giratório.",
                "Hides repetitive hints once you are familiar with the rotary dial.",
              )}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-labelledby="orbit-dial-tab-toggle-2"
            className="switch"
            aria-checked={workspace.dial.reducedInstructions}
            onClick={() =>
              onUpdateWorkspace({
                ...workspace,
                dial: {
                  ...workspace.dial,
                  reducedInstructions: !workspace.dial.reducedInstructions,
                },
              })
            }
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="notice">
          <span className="notice-title">{l("Prévia no navegador", "Browser preview")}</span>
          <span>
            {l(
              "O ajuste visual aqui é demonstrativo. No Windows nativo via Tauri v2, os comandos de volume e multimídia conectam-se diretamente às APIs do sistema.",
              "The visual adjustment here is demonstrative. On native Windows via Tauri v2, volume and media commands connect directly to system APIs.",
            )}
          </span>
        </div>
      </section>
    </div>
  );
}
