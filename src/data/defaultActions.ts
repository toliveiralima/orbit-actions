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
