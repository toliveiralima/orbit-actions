import { useEffect, useState } from "react";
import {
  buildShortcutString,
  evaluateShortcutConflict,
  formatShortcutForDisplay,
} from "../core/actionValidation";
import { useLanguage } from "../locales/LanguageContext";

interface ShortcutRecorderProps {
  value: string;
  disabled?: boolean;
  compact?: boolean;
  onChange: (shortcut: string) => void;
}

export function ShortcutRecorder({
  value,
  disabled = false,
  compact = false,
  onChange,
}: ShortcutRecorderProps) {
  const { language, l } = useLanguage();
  const [recording, setRecording] = useState(false);
  const [recorderHint, setRecorderHint] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape" && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        setRecording(false);
        setRecorderHint(l("Gravação cancelada.", "Recording cancelled."));
        return;
      }

      if (
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Shift" ||
        event.key === "Meta"
      ) {
        setRecorderHint(
          l(
            "Agora pressione a tecla principal (ex.: Espaço, O, K).",
            "Now press the main key (e.g., Space, O, K).",
          ),
        );
        return;
      }

      const chord = buildShortcutString(
        {
          ctrl: event.ctrlKey,
          alt: event.altKey,
          shift: event.shiftKey,
          meta: event.metaKey,
        },
        event.key,
      );

      if (!chord) {
        setRecorderHint(
          l(
            "Combine pelo menos um modificador (Ctrl, Alt ou Shift) com uma letra, número, função ou Espaço.",
            "Combine at least one modifier (Ctrl, Alt, or Shift) with a letter, number, function key, or Space.",
          ),
        );
        return;
      }

      onChange(chord);
      setRecording(false);
      setRecorderHint(
        l(
          `Combinação registrada na prévia: ${formatShortcutForDisplay(chord)}.`,
          `Combination recorded in preview: ${formatShortcutForDisplay(chord)}.`,
        ),
      );
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [recording, onChange, l]);

  if (compact) {
    return (
      <button
        type="button"
        className={`btn btn--sm ${recording ? "btn--primary" : ""}`}
        disabled={disabled}
        aria-pressed={recording}
        title={
          recording
            ? l("Pressione a combinação de teclas (Esc cancela)", "Press the key combination (Esc cancels)")
            : l("Gravar combinação pressionando as teclas", "Record combination by pressing keys")
        }
        onClick={() => {
          setRecorderHint(null);
          setRecording((r) => !r);
        }}
      >
        {recording ? l("Pressione...", "Press keys...") : l("Gravar", "Record")}
      </button>
    );
  }

  const conflict = evaluateShortcutConflict(value, language);

  return (
    <div className="form-stack" style={{ gap: 10 }}>
      <div className="shortcut-box" data-recording={recording}>
        <div>
          <div className="field-hint">
            {l("Atalho global configurado", "Configured global shortcut")}
          </div>
          <div className="shortcut-keycap" data-testid="recorded-shortcut">
            {recording
              ? l("Pressione a combinação...", "Press the combination...")
              : formatShortcutForDisplay(value)}
          </div>
        </div>

        <div className="ring-reorder-group">
          <button
            type="button"
            className={`btn btn--sm ${recording ? "btn--primary" : ""}`}
            disabled={disabled}
            onClick={() => {
              setRecorderHint(null);
              setRecording((r) => !r);
            }}
          >
            {recording
              ? l("Cancelar gravação", "Cancel recording")
              : l("Gravar atalho", "Record shortcut")}
          </button>

          {value !== "Ctrl+Alt+Space" && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={disabled}
              onClick={() => {
                setRecording(false);
                setRecorderHint(null);
                onChange("Ctrl+Alt+Space");
              }}
            >
              {l("Restaurar padrão", "Restore default")}
            </button>
          )}
        </div>
      </div>

      {recorderHint && (
        <span className="field-hint" role="status" aria-live="polite">
          {recorderHint}
        </span>
      )}

      {conflict.severity === "high" && (
        <div className="notice notice--error" role="alert">
          <span className="notice-title">
            {l("Possível conflito com o Windows", "Possible Windows conflict")}
          </span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "warning" && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">
            {l("Atenção ao conflito potencial", "Potential conflict notice")}
          </span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "none" && (
        <div className="notice">
          <span className="notice-title">
            {l("Validação local concluída", "Local validation complete")}
          </span>
          <span>{conflict.reason}</span>
        </div>
      )}
    </div>
  );
}
