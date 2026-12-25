import { useRef, useState } from "react";
import { assignEntry, searchLibrary } from "../core/actionLibrary";
import type { RingActionConfig } from "../core/types";
import { useLanguage } from "../locales/LanguageContext";

export function ActionLibrary({
  slot,
  position,
  apply,
}: {
  slot: RingActionConfig;
  position: number;
  apply: (next: RingActionConfig) => void;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [selected, select] = useState("");
  const matches = searchLibrary(query);
  const choice = matches.find((entry) => entry[1] === selected);
  return (
    <>
      <button
        type="button"
        disabled={slot.locked}
        className="btn btn--secondary"
        onClick={() => {
          setQuery("");
          select("");
          dialog.current?.showModal();
          dialog.current?.querySelector("input")?.focus();
        }}
      >
        {t.actionLibrary.triggerLabel}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="library-title"
        onKeyDown={(e) => e.stopPropagation()}
        style={{
          margin: "auto",
          width: "min(480px, 90vw)",
          maxHeight: "90vh",
          padding: 22,
          background: "var(--orbit-surface)",
          color: "var(--orbit-on-surface)",
          border: "1px solid var(--orbit-border-strong)",
          borderRadius: 16,
        }}
      >
        <div className="form-stack">
          <h2 id="library-title" className="panel-title">
            {t.actionLibrary.title.replace("{position}", String(position))}
          </h2>
          <input
            id="action-library-field-1"
            className="input"
            type="search"
            aria-label={t.actionLibrary.searchAria}
            placeholder={t.actionLibrary.searchPlaceholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              select("");
            }}
          />
          <div role="status">
            {matches.length
              ? t.actionLibrary.countLabel.replace("{count}", String(matches.length))
              : t.actionLibrary.emptyResults}
          </div>
          <div key={query} style={{ maxHeight: "34vh", overflowY: "auto", padding: 4 }}>
            {matches.map(([label, target, group]) => (
              <label
                key={target}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  padding: 10,
                  cursor: "pointer",
                  borderRadius: 8,
                  background: selected === target ? "var(--orbit-primary-tint)" : "transparent",
                }}
              >
                <input
                  type="radio"
                  name="preset"
                  value={target}
                  checked={selected === target}
                  onChange={() => select(target)}
                />
                <span style={{ flex: 1 }}>{label}</span>
                <small>
                  {group} {target.includes("+") ? "· " + target : ""}
                </small>
              </label>
            ))}
          </div>
          <p aria-live="polite">
            {choice
              ? `${slot.label} → ${choice[0]}`
              : t.actionLibrary.currentLabel.replace("{label}", slot.label)}
          </p>
          <small>{t.actionLibrary.footerHint}</small>
          <div style={{ display: "flex", justifyContent: "end", gap: 8 }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => dialog.current?.close()}
            >
              {t.actionLibrary.cancel}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!choice}
              onClick={() => {
                if (!choice) return;
                apply(assignEntry(slot, choice));
                dialog.current?.close();
              }}
            >
              {slot.type === "empty" ? t.actionLibrary.add : t.actionLibrary.replace}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
