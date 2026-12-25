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
  const { language, t } = useLanguage();
  const [recording, setRecording] = useState(false);
  const [recorderHint, setRecorderHint] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === "Escape" && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        setRecording(false);
        setRecorderHint(t.shortcutRecorder.cancelled);
        return;
      }

      if (
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Shift" ||
        event.key === "Meta"
      ) {
        setRecorderHint(t.shortcutRecorder.pressMainKey);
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
        setRecorderHint(t.shortcutRecorder.modifierRequired);
        return;
      }

      onChange(chord);
      setRecording(false);
      setRecorderHint(`${t.shortcutRecorder.recordedPrefix}${formatShortcutForDisplay(chord)}.`);
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [recording, onChange, t]);

  if (compact) {
    return (
      <button
        type="button"
        className={`btn btn--sm ${recording ? "btn--primary" : ""}`}
        disabled={disabled}
        aria-pressed={recording}
        title={
          recording
            ? t.shortcutRecorder.compactRecordingTitle
            : t.shortcutRecorder.compactIdleTitle
        }
        onClick={() => {
          setRecorderHint(null);
          setRecording((r) => !r);
        }}
      >
        {recording
          ? t.shortcutRecorder.compactRecordingLabel
          : t.shortcutRecorder.compactIdleLabel}
      </button>
    );
  }

  const conflict = evaluateShortcutConflict(value, language);

  return (
    <div className="form-stack" style={{ gap: 10 }}>
      <div className="shortcut-box" data-recording={recording}>
        <div>
          <div className="field-hint">{t.shortcutRecorder.configuredLabel}</div>
          <div className="shortcut-keycap" data-testid="recorded-shortcut">
            {recording
              ? t.shortcutRecorder.waitingCombination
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
              ? t.shortcutRecorder.cancelRecording
              : t.shortcutRecorder.recordShortcut}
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
              {t.shortcutRecorder.restoreDefault}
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
          <span className="notice-title">{t.shortcutRecorder.highConflictTitle}</span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "warning" && (
        <div className="notice notice--warning" role="status">
          <span className="notice-title">{t.shortcutRecorder.warningConflictTitle}</span>
          <span>
            {conflict.reason} {conflict.suggestion}
          </span>
        </div>
      )}

      {conflict.severity === "none" && (
        <div className="notice">
          <span className="notice-title">{t.shortcutRecorder.validTitle}</span>
          <span>{conflict.reason}</span>
        </div>
      )}
    </div>
  );
}
