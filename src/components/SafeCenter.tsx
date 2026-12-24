import { useLanguage } from "../locales/LanguageContext";
import { SaturnusMark } from "./SaturnusLogo";

export interface SafeCenterProps {
  title: string;
  hint: string;
  variant?: "overlay" | "editor";
  tone?: "default" | "confirmed" | "error";
  errorActionLabel?: string;
  onErrorAction?: () => void;
  onHoverStart?: () => void;
  onHoverEnd?: () => void;
  onCancel: () => void;
}

/**
 * SafeCenter — Central neutral zone (148px overlay / 136px editor) housing SaturnCore.
 * Uses a native <button> for cancel and renders any error recovery link as a sibling
 * to avoid nested interactive elements (WCAG 2.2 AA).
 */
export function SafeCenter({
  title,
  hint,
  variant = "overlay",
  tone = "default",
  errorActionLabel,
  onErrorAction,
  onHoverStart,
  onHoverEnd,
  onCancel,
}: SafeCenterProps) {
  const { l } = useLanguage();
  const isEditor = variant === "editor";
  const showErrorAction = tone === "error" && Boolean(errorActionLabel) && Boolean(onErrorAction);

  return (
    <div
      className={`orbit-safe-center-wrap ${isEditor ? "orbit-safe-center-wrap--editor" : ""}`}
    >
      <button
        type="button"
        className={`orbit-safe-center ${isEditor ? "orbit-safe-center--editor" : ""}`}
        data-tone={tone}
        data-has-action={showErrorAction}
        onClick={onCancel}
        onMouseEnter={onHoverStart}
        onMouseLeave={onHoverEnd}
        onFocus={onHoverStart}
        onBlur={onHoverEnd}
        aria-label={
          isEditor
            ? l("Centro seguro. Clique para redefinir a prévia.", "Safe center. Click to reset preview.")
            : l("Centro seguro. Clique ou pressione Esc para cancelar.", "Safe center. Click or press Esc to cancel.")
        }
        title={isEditor ? l("Redefinir prévia", "Reset preview") : l("Cancelar (Esc)", "Cancel (Esc)")}
      >
        <SaturnusMark size={showErrorAction ? 36 : isEditor ? 48 : 56} decorative />
        <span className="orbit-center-title">{title}</span>
        <span className="orbit-center-hint">{hint}</span>
      </button>

      {showErrorAction && (
        <button
          type="button"
          className="orbit-center-action-link"
          onClick={onErrorAction}
        >
          {errorActionLabel}
        </button>
      )}
    </div>
  );
}
