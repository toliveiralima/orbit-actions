import { useState } from "react";
import { DIAL_MODE_SPECS, stepDialValue } from "../core/dialModes";
import type { DialModeId, OrbitDialConfig } from "../core/workspaceStore";
import { useLanguage } from "../locales/LanguageContext";

interface OrbitDialOverlaySimulatorProps {
  dialConfig: OrbitDialConfig;
  onModeChange?: (mode: DialModeId) => void;
  onFeedback?: (message: string) => void;
}

/**
 * Interactive 320px rotary simulator rendered inside the Test 380 px modal.
 * Mouse wheel adjusts value only while hovering the dial stage, preserving normal scroll.
 */
export function OrbitDialOverlaySimulator({
  dialConfig,
  onModeChange,
  onFeedback,
}: OrbitDialOverlaySimulatorProps) {
  const { l } = useLanguage();
  const [activeMode, setActiveMode] = useState<DialModeId>(dialConfig.activeMode);
  const initialSpec = DIAL_MODE_SPECS.find((m) => m.id === dialConfig.activeMode) ?? DIAL_MODE_SPECS[0];
  const [value, setValue] = useState<number>(initialSpec.defaultVal);
  const [muted, setMuted] = useState(false);
  const [hovered, setHovered] = useState(false);

  const meta = DIAL_MODE_SPECS.find((m) => m.id === activeMode) ?? DIAL_MODE_SPECS[0];
  const modeLabel = l(meta.labelPt, meta.labelEn);
  const modeUnit = l(meta.unitPt, meta.unitEn);
  const ratio = Math.max(0, Math.min(1, value / meta.max));
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const selectMode = (nextId: DialModeId) => {
    const spec = DIAL_MODE_SPECS.find((m) => m.id === nextId) ?? DIAL_MODE_SPECS[0];
    setActiveMode(nextId);
    setValue(spec.defaultVal);
    setMuted(false);
    onModeChange?.(nextId);
    onFeedback?.(
      l(
        `Saturnus Ring · modo alterado para ${spec.labelPt}.`,
        `Saturnus Ring · mode switched to ${spec.labelEn}.`,
      ),
    );
  };

  const applyStep = (deltaY: number) => {
    const next = stepDialValue(value, deltaY, dialConfig.stepSize, meta.max);
    setMuted(false);
    setValue(next);
    onFeedback?.(`${modeLabel}: ${next}${modeUnit}`);
  };

  const quickModes: readonly DialModeId[] = ["volume", "media", "zoom", "tabs"];

  return (
    <div className="dial-overlay-sim">
      <div
        className="dial-overlay-stage"
        data-hovered={hovered ? "true" : undefined}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onWheel={(e) => {
          if (!hovered) return;
          e.preventDefault();
          applyStep(e.deltaY);
        }}
      >
        <button
          type="button"
          className="dial-overlay-ring-btn"
          aria-label={l(
            `${modeLabel}: ${muted ? "Silenciado" : `${value}${modeUnit}`}. Use setas para ajustar ou Enter para silenciar.`,
            `${modeLabel}: ${muted ? "Muted" : `${value}${modeUnit}`}. Use arrow keys to adjust or Enter to mute.`,
          )}
          onClick={() => {
            if (!dialConfig.clickToMuteOrReset) return;
            const next = !muted;
            setMuted(next);
            onFeedback?.(
              next
                ? l(`${modeLabel}: silenciado.`, `${modeLabel}: muted.`)
                : l(`${modeLabel}: ${value}${modeUnit}.`, `${modeLabel}: ${value}${modeUnit}.`),
            );
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowRight") {
              e.preventDefault();
              applyStep(-1);
            } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
              e.preventDefault();
              applyStep(1);
            }
          }}
        >
          <svg width="260" height="260" viewBox="0 0 260 260" aria-hidden="true">
            <circle
              cx="130"
              cy="130"
              r="118"
              fill="var(--orbit-bg)"
              stroke="var(--orbit-border)"
              strokeWidth="1.5"
            />
            <circle
              cx="130"
              cy="130"
              r={radius}
              fill="var(--orbit-surface)"
              stroke="var(--orbit-border-subtle)"
              strokeWidth="12"
            />
            <circle
              className="dial-overlay-progress"
              cx="130"
              cy="130"
              r={radius}
              fill="none"
              stroke={muted ? "var(--orbit-secondary)" : "var(--orbit-accent)"}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 130 130)"
            />
            <text
              x="130"
              y="124"
              textAnchor="middle"
              fill="var(--orbit-on-bg)"
              fontSize="30"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {muted ? l("Mudo", "Mute") : `${value}${modeUnit}`}
            </text>
            <text
              x="130"
              y="150"
              textAnchor="middle"
              fill="var(--orbit-secondary)"
              fontSize="13"
            >
              {modeLabel}
            </text>
          </svg>
        </button>
      </div>

      <div className="dial-overlay-controls">
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => applyStep(1)}
          aria-label={l(`Diminuir ${modeLabel}`, `Decrease ${modeLabel}`)}
        >
          − {dialConfig.stepSize}
        </button>
        <div className="segmented" role="group" aria-label={l("Modo rápido do Saturnus Ring", "Quick Saturnus Ring mode")}>
          {quickModes.map((id) => {
            const spec = DIAL_MODE_SPECS.find((m) => m.id === id);
            if (!spec) return null;
            return (
              <button
                key={id}
                type="button"
                className="segmented-btn"
                aria-pressed={activeMode === id}
                onClick={() => selectMode(id)}
              >
                {l(spec.labelPt, spec.labelEn)}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => applyStep(-1)}
          aria-label={l(`Aumentar ${modeLabel}`, `Increase ${modeLabel}`)}
        >
          + {dialConfig.stepSize}
        </button>
      </div>
    </div>
  );
}
