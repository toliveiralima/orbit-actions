interface SaturnCoreProps {
  title: string;
  hint: string;
  silent: boolean;
  onCancel: () => void;
}

export function SaturnCore({ title, hint, silent, onCancel }: SaturnCoreProps) {
  return (
    <button
      type="button"
      className="orbit-safe-center"
      onClick={onCancel}
      aria-label="Centro seguro Saturno. Clique ou pressione Esc para cancelar."
      title="Cancelar (Esc)"
    >
      <svg
        width="44"
        height="32"
        viewBox="0 0 44 32"
        fill="none"
        aria-hidden="true"
        style={{ pointerEvents: "none" }}
      >
        <circle cx="22" cy="16" r="8" fill="var(--orbit-primary)" />
        {!silent && (
          <path
            d="M14.5 14.5c4.8-1.4 10.2-1.4 15 0"
            stroke="var(--orbit-bg)"
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
        )}
        <ellipse
          cx="22"
          cy="16"
          rx="18.5"
          ry="5.5"
          transform="rotate(-18 22 16)"
          stroke="var(--orbit-on-bg)"
          strokeWidth={silent ? 1.8 : 1.5}
        />
        {!silent && (
          <circle cx="38" cy="10.5" r="1.5" fill="var(--orbit-primary)" />
        )}
      </svg>
      <span className="orbit-center-title">{title}</span>
      <span className="orbit-center-hint">{hint}</span>
    </button>
  );
}
