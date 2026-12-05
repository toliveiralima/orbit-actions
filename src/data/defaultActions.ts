export type OrbitActionId =
  | "copy"
  | "open-link"
  | "capture"
  | "new-note"
  | "folder"
  | "paste"
  | "search"
  | "undo";

export interface OrbitAction {
  id: OrbitActionId;
  label: string;
  hint: string;
  angleDeg: number;
}

/**
 * Eight fixed orbital positions (45-degree sectors, clockwise from 12 o'clock)
 * to preserve spatial muscle memory. Never reorder automatically.
 */
export const DEFAULT_ACTIONS: readonly OrbitAction[] = [
  { id: "copy", label: "Copiar", hint: "Atalho rápido", angleDeg: -90 },
  { id: "open-link", label: "Abrir link", hint: "Pronta para executar", angleDeg: -45 },
  { id: "capture", label: "Capturar", hint: "Recorte de tela", angleDeg: 0 },
  { id: "new-note", label: "Nova nota", hint: "Anotação rápida", angleDeg: 45 },
  { id: "folder", label: "Pasta", hint: "Abrir diretório", angleDeg: 90 },
  { id: "paste", label: "Colar", hint: "Área de transferência", angleDeg: 135 },
  { id: "search", label: "Buscar", hint: "Pesquisa rápida", angleDeg: 180 },
  { id: "undo", label: "Desfazer", hint: "Reverter última ação", angleDeg: 225 },
];
