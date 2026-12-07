import type {
  ActionType,
  ActionValidationResult,
  RingActionConfig,
  ShortcutConflictInfo,
  ValidationIssue,
} from "./types";

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const WINDOWS_PATH_REGEX = /^([a-zA-Z]:[\\/]|\\\\[^\\/]+[\\/][^\\/]+|%[A-Za-z0-9_()]+%[\\/]?)/;
const UNIX_OR_HOME_PATH_REGEX = /^(~\/|\/)/;
const SHELL_META_REGEX = /[|&;<>`$^]/;
const BLOCKED_SHELL_EXECUTABLES = new Set([
  "cmd",
  "cmd.exe",
  "powershell",
  "powershell.exe",
  "pwsh",
  "pwsh.exe",
  "wscript",
  "wscript.exe",
  "cscript",
  "cscript.exe",
  "mshta",
  "mshta.exe",
]);

const MODIFIER_ORDER = ["Ctrl", "Alt", "Shift", "Win"] as const;

const KNOWN_WINDOWS_CONFLICTS: Record<string, { severity: "warning" | "high"; reason: string; suggestion: string }> = {
  "Alt+Space": {
    severity: "high",
    reason: "Alt + Espaço abre o menu da janela ativa no Windows.",
    suggestion: "Use Ctrl + Alt + Espaço (padrão recomendado).",
  },
  "Alt+F4": {
    severity: "high",
    reason: "Alt + F4 fecha o aplicativo em foco no Windows.",
    suggestion: "Escolha uma combinação com Ctrl + Alt.",
  },
  "Ctrl+Alt+Delete": {
    severity: "high",
    reason: "Reservado pelo sistema operacional Windows.",
    suggestion: "Escolha outro atalho global.",
  },
  "Ctrl+Shift+Escape": {
    severity: "high",
    reason: "Abre o Gerenciador de Tarefas do Windows.",
    suggestion: "Use uma tecla diferente de Esc.",
  },
  "Win+L": {
    severity: "high",
    reason: "Bloqueia a sessão do Windows.",
    suggestion: "Evite combinações reservadas com a tecla Win.",
  },
  "Win+S": {
    severity: "warning",
    reason: "Abre a Pesquisa do Windows.",
    suggestion: "Prefira Ctrl + Alt com uma letra ou Espaço.",
  },
  "Ctrl+C": {
    severity: "high",
    reason: "Atalho fundamental de cópia em quase todos os aplicativos.",
    suggestion: "Adicione Alt ou Shift para evitar conflitos.",
  },
  "Ctrl+V": {
    severity: "high",
    reason: "Atalho fundamental de colagem em quase todos os aplicativos.",
    suggestion: "Adicione Alt ou Shift para evitar conflitos.",
  },
  "Ctrl+Z": {
    severity: "high",
    reason: "Atalho fundamental de desfazer.",
    suggestion: "Adicione Alt ou Shift para evitar conflitos.",
  },
};

export function isValidSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return false;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("clipboard")) {
    return true;
  }

  let candidate = trimmed;
  if (lower.startsWith("www.")) {
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    return parsed.hostname.length > 0 && !parsed.hostname.includes(" ");
  } catch {
    return false;
  }
}

export function validateActionConfig(action: RingActionConfig): ActionValidationResult {
  const issues: ValidationIssue[] = [];

  if (action.type === "empty") {
    return { valid: true, issues: [] };
  }

  const label = action.label.trim();
  if (!label) {
    issues.push({
      field: "label",
      message: "O nome da ação é obrigatório.",
      suggestion: "Informe um rótulo curto (ex.: Copiar, Abrir projeto).",
    });
  } else if (label.length > 22) {
    issues.push({
      field: "label",
      message: "O nome ultrapassa 22 caracteres e pode ser truncado no anel.",
      suggestion: "Use 1 ou 2 palavras curtas para leitura rápida.",
    });
  }

  const target = action.target.trim();

  switch (action.type) {
    case "open-url": {
      if (!target) {
        issues.push({
          field: "target",
          message: "Informe uma URL válida ou 'clipboard' para abrir links copiados.",
          suggestion: "Exemplo: https://github.com/toliveiralima/orbit-actions",
        });
      } else if (!isValidSafeHttpUrl(target)) {
        issues.push({
          field: "target",
          message: "Apenas endereços http://, https://, www. ou 'clipboard' são permitidos.",
          suggestion: "Protocolos como javascript: ou file:// são bloqueados por segurança.",
        });
      }
      break;
    }

    case "keyboard-shortcut": {
      if (!target) {
        issues.push({
          field: "target",
          message: "Informe o atalho de teclado a ser enviado.",
          suggestion: "Exemplo: Ctrl+C, Ctrl+Shift+S ou Alt+Tab.",
        });
      } else if (CONTROL_CHAR_REGEX.test(target) || target.length > 40) {
        issues.push({
          field: "target",
          message: "Formato de atalho inválido.",
          suggestion: "Combine modificadores (Ctrl, Alt, Shift) com uma tecla principal.",
        });
      }
      break;
    }

    case "system-tool": {
      if (!target) {
        issues.push({
          field: "target",
          message: "Selecione uma ferramenta do sistema.",
          suggestion: "Escolha Bloco de Notas, Ferramenta de Captura ou Explorador.",
        });
      }
      break;
    }

    case "open-directory": {
      if (!target) {
        issues.push({
          field: "target",
          message: "Informe o caminho da pasta a ser aberta.",
          suggestion: "Exemplo: %USERPROFILE%\\Downloads ou C:\\Projetos.",
        });
      } else if (
        CONTROL_CHAR_REGEX.test(target) ||
        (!WINDOWS_PATH_REGEX.test(target) && !UNIX_OR_HOME_PATH_REGEX.test(target))
      ) {
        issues.push({
          field: "target",
          message: "Caminho de diretório fora do formato esperado.",
          suggestion: "Use um caminho absoluto (ex.: C:\\Pasta ou %USERPROFILE%\\Documentos).",
        });
      }
      break;
    }

    case "custom-command": {
      const cleanedTarget = target.trim().replace(/^"+|"+$/g, "").trim();
      const baseName = cleanedTarget.split(/[\\/]/).pop()?.toLowerCase() ?? "";
      if (!cleanedTarget) {
        issues.push({
          field: "target",
          message: "Informe o executável ou comando permitido.",
          suggestion: "Defina apenas o caminho do executável e separe argumentos no campo abaixo.",
        });
      } else if (CONTROL_CHAR_REGEX.test(cleanedTarget) || cleanedTarget.length > 260) {
        issues.push({
          field: "target",
          message: "O comando contém caracteres de controle ou excede 260 caracteres.",
          suggestion: "Remova quebras de linha ou encurte o caminho do executável.",
        });
      } else if (SHELL_META_REGEX.test(cleanedTarget)) {
        issues.push({
          field: "target",
          message: "Operadores de encadeamento de shell (|, &, ;, >, <, `, $, ^) não são permitidos.",
          suggestion: "Informe apenas o binário principal sem encadeamento de shell.",
        });
      } else if (BLOCKED_SHELL_EXECUTABLES.has(baseName)) {
        issues.push({
          field: "target",
          message:
            "Interpretadores de shell (cmd, powershell, pwsh, wscript, cscript, mshta) são bloqueados por segurança.",
          suggestion: "Aponte diretamente para o aplicativo ou utilitário desejado.",
        });
      }

      const params = action.parameters.trim();
      if (params && (CONTROL_CHAR_REGEX.test(params) || SHELL_META_REGEX.test(params))) {
        issues.push({
          field: "parameters",
          message: "Parâmetros contêm caracteres de controle ou operadores de shell bloqueados.",
          suggestion: "Informe apenas argumentos diretos sem |, &, ;, >, <, `, $ ou ^.",
        });
      }
      break;
    }

    case "global-search": {
      if (!target) {
        issues.push({
          field: "target",
          message: "Defina o escopo de pesquisa.",
          suggestion: "Exemplo: Janela ativa (Ctrl+F) ou Pesquisa do Windows.",
        });
      }
      break;
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function normalizeShortcutKeyName(key: string): string | null {
  if (!key) return null;
  if (key === " " || key === "Spacebar" || key === "Space") return "Space";
  if (key === "ContextMenu" || key === "Menu") return "Menu";
  if (key === "Escape") return "Escape";
  if (key === "Enter") return "Enter";
  if (key === "Tab") return "Tab";
  if (key === "Backspace") return "Backspace";
  if (key === "Delete") return "Delete";
  if (key.startsWith("Arrow")) return key.replace("Arrow", "");
  if (/^F([1-9]|1[0-2])$/i.test(key)) return key.toUpperCase();
  if (key.length === 1 && /^[a-z0-9]$/i.test(key)) return key.toUpperCase();
  return null;
}

export function buildShortcutString(
  modifiers: { ctrl: boolean; alt: boolean; shift: boolean; meta: boolean },
  key: string,
): string | null {
  const normalizedKey = normalizeShortcutKeyName(key);
  if (!normalizedKey) return null;

  const parts: string[] = [];
  if (modifiers.ctrl) parts.push("Ctrl");
  if (modifiers.alt) parts.push("Alt");
  if (modifiers.shift) parts.push("Shift");
  if (modifiers.meta) parts.push("Win");

  if (parts.length === 0) {
    return null;
  }

  parts.push(normalizedKey);
  return parts.join("+");
}

export function formatShortcutForDisplay(shortcut: string): string {
  if (!shortcut.trim()) return "Não definido";
  return shortcut
    .split("+")
    .map((part) => {
      const clean = part.trim();
      if (clean === "Space") return "Espaço";
      if (clean === "Escape") return "Esc";
      if (clean === "ContextMenu" || clean === "Menu") return "Menu";
      return clean;
    })
    .join(" + ");
}

export function canonicalizeShortcut(shortcut: string): string {
  const tokens = shortcut
    .split("+")
    .map((t) => t.trim())
    .filter(Boolean);
  const modSet = new Set<string>();
  let primary = "";

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "ctrl" || lower === "control" || lower === "commandorcontrol") modSet.add("Ctrl");
    else if (lower === "alt" || lower === "option") modSet.add("Alt");
    else if (lower === "shift") modSet.add("Shift");
    else if (lower === "win" || lower === "meta" || lower === "super") modSet.add("Win");
    else if (lower === "espaço" || lower === "space") primary = "Space";
    else if (lower === "menu" || lower === "contextmenu") primary = "Menu";
    else primary = normalizeShortcutKeyName(token) ?? token;
  }

  const orderedMods = MODIFIER_ORDER.filter((m) => modSet.has(m));
  return primary ? [...orderedMods, primary].join("+") : orderedMods.join("+");
}

/**
 * Converts a canonical shortcut (e.g. "Ctrl+Alt+Space", "Alt+Space", "Ctrl+Menu")
 * into the accelerator string accepted by `tauri-plugin-global-shortcut` v2.
 */
export function toTauriGlobalShortcutAccelerator(shortcut: string): string | null {
  const canonical = canonicalizeShortcut(shortcut);
  if (!canonical) return null;

  const parts = canonical.split("+");
  if (parts.length < 2) return null;

  const mapped = parts.map((part) => {
    switch (part) {
      case "Ctrl":
        return "Control";
      case "Alt":
        return "Alt";
      case "Shift":
        return "Shift";
      case "Win":
        return "Super";
      case "Menu":
        return "ContextMenu";
      case "Space":
        return "Space";
      default:
        return part;
    }
  });

  return mapped.join("+");
}

/**
 * Matches a browser KeyboardEvent against a configured canonical shortcut string.
 */
export function matchesKeyboardShortcutEvent(
  event: Pick<KeyboardEvent, "ctrlKey" | "altKey" | "shiftKey" | "metaKey" | "key">,
  shortcut: string,
): boolean {
  const expected = canonicalizeShortcut(shortcut);
  if (!expected) return false;
  const actual = buildShortcutString(
    {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
    },
    event.key,
  );
  return actual !== null && actual === expected;
}

export function evaluateShortcutConflict(shortcut: string): ShortcutConflictInfo {
  const canonical = canonicalizeShortcut(shortcut);
  if (!canonical) {
    return {
      severity: "warning",
      reason: "Nenhum atalho global configurado.",
      suggestion: "Grave uma combinação como Ctrl + Alt + Espaço.",
    };
  }

  const known = KNOWN_WINDOWS_CONFLICTS[canonical];
  if (known) {
    return known;
  }

  const parts = canonical.split("+");
  const hasModifier = parts.some((p) => (MODIFIER_ORDER as readonly string[]).includes(p));
  if (!hasModifier || parts.length < 2) {
    return {
      severity: "high",
      reason: "Atalhos globais precisam incluir pelo menos um modificador (Ctrl, Alt ou Shift).",
      suggestion: "Combine Ctrl + Alt com uma tecla principal.",
    };
  }

  if (parts.length === 2 && parts[0] === "Shift") {
    return {
      severity: "warning",
      reason: "Usar apenas Shift com uma tecla interfere na digitação normal.",
      suggestion: "Adicione Ctrl ou Alt à combinação.",
    };
  }

  return {
    severity: "none",
    reason:
      "Sem conflito conhecido na lista local. A disponibilidade definitiva no Windows depende da confirmação pelo backend nativo.",
  };
}

export function getActionTypeLabel(type: ActionType): string {
  switch (type) {
    case "open-url":
      return "Abrir URL";
    case "keyboard-shortcut":
      return "Atalho de teclado";
    case "system-tool":
      return "Ferramenta do sistema";
    case "open-directory":
      return "Abrir diretório";
    case "custom-command":
      return "Comando personalizado";
    case "global-search":
      return "Pesquisa global";
    case "empty":
      return "Posição livre";
  }
}
