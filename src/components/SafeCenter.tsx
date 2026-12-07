import { OrbitSigil } from "./OrbitSigil";

export interface SafeCenterProps {
  title: string;
  hint: string;
  silent: boolean;
  variant?: "overlay" | "editor";
  tone?: "default" | "confirmed" | "error";
  errorActionLabel?: string;
  onErrorAction?: () => void;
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
  silent,
  variant = "overlay",
  tone = "default",
  errorActionLabel,
  onErrorAction,
  onCancel,
}: SafeCenterProps) {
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
        aria-label="Centro seguro. Clique ou pressione Esc para cancelar."
        title="Cancelar (Esc)"
      >
        <OrbitSigil size={isEditor ? 44 : 52} simplified={silent} />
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
