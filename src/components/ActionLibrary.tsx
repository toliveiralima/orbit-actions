import { useRef, useState } from "react";
import { assignEntry, searchLibrary } from "../core/actionLibrary";
import type { RingActionConfig } from "../core/types";

export function ActionLibrary({slot, position, apply}: {
  slot: RingActionConfig;
  position: number;
  apply: (next: RingActionConfig) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [selected, select] = useState("");
  const matches = searchLibrary(query);
  const choice = matches.find(entry => entry[1] === selected);
  return <>
    <button type="button" disabled={slot.locked} className="btn btn--secondary" onClick={() => {
      setQuery("");
      select("");
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus();
    }}>Escolher ação pronta</button>
    <dialog ref={dialog} aria-labelledby="library-title" onKeyDown={e => e.stopPropagation()}
      style={{margin: "auto", width: "min(480px, 90vw)", maxHeight: "90vh", padding: 22,
        background: "#17171c", color: "#fafafa", border: "1px solid #575762", borderRadius: 16}}>
      <div className="form-stack">
        <h2 id="library-title" className="panel-title">Ações prontas · Posição {position}</h2>
        <input className="input" type="search" aria-label="Buscar ação ou atalho"
          placeholder="Buscar por print, aba, colar, Ctrl+Z…" value={query}
          onChange={e => { setQuery(e.target.value); select(""); }} />
        <div role="status">{matches.length ? matches.length + " ações" : "Nenhuma ação encontrada. Tente outra palavra."}</div>
        <div key={query} style={{maxHeight: "34vh", overflowY: "auto", padding: 4}}>
          {matches.map(([label, target, group]) =>
            <label key={target} style={{display: "flex", gap: 10, alignItems: "center", padding: 10,
              cursor: "pointer", borderRadius: 8, background: selected === target ? "#423b58" : "transparent"}}>
              <input type="radio" name="preset" value={target} checked={selected === target}
                onChange={() => select(target)} />
              <span style={{flex: 1}}>{label}</span>
              <small>{group} {target.includes("+") ? "· " + target : ""}</small>
            </label>)}
        </div>
        <p aria-live="polite">{choice ? slot.label + " → " + choice[0] : "Atual · " + slot.label}</p>
        <small>Atalhos dependem do aplicativo e do idioma. Win+V requer o histórico do Windows.</small>
        <div style={{display: "flex", justifyContent: "end", gap: 8}}>
          <button type="button" className="btn btn--ghost" onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="button" className="btn btn--primary" disabled={!choice} onClick={() => {
            if (!choice) return;
            apply(assignEntry(slot, choice));
            dialog.current?.close();
          }}>{slot.type === "empty" ? "Adicionar" : "Substituir ação"}</button>
        </div>
      </div>
    </dialog>
  </>;
}
