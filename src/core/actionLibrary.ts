import type { ActionIconId, RingActionConfig } from "./types";

type Entry = readonly [string, string, string, ActionIconId, string];
export const library: readonly Entry[] = [
  ["Capturar região", "snipping-tool", "Windows", "camera", "print recorte tela screenshot"],
  ["Histórico de cópia", "Win+V", "Windows", "bookmark", "clipboard área de transferência colar"],
  ["Explorador", "file-explorer", "Windows", "file", "arquivos pastas"],
  ["Calculadora", "calculator", "Windows", "bolt", "contas calcular"],
  ["Bloco de notas", "notepad", "Windows", "file", "texto"],
  ["Gerenciador de tarefas", "task-manager", "Windows", "settings", "processos desempenho"],
  ["Configurações", "Win+I", "Windows", "settings", "ajustes"],
  ["Área de trabalho", "Win+D", "Windows", "window", "desktop minimizar mostrar"],
  ["Visão de tarefas", "Win+Tab", "Windows", "window", "janelas alternar"],
  ["Copiar", "Ctrl+C", "Edição", "keyboard", "copy"],
  ["Colar", "Ctrl+V", "Edição", "keyboard", "paste"],
  ["Colar como texto", "Ctrl+Shift+V", "Edição", "keyboard", "sem formatação simples paste"],
  ["Desfazer", "Ctrl+Z", "Edição", "keyboard", "undo"],
  ["Selecionar tudo", "Ctrl+A", "Edição", "keyboard", "seleção"],
  ["Localizar", "Ctrl+F", "Edição", "keyboard", "pesquisa buscar"],
  ["Salvar", "Ctrl+S", "Edição", "file", "gravar"],
  ["Nova aba", "Ctrl+T", "Navegador", "globe", "guia abrir"],
  ["Reabrir aba", "Ctrl+Shift+T", "Navegador", "globe", "restaurar fechada recuperar guia"],
  ["Próxima aba", "Ctrl+Tab", "Navegador", "globe", "guia alternar"],
  ["Aba anterior", "Ctrl+Shift+Tab", "Navegador", "globe", "guia voltar"],
  ["Barra de endereço", "Ctrl+L", "Navegador", "globe", "url link"],
  ["Downloads", "Ctrl+J", "Navegador", "download", "baixados"],
  ["Restaurar zoom", "Ctrl+0", "Navegador", "window", "100% tamanho"],
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function searchLibrary(query: string) {
  const words = normalize(query.trim()).split(/\s+/);
  return library.filter(entry => {
    const description = normalize(entry.join(" "));
    return words.every(word => description.includes(word));
  });
}

export function assignEntry(slot: RingActionConfig, [label, target, group, icon]: Entry): RingActionConfig {
  if (slot.locked) return slot;
  const shortcut = target.includes("+");
  return {
    id: slot.id, label, icon, target, enabled: true, parameters: "",
    type: shortcut ? "keyboard-shortcut" : "system-tool",
    hint: shortcut ? target : group,
    restoreFocus: shortcut, requireConfirmation: slot.requireConfirmation,
  };
}
