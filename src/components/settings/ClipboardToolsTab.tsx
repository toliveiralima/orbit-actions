import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyTextTransform,
  countTextStats,
  diffTextLines,
  evaluateSafeMath,
  evaluateUnitConversion,
  formatJsonTool,
  generateUuidV4,
  hexToRgb,
  type TextTransformKind,
} from "../../core/safeCalc";
import type { ClipboardSnippet, OrbitWorkspaceState } from "../../core/workspaceStore";
import { useLanguage } from "../../locales/LanguageContext";

type QuickToolTab = "calc" | "units" | "json" | "uuid" | "timestamp" | "diff" | "color" | "timer";

interface ClipboardToolsTabProps {
  workspace: OrbitWorkspaceState;
  onUpdateWorkspace: (next: OrbitWorkspaceState, notice?: string) => void;
}

export function ClipboardToolsTab({ workspace, onUpdateWorkspace }: ClipboardToolsTabProps) {
  const { language, l } = useLanguage();
  const [clipSearch, setClipSearch] = useState("");
  const [newSnipTitle, setNewSnipTitle] = useState("");
  const [newSnipContent, setNewSnipContent] = useState("");
  const [textWorkbench, setTextWorkbench] = useState(
    "Saturnus Actio   — produtividade   local-first.\n\nSaturnus Actio   — produtividade   local-first.\nAtalhos rápidos no Windows.",
  );
  const [clipNotice, setClipNotice] = useState<string | null>(null);

  const [toolTab, setToolTab] = useState<QuickToolTab>("calc");
  const [calcExpr, setCalcExpr] = useState("(1920 - 380) / 2");
  const [unitExpr, setUnitExpr] = useState("10 km em mi");
  const [jsonInput, setJsonInput] = useState(
    '{"produto":"Saturnus Actio","custo":0,"offline":true}',
  );
  const [uuidValue, setUuidValue] = useState(() => generateUuidV4());
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [diffLeft, setDiffLeft] = useState("Tema: Lunar\nAtraso: 240 ms\nAnel: 380 px");
  const [diffRight, setDiffRight] = useState("Tema: Lunar\nAtraso: 200 ms\nAnel: 380 px");
  const [hexColor, setHexColor] = useState("#8B5CF6");
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    timerRef.current = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  const textStats = useMemo(() => countTextStats(textWorkbench), [textWorkbench]);
  const calcRes = useMemo(() => evaluateSafeMath(calcExpr), [calcExpr]);
  const unitRes = useMemo(() => evaluateUnitConversion(unitExpr), [unitExpr]);
  const jsonRes = useMemo(() => formatJsonTool(jsonInput), [jsonInput]);
  const rgbRes = useMemo(() => hexToRgb(hexColor), [hexColor]);
  const diffLines = useMemo(() => diffTextLines(diffLeft, diffRight), [diffLeft, diffRight]);

  const filteredSnippets = useMemo(() => {
    const q = clipSearch.trim().toLowerCase();
    return workspace.clipboardSnippets.filter(
      (s) => !q || s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q),
    );
  }, [workspace.clipboardSnippets, clipSearch]);

  const parsedTsDate = useMemo(() => {
    const num = Number(tsInput.trim());
    if (!Number.isFinite(num)) return l("Timestamp inválido", "Invalid timestamp");
    const ms = Math.abs(num) > 1e12 ? num : num * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime())
      ? l("Data inválida", "Invalid date")
      : d.toLocaleString(language);
  }, [tsInput, language, l]);

  const notifyClip = (msg: string) => {
    setClipNotice(msg);
    window.setTimeout(() => setClipNotice(null), 2800);
  };

  const handleCopySnippet = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    if (workspace.privacy.saveClipboardHistory && !workspace.clipboardHistoryPaused) {
      const item: ClipboardSnippet = {
        id: `hist-${Date.now()}`,
        title: label,
        content: text,
        kind: /^https?:\/\//i.test(text) ? "link" : "text",
        pinned: false,
        updatedAt: new Date().toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit" }),
      };
      onUpdateWorkspace({
        ...workspace,
        clipboardHistory: [item, ...workspace.clipboardHistory].slice(0, 30),
      });
    }
    notifyClip(
      l(`"${label}" copiado como texto puro.`, `"${label}" copied as plain text.`),
    );
  };

  return (
    <div className="form-stack">
      {clipNotice && (
        <div className="notice notice--success" role="status">
          <span className="notice-title">{clipNotice}</span>
        </div>
      )}

      <div className="split-grid">
        <section
          className="panel form-stack"
          aria-label={l("Área de transferência e trechos fixados", "Clipboard and pinned snippets")}
        >
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">{l("Área de transferência", "Clipboard")}</h2>
              <p className="panel-desc">
                {l("Integração com ", "Works alongside Windows ")}
                <span className="orbit-kbd">Win + V</span>
                {l(
                  " no Windows + trechos favoritos e histórico local opcional.",
                  " plus pinned snippets and opt-in local history.",
                )}
              </p>
            </div>
          </div>

          <input
            id="clipboard-tools-tab-field-1"
            type="search"
            className="input"
            aria-label={l("Buscar nos trechos fixados", "Search pinned snippets")}
            placeholder={l("Buscar nos trechos fixados...", "Search pinned snippets...")}
            value={clipSearch}
            onChange={(e) => setClipSearch(e.target.value)}
          />

          <div className="item-list">
            {filteredSnippets.map((snip) => (
              <div key={snip.id} className="item-row">
                <div className="item-row-copy" style={{ flex: 1 }}>
                  <span className="item-row-title">
                    {snip.pinned ? "📌 " : ""}
                    {snip.title}
                  </span>
                  <span className="item-row-sub">{snip.content}</span>
                </div>
                <div className="item-row-actions">
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => handleCopySnippet(snip.content, snip.title)}
                  >
                    {l("Colar como texto", "Copy plain text")}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() =>
                      onUpdateWorkspace({
                        ...workspace,
                        clipboardSnippets: workspace.clipboardSnippets.map((s) =>
                          s.id === snip.id ? { ...s, pinned: !s.pinned } : s,
                        ),
                      })
                    }
                  >
                    {snip.pinned ? l("Desafixar", "Unpin") : l("Fixar", "Pin")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <hr className="hairline-divider" style={{ margin: "4px 0" }} />

          <div className="field-row">
            <input
              id="clipboard-tools-tab-field-2"
              className="input"
              placeholder={l("Título do trecho...", "Snippet title...")}
              value={newSnipTitle}
              onChange={(e) => setNewSnipTitle(e.target.value)}
            />
            <input
              id="clipboard-tools-tab-field-3"
              className="input"
              placeholder={l("Conteúdo para reutilizar...", "Reusable content...")}
              value={newSnipContent}
              onChange={(e) => setNewSnipContent(e.target.value)}
            />
          </div>
          <div className="ring-stage-actions">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                if (!newSnipTitle.trim() || !newSnipContent.trim()) return;
                const created: ClipboardSnippet = {
                  id: `snip-${Date.now()}`,
                  title: newSnipTitle.trim(),
                  content: newSnipContent.trim(),
                  kind: /^https?:\/\//i.test(newSnipContent.trim()) ? "link" : "text",
                  pinned: true,
                  updatedAt: l("Agora", "Just now"),
                };
                onUpdateWorkspace(
                  {
                    ...workspace,
                    clipboardSnippets: [created, ...workspace.clipboardSnippets],
                  },
                  l("Trecho salvo localmente.", "Snippet saved locally."),
                );
                setNewSnipTitle("");
                setNewSnipContent("");
              }}
            >
              {l("+ Salvar trecho favorito", "+ Save pinned snippet")}
            </button>
            <span className="field-hint">
              {l("Histórico local:", "Local history:")}{" "}
              {workspace.privacy.saveClipboardHistory
                ? l("Ativo (opt-in)", "Active (opt-in)")
                : l("Desligado", "Off")}
            </span>
          </div>
        </section>

        <section
          className="panel form-stack"
          aria-label={l("Transformações rápidas de texto", "Offline text transforms")}
        >
          <div className="panel-header" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="panel-title">
                {l("Transformações de texto offline", "Offline text transforms")}
              </h2>
              <div className="meta-inline mono-tabular">
                <span>{textStats.chars} chars</span>
                <span aria-hidden="true">·</span>
                <span>
                  {textStats.words} {l("palavras", "words")}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {textStats.lines} {l("linhas", "lines")}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                handleCopySnippet(textWorkbench, l("Texto transformado", "Transformed text"))
              }
            >
              {l("Copiar resultado", "Copy result")}
            </button>
          </div>

          <textarea
            id="clipboard-tools-tab-field-4"
            aria-label={l("Área de transformação de texto", "Text transformation area")}
            className="textarea"
            style={{ minHeight: 130 }}
            value={textWorkbench}
            onChange={(e) => setTextWorkbench(e.target.value)}
          />

          <div className="ring-reorder-group">
            {(
              [
                ["uppercase", l("MAIÚSCULAS", "UPPERCASE")],
                ["lowercase", l("minúsculas", "lowercase")],
                ["title-case", l("Título", "Title Case")],
                ["remove-extra-spaces", l("Remover espaços extras", "Clean extra spaces")],
                ["remove-empty-lines", l("Remover linhas vazias", "Remove empty lines")],
                ["dedupe-lines", l("Remover duplicadas", "Deduplicate lines")],
                ["sort-lines", l("Ordenar linhas", "Sort lines")],
                ["insert-datetime", l("Inserir data/hora", "Insert date/time")],
              ] as readonly [TextTransformKind, string][]
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                className="btn btn--sm"
                onClick={() => setTextWorkbench((prev) => applyTextTransform(prev, kind))}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>

      <section
        className="panel form-stack"
        aria-label={l("Ferramentas rápidas de produtividade", "Quick productivity tools")}
      >
        <div className="panel-header" style={{ marginBottom: 4 }}>
          <div>
            <h2 className="panel-title">
              {l("Ferramentas rápidas (100% offline)", "Quick tools (100% offline)")}
            </h2>
            <p className="panel-desc">
              {l(
                "Utilitários leves sem dependências externas e sem uso de eval.",
                "Lightweight utilities with zero external dependencies and no eval.",
              )}
            </p>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label={l("Escolher ferramenta rápida", "Choose quick tool")}
          >
            {(
              [
                ["calc", l("Calculadora", "Calculator")],
                ["units", l("Unidades", "Units")],
                ["json", "JSON"],
                ["uuid", "UUID"],
                ["timestamp", "Timestamp"],
                ["diff", "Diff"],
                ["color", "HEX/RGB"],
                ["timer", "Timer"],
              ] as readonly [QuickToolTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="segmented-btn"
                aria-pressed={toolTab === id}
                onClick={() => setToolTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {toolTab === "calc" && (
          <div className="field-row">
            <input
              id="clipboard-tools-tab-field-5"
              className="input input--mono"
              aria-label={l("Expressão matemática", "Math expression")}
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
            />
            <div className="notice">
              <span className="notice-title mono-tabular">
                {calcRes.ok ? `= ${calcRes.formatted}` : calcRes.error}
              </span>
            </div>
          </div>
        )}

        {toolTab === "units" && (
          <div className="field-row">
            <input
              id="clipboard-tools-tab-field-6"
              className="input"
              aria-label={l("Conversão de unidade", "Unit conversion")}
              value={unitExpr}
              onChange={(e) => setUnitExpr(e.target.value)}
              placeholder={l(
                "Ex.: 25 c em f, 512 mb em gb, 32 px em rem",
                "e.g. 25 c to f, 512 mb to gb, 32 px to rem",
              )}
            />
            <div className="notice">
              <span className="notice-title mono-tabular">
                {unitRes
                  ? `${unitRes.inputValue} ${unitRes.fromUnit} = ${unitRes.formatted}`
                  : l(
                      "Use formato: 10 km em mi, 25 c em f, 512 mb em gb",
                      "Format: 10 km to mi, 25 c to f, 512 mb to gb",
                    )}
              </span>
            </div>
          </div>
        )}

        {toolTab === "json" && (
          <div className="field-row">
            <textarea
              id="clipboard-tools-tab-field-7"
              className="textarea textarea--mono"
              aria-label={l("JSON de entrada", "Input JSON")}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
            />
            <pre
              className="prompt-output-box mono-tabular"
              style={{ minHeight: 92, margin: 0, fontSize: 12 }}
            >
              {jsonRes.ok ? jsonRes.output : `${l("Erro", "Error")}: ${jsonRes.error}`}
            </pre>
          </div>
        )}

        {toolTab === "uuid" && (
          <div className="ring-reorder-group">
            <code className="orbit-kbd" style={{ fontSize: 14, padding: "8px 12px" }}>
              {uuidValue}
            </code>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setUuidValue(generateUuidV4())}
            >
              {l("Gerar novo UUID v4", "Generate new UUID v4")}
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => handleCopySnippet(uuidValue, "UUID v4")}
            >
              {l("Copiar", "Copy")}
            </button>
          </div>
        )}

        {toolTab === "timestamp" && (
          <div className="field-row">
            <input
              id="clipboard-tools-tab-field-8"
              className="input input--mono"
              aria-label="Unix timestamp"
              value={tsInput}
              onChange={(e) => setTsInput(e.target.value)}
            />
            <div className="notice">
              <span className="notice-title mono-tabular">{parsedTsDate}</span>
            </div>
          </div>
        )}

        {toolTab === "diff" && (
          <div className="form-stack">
            <div className="field-row">
              <textarea
                id="clipboard-tools-tab-field-9"
                className="textarea textarea--mono"
                aria-label={l("Texto A", "Text A")}
                value={diffLeft}
                onChange={(e) => setDiffLeft(e.target.value)}
              />
              <textarea
                id="clipboard-tools-tab-field-10"
                className="textarea textarea--mono"
                aria-label={l("Texto B", "Text B")}
                value={diffRight}
                onChange={(e) => setDiffRight(e.target.value)}
              />
            </div>
            <div className="notice mono-tabular" style={{ fontSize: 12 }}>
              {diffLines.map((line, idx) => (
                <span
                  key={idx}
                  style={{
                    color:
                      line.type === "added"
                        ? "var(--orbit-success)"
                        : line.type === "removed"
                          ? "var(--orbit-error)"
                          : "var(--orbit-secondary)",
                  }}
                >
                  {line.type === "added" ? "+ " : line.type === "removed" ? "- " : "  "}
                  {line.text}
                </span>
              ))}
            </div>
          </div>
        )}

        {toolTab === "color" && (
          <div className="ring-reorder-group">
            <input
              id="clipboard-tools-tab-field-11"
              type="color"
              aria-label={l("Seletor visual de cor", "Color picker")}
              value={rgbRes ? hexColor : "#8B5CF6"}
              onChange={(e) => setHexColor(e.target.value.toUpperCase())}
              style={{
                width: 42,
                height: 38,
                border: 0,
                background: "transparent",
                cursor: "pointer",
              }}
            />
            <input
              id="clipboard-tools-tab-field-12"
              className="input input--mono"
              style={{ width: 140 }}
              value={hexColor}
              onChange={(e) => setHexColor(e.target.value)}
            />
            <span className="orbit-kbd" style={{ fontSize: 13 }}>
              {rgbRes ? rgbRes.rgbString : l("HEX inválido (#RRGGBB)", "Invalid HEX (#RRGGBB)")}
            </span>
          </div>
        )}

        {toolTab === "timer" && (
          <div className="ring-reorder-group">
            <span className="mono-tabular" style={{ fontSize: 22, fontWeight: 700 }}>
              {String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:
              {String(timerSeconds % 60).padStart(2, "0")}
            </span>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => setTimerRunning((r) => !r)}
            >
              {timerRunning ? l("Pausar", "Pause") : l("Iniciar", "Start")}
            </button>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(300);
              }}
            >
              5 min
            </button>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(1500);
              }}
            >
              {l("25 min (Foco)", "25 min (Focus)")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
