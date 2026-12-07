import { useEffect, useState } from "react";
import {
  buildShortcutString,
  evaluateShortcutConflict,
  formatShortcutForDisplay,
} from "../core/actionValidation";

interface ShortcutRecorderProps {
  value: string;
  disabled?: boolean;
  onChange: (shortcut: string) => void;
}

export function ShortcutRecorder({
  value,
  disabled = false,
  onChange,
}: ShortcutRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [recorderHint, setRecorderHint] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape" && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        setRecording(false);
        setRecorderHint("Gravação cancelada.");
        return;
      }

      if (
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Shift" ||
        event.key === "Meta"
      ) {
        setRecorderHint("Agora pressione a tecla principal (ex.: Espaço, O, K).");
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
          "Combine pelo menos um modificador (Ctrl, Alt ou Shift) com uma letra, número, função ou Espaço.",
        );
        return;
      }

      onChange(chord);
      setRecording(false);
      setRecorderHint(`Combinação registrada na prévia: ${formatShortcutForDisplay(chord)}.`);
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [recording, onChange]);

  const conflict = evaluateShortcutConflict(value);

  return (
    <div className="form-stack" style={{ gap: 10 }}>
      <div className="shortcut-box" data-recording={recording}>
        <div>
          <div className="field-hint">Atalho global configurado</div>
          <div className="shortcut-keycap" data-testid="recorded-shortcut">
            {recording ? "Pressione a combinação..." : formatShortcutForDisplay(value)}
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
            {recording ? "Cancelar gravação" : "Gravar atalho"}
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
              Restaurar padrão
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
          <span className="notice-title">Possível conflito com o Windows</span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "warning" && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">Atenção ao conflito potencial</span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "none" && (
        <div className="notice">
          <span className="notice-title">Validação local concluída</span>
          <span>{conflict.reason}</span>
        </div>
      )}
    </div>
  );
}
