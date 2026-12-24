export type OrbitActionId =
  | "copy"
  | "search"
  | "capture"
  | "new-note"
  | "paste"
  | "folder"
  | "undo"
  | "open-link";

export interface OrbitAction {
  id: OrbitActionId;
  label: string;
  hint: string;
  angleDeg: number;
}

/**
 * Eight fixed orbital positions (45-degree sectors, clockwise from 12 o'clock)
 * arranged in ergonomic opposite pairs and functional arcs to preserve spatial
 * muscle memory. Never reorder automatically.
 */
export const DEFAULT_ACTIONS: readonly OrbitAction[] = [
  { id: "copy", label: "Copiar", hint: "Ctrl + C na seleção", angleDeg: -90 },
  { id: "search", label: "Buscar", hint: "Localizar na janela", angleDeg: -45 },
  { id: "capture", label: "Capturar", hint: "Recorte de tela", angleDeg: 0 },
  { id: "new-note", label: "Nova nota", hint: "Bloco de Notas", angleDeg: 45 },
  { id: "paste", label: "Colar", hint: "Ctrl + V no local", angleDeg: 90 },
  { id: "folder", label: "Pasta", hint: "Abrir Downloads", angleDeg: 135 },
  { id: "undo", label: "Desfazer", hint: "Ctrl + Z na janela", angleDeg: 180 },
  { id: "open-link", label: "Abrir link", hint: "URL copiada ou Web", angleDeg: 225 },
];

const DEFAULT_LABEL_EN_US: Readonly<Record<string, string>> = {
  Copiar: "Copy",
  Buscar: "Search",
  Capturar: "Capture",
  "Nova nota": "New note",
  Colar: "Paste",
  Pasta: "Folder",
  Desfazer: "Undo",
  "Abrir link": "Open link",
};

const DEFAULT_HINT_EN_US: Readonly<Record<string, string>> = {
  "Ctrl + C na seleção": "Ctrl + C on selection",
  "Localizar na janela": "Find in active window",
  "Recorte de tela": "Screen snip",
  "Bloco de Notas": "Notepad",
  "Ctrl + V no local": "Ctrl + V at cursor",
  "Abrir Downloads": "Open Downloads",
  "Ctrl + Z na janela": "Ctrl + Z in window",
  "URL copiada ou Web": "Copied URL or Web",
};

/**
 * Display-only localization for unmodified default ring slots.
 * Never mutates persisted OrbitConfigV1 data or user-customized labels.
 */
export function getLocalizedDefaultActionText(
  label: string,
  hint: string,
  language: "pt-BR" | "en-US",
): { label: string; hint: string } {
  if (language !== "en-US") {
    return { label, hint };
  }
  return {
    label: DEFAULT_LABEL_EN_US[label] ?? label,
    hint: DEFAULT_HINT_EN_US[hint] ?? hint,
  };
}

