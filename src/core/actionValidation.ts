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

export function validateActionConfig(
  action: RingActionConfig,
  lang: "pt-BR" | "en-US" = "pt-BR",
): ActionValidationResult {
  const issues: ValidationIssue[] = [];
  const t = (pt: string, en: string) => (lang === "en-US" ? en : pt);

  if (action.type === "empty") {
    return { valid: true, issues: [] };
  }

  const label = action.label.trim();
  if (!label) {
    issues.push({
      field: "label",
      message: t("O nome da ação é obrigatório.", "Action label is required."),
      suggestion: t(
        "Informe um rótulo curto (ex.: Copiar, Abrir projeto).",
        "Enter a short label (e.g. Copy, Open project).",
      ),
    });
  } else if (label.length > 22) {
    issues.push({
      field: "label",
      message: t(
        "O nome ultrapassa 22 caracteres e pode ser truncado no anel.",
        "Label exceeds 22 characters and may be truncated in the ring.",
      ),
      suggestion: t(
        "Use 1 ou 2 palavras curtas para leitura rápida.",
        "Use 1 or 2 short words for quick scanning.",
      ),
    });
  }

  const target = action.target.trim();

  switch (action.type) {
    case "open-url": {
      if (!target) {
        issues.push({
          field: "target",
          message: t(
            "Informe uma URL válida ou 'clipboard' para abrir links copiados.",
            "Enter a valid URL or 'clipboard' to open copied links.",
          ),
          suggestion: t("Exemplo: https://example.com", "Example: https://example.com"),
        });
      } else if (!isValidSafeHttpUrl(target)) {
        issues.push({
          field: "target",
          message: t(
            "Apenas endereços http://, https://, www. ou 'clipboard' são permitidos.",
            "Only http://, https://, www., or 'clipboard' addresses are allowed.",
          ),
          suggestion: t(
            "Protocolos como javascript: ou file:// são bloqueados por segurança.",
            "Protocols like javascript: or file:// are blocked for safety.",
          ),
        });
      }
      break;
    }

    case "keyboard-shortcut": {
      if (!target) {
        issues.push({
          field: "target",
          message: t(
            "Informe o atalho de teclado a ser enviado.",
            "Enter the keyboard shortcut to send.",
          ),
          suggestion: t(
            "Exemplo: Ctrl+C, Ctrl+Shift+S ou Alt+Tab.",
            "Example: Ctrl+C, Ctrl+Shift+S, or Alt+Tab.",
          ),
        });
      } else if (CONTROL_CHAR_REGEX.test(target) || target.length > 40) {
        issues.push({
          field: "target",
          message: t("Formato de atalho inválido.", "Invalid shortcut format."),
          suggestion: t(
            "Combine modificadores (Ctrl, Alt, Shift) com uma tecla principal.",
            "Combine modifiers (Ctrl, Alt, Shift) with a primary key.",
          ),
        });
      }
      break;
    }

    case "system-tool": {
      if (!target) {
        issues.push({
          field: "target",
          message: t("Selecione uma ferramenta do sistema.", "Select a system tool."),
          suggestion: t(
            "Escolha Bloco de Notas, Ferramenta de Captura ou Explorador.",
            "Choose Notepad, Snipping Tool, or File Explorer.",
          ),
        });
      }
      break;
    }

    case "open-directory": {
      if (!target) {
        issues.push({
          field: "target",
          message: t(
            "Informe o caminho da pasta a ser aberta.",
            "Enter the folder path to open.",
          ),
          suggestion: t(
            "Exemplo: %USERPROFILE%\\Documents ou %USERPROFILE%\\Downloads.",
            "Example: %USERPROFILE%\\Documents or %USERPROFILE%\\Downloads.",
          ),
        });
      } else if (
        CONTROL_CHAR_REGEX.test(target) ||
        (!WINDOWS_PATH_REGEX.test(target) && !UNIX_OR_HOME_PATH_REGEX.test(target))
      ) {
        issues.push({
          field: "target",
          message: t(
            "Caminho de diretório fora do formato esperado.",
            "Directory path is not in an expected format.",
          ),
          suggestion: t(
            "Use uma pasta do sistema (ex.: %USERPROFILE%\\Documents) ou selecione uma pasta local.",
            "Use a system folder (e.g. %USERPROFILE%\\Documents) or select a local path.",
          ),
        });
      }
      break;
    }

    case "custom-command": {
      let cleanedTarget = target.trim();
      while (cleanedTarget.startsWith('"')) cleanedTarget = cleanedTarget.slice(1);
      while (cleanedTarget.endsWith('"')) cleanedTarget = cleanedTarget.slice(0, -1);
      cleanedTarget = cleanedTarget.trim();
      const baseName = cleanedTarget.split(/[\\/]/).pop()?.toLowerCase() ?? "";
      if (!cleanedTarget) {
        issues.push({
          field: "target",
          message: t(
            "Informe o executável ou comando permitido.",
            "Enter an allowed executable or command.",
          ),
          suggestion: t(
            "Defina apenas o caminho do executável e separe argumentos no campo abaixo.",
            "Provide only the executable path and keep arguments in the field below.",
          ),
        });
      } else if (CONTROL_CHAR_REGEX.test(cleanedTarget) || cleanedTarget.length > 260) {
        issues.push({
          field: "target",
          message: t(
            "O comando contém caracteres de controle ou excede 260 caracteres.",
            "Command contains control characters or exceeds 260 characters.",
          ),
          suggestion: t(
            "Remova quebras de linha ou encurte o caminho do executável.",
            "Remove line breaks or shorten the executable path.",
          ),
        });
      } else if (SHELL_META_REGEX.test(cleanedTarget)) {
        issues.push({
          field: "target",
          message: t(
            "Operadores de encadeamento de shell (|, &, ;, >, <, `, $, ^) não são permitidos.",
            "Shell chaining operators (|, &, ;, >, <, `, $, ^) are not allowed.",
          ),
          suggestion: t(
            "Informe apenas o binário principal sem encadeamento de shell.",
            "Enter only the main executable without shell chaining.",
          ),
        });
      } else if (BLOCKED_SHELL_EXECUTABLES.has(baseName)) {
        issues.push({
          field: "target",
          message: t(
            "Interpretadores de shell (cmd, powershell, pwsh, wscript, cscript, mshta) são bloqueados por segurança.",
            "Shell interpreters (cmd, powershell, pwsh, wscript, cscript, mshta) are blocked for safety.",
          ),
          suggestion: t(
            "Aponte diretamente para o aplicativo ou utilitário desejado.",
            "Point directly to the target application or utility.",
          ),
        });
      }

      const params = action.parameters.trim();
      if (params && (CONTROL_CHAR_REGEX.test(params) || SHELL_META_REGEX.test(params))) {
        issues.push({
          field: "parameters",
          message: t(
            "Parâmetros contêm caracteres de controle ou operadores de shell bloqueados.",
            "Parameters contain control characters or blocked shell operators.",
          ),
          suggestion: t(
            "Informe apenas argumentos diretos sem |, &, ;, >, <, `, $ ou ^.",
            "Enter direct arguments only without |, &, ;, >, <, `, $, or ^.",
          ),
        });
      }
      break;
    }

    case "global-search": {
      if (!target) {
        issues.push({
          field: "target",
          message: t("Defina o escopo de pesquisa.", "Set the search scope."),
          suggestion: t(
            "Exemplo: Janela ativa (Ctrl+F) ou Pesquisa do Windows.",
            "Example: Active window (Ctrl+F) or Windows Search.",
          ),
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

export function evaluateShortcutConflict(
  shortcut: string,
  lang: "pt-BR" | "en-US" = "pt-BR",
): ShortcutConflictInfo {
  const t = (pt: string, en: string) => (lang === "en-US" ? en : pt);
  const canonical = canonicalizeShortcut(shortcut);
  if (!canonical) {
    return {
      severity: "warning",
      reason: t("Nenhum atalho global configurado.", "No global shortcut configured."),
      suggestion: t(
        "Grave uma combinação como Ctrl + Alt + Espaço.",
        "Record a combination like Ctrl + Alt + Space.",
      ),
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
      reason: t(
        "Atalhos globais precisam incluir pelo menos um modificador (Ctrl, Alt ou Shift).",
        "Global shortcuts must include at least one modifier (Ctrl, Alt, or Shift).",
      ),
      suggestion: t(
        "Combine Ctrl + Alt com uma tecla principal.",
        "Combine Ctrl + Alt with a primary key.",
      ),
    };
  }

  if (parts.length === 2 && parts[0] === "Shift") {
    return {
      severity: "warning",
      reason: t(
        "Usar apenas Shift com uma tecla interfere na digitação normal.",
        "Using Shift alone with a key interferes with normal typing.",
      ),
      suggestion: t(
        "Adicione Ctrl ou Alt à combinação.",
        "Add Ctrl or Alt to the combination.",
      ),
    };
  }

  return {
    severity: "none",
    reason: t(
      "Sem conflito conhecido na lista local. A disponibilidade definitiva no Windows depende da confirmação pelo backend nativo.",
      "No known conflict in the local list. Final availability on Windows depends on confirmation by the native backend.",
    ),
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
