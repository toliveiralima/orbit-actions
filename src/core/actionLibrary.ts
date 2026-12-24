import type { ActionIconId, RingActionConfig } from "./types";

export type Entry = readonly [string, string, string, ActionIconId, string];

export const library: readonly Entry[] = [
  ["Capturar região", "snipping-tool", "Windows", "camera", "print recorte tela screenshot captura"],
  ["Histórico de cópia", "Win+V", "Windows", "bookmark", "clipboard área de transferência colar historico"],
  ["Explorador", "file-explorer", "Windows", "file", "arquivos pastas explorer"],
  ["Calculadora", "calculator", "Windows", "bolt", "contas calcular matematica"],
  ["Bloco de notas", "notepad", "Windows", "file", "texto nota rascunho"],
  ["Gerenciador de tarefas", "task-manager", "Windows", "settings", "processos desempenho cpu ram"],
  ["Configurações", "Win+I", "Windows", "settings", "ajustes sistema windows"],
  ["Área de trabalho", "Win+D", "Windows", "window", "desktop minimizar mostrar"],
  ["Visão de tarefas", "Win+Tab", "Windows", "window", "janelas alternar"],
  ["Copiar", "Ctrl+C", "Edição", "keyboard", "copy duplicar"],
  ["Colar", "Ctrl+V", "Edição", "keyboard", "paste"],
  ["Colar como texto", "Ctrl+Shift+V", "Edição", "keyboard", "sem formatação simples paste texto puro"],
  ["Desfazer", "Ctrl+Z", "Edição", "keyboard", "undo voltar"],
  ["Refazer", "Ctrl+Y", "Edição", "keyboard", "redo avancar"],
  ["Selecionar tudo", "Ctrl+A", "Edição", "keyboard", "seleção tudo"],
  ["Localizar", "Ctrl+F", "Edição", "keyboard", "pesquisa buscar encontrar"],
  ["Salvar", "Ctrl+S", "Edição", "file", "gravar"],
  ["Nova aba", "Ctrl+T", "Navegador", "globe", "guia abrir"],
  ["Reabrir aba", "Ctrl+Shift+T", "Navegador", "globe", "restaurar fechada recuperar guia"],
  ["Próxima aba", "Ctrl+Tab", "Navegador", "globe", "guia alternar"],
  ["Aba anterior", "Ctrl+Shift+Tab", "Navegador", "globe", "guia voltar"],
  ["Barra de endereço", "Ctrl+L", "Navegador", "globe", "url link"],
  ["Downloads", "Ctrl+J", "Navegador", "download", "baixados"],
  ["Restaurar zoom", "Ctrl+0", "Navegador", "window", "100% tamanho"],
  ["Fixar janela no topo", "Win+Ctrl+T", "Janelas", "window", "always on top pin fixar"],
  ["Encaixar à esquerda", "Win+Left", "Janelas", "window", "snap dividir tela organizar"],
  ["Encaixar à direita", "Win+Right", "Janelas", "window", "snap dividir tela organizar"],
  ["Silenciar áudio", "Ctrl+Alt+M", "Áudio", "volume", "mudo mute som volume microfone"],
  ["Avançar página", "Alt+Right", "Navegação", "globe", "forward proximo"],
  ["Voltar página", "Alt+Left", "Navegação", "undo", "back anterior"],
  ["Saturnus Quick", "Ctrl+K", "Orbit", "search", "saturnus quick orbit search paleta comandos busca rapida"],
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * Computes bounded Levenshtein distance for moderate typo tolerance (<= 1 edit for words >= 4 chars).
 */
function isFuzzyWordMatch(queryWord: string, haystackWords: string[]): boolean {
  if (queryWord.length < 4 || queryWord.includes("+")) return false;
  for (const candidate of haystackWords) {
    if (candidate.includes("+")) continue;
    if (Math.abs(candidate.length - queryWord.length) > 1) continue;
    let mismatches = 0;
    let i = 0;
    let j = 0;
    while (i < queryWord.length && j < candidate.length) {
      if (queryWord[i] === candidate[j]) {
        i += 1;
        j += 1;
      } else {
        mismatches += 1;
        if (mismatches > 1) break;
        if (queryWord.length > candidate.length) i += 1;
        else if (candidate.length > queryWord.length) j += 1;
        else {
          i += 1;
          j += 1;
        }
      }
    }
    mismatches += queryWord.length - i + (candidate.length - j);
    if (mismatches <= 1) return true;
  }
  return false;
}

export function searchLibrary(query: string): Entry[] {
  const cleaned = normalize(query.trim());
  if (!cleaned) return [...library];
  const words = cleaned.split(/\s+/).filter(Boolean);
  const exact: Entry[] = [];
  const fuzzy: Entry[] = [];
  for (const entry of library) {
    const description = normalize(entry.join(" "));
    if (words.every((word) => description.includes(word))) {
      exact.push(entry);
      continue;
    }
    const haystackWords = description.split(/[^a-z0-9+]+/).filter(Boolean);
    if (
      words.every((word) => description.includes(word) || isFuzzyWordMatch(word, haystackWords))
    ) {
      fuzzy.push(entry);
    }
  }
  return [...exact, ...fuzzy];
}

export function assignEntry(slot: RingActionConfig, [label, target, group, icon]: Entry): RingActionConfig {
  if (slot.locked) return slot;
  const shortcut = target.includes("+");
  return {
    id: slot.id,
    label,
    icon,
    target,
    enabled: true,
    parameters: "",
    type: shortcut ? "keyboard-shortcut" : "system-tool",
    hint: shortcut ? target : group,
    restoreFocus: shortcut,
    requireConfirmation: slot.requireConfirmation,
  };
}
