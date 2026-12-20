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
  const { l } = useLanguage();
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
        {l("Escolher ação pronta", "Choose preset action")}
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
            {l(`Ações prontas · Posição ${position}`, `Preset actions · Slot ${position}`)}
          </h2>
          <input
            id="action-library-field-1"
            className="input"
            type="search"
            aria-label={l("Buscar ação ou atalho", "Search action or shortcut")}
            placeholder={l(
              "Buscar por print, aba, colar, Ctrl+Z…",
              "Search snip, tab, paste, Ctrl+Z…",
            )}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              select("");
            }}
          />
          <div role="status">
            {matches.length
              ? l(`${matches.length} ações`, `${matches.length} actions`)
              : l(
                  "Nenhuma ação encontrada. Tente outra palavra.",
                  "No actions found. Try another keyword.",
                )}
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
              : l(`Atual · ${slot.label}`, `Current · ${slot.label}`)}
          </p>
          <small>
            {l(
              "Atalhos dependem do aplicativo e do idioma. Win+V requer o histórico do Windows.",
              "Shortcuts depend on the app and language. Win+V requires Windows clipboard history.",
            )}
          </small>
          <div style={{ display: "flex", justifyContent: "end", gap: 8 }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => dialog.current?.close()}
            >
              {l("Cancelar", "Cancel")}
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
              {slot.type === "empty"
                ? l("Adicionar", "Add")
                : l("Substituir ação", "Replace action")}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
