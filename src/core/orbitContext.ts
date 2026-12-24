export type ContextContentKind =
  | "empty"
  | "link"
  | "number"
  | "file"
  | "folder"
  | "code"
  | "text";

export interface ContextSuggestion {
  id: string;
  labelPt: string;
  labelEn: string;
  actionKind: "copy" | "prompt" | "calculate" | "info";
  promptPrefixPt?: string;
  promptPrefixEn?: string;
}

export interface OrbitContextEvaluation {
  kind: ContextContentKind;
  labelPt: string;
  labelEn: string;
  suggestions: ContextSuggestion[];
}

const URL_RE = /^(https?:\/\/|www\.)\S+$/i;
const NUMBER_EXPR_RE = /^[\d\s.,+\-*/()%]+$/;
const WINDOWS_FILE_RE = /^([a-zA-Z]:\\|%[A-Z0-9_]+%\\).+\.[a-zA-Z0-9]{1,8}$/;
const WINDOWS_FOLDER_RE = /^([a-zA-Z]:\\|%[A-Z0-9_]+%\\)[^.]+$/;
const CODE_DECL_RE = /\b(?:function\s+\w|const\s+\w+\s*=|fn\s+\w+\()/;
const HTML_TAG_RE = /<[a-zA-Z]\w*(?:\s[^<>]{0,80})?>/;

function hasCodeHints(text: string): boolean {
  if (CODE_DECL_RE.test(text) || text.includes("=> {") || HTML_TAG_RE.test(text)) {
    return true;
  }
  return text.split("\n").some((line) => {
    const trimmed = line.trim();
    return trimmed.startsWith("import ") && trimmed.includes(" from ");
  });
}

/**
 * Deterministic Saturnus Context classifier (V5.0 Section 12).
 * Only analyzes content explicitly provided by the user (Level 3) or requested selection (Level 4).
 * Never reads external apps or documents silently.
 */
export function evaluateOrbitContext(rawInput: string): OrbitContextEvaluation {
  const input = rawInput.trim();
  if (!input) {
    return {
      kind: "empty",
      labelPt: "Nenhum conteúdo fornecido",
      labelEn: "No content provided",
      suggestions: [],
    };
  }

  if (URL_RE.test(input)) {
    return {
      kind: "link",
      labelPt: "Link HTTP/HTTPS",
      labelEn: "HTTP/HTTPS Link",
      suggestions: [
        { id: "ctx-copy-link", labelPt: "Copiar endereço limpo", labelEn: "Copy clean URL", actionKind: "copy" },
        {
          id: "ctx-summarize-link",
          labelPt: "Preparar prompt de resumo",
          labelEn: "Prepare summary prompt",
          actionKind: "prompt",
          promptPrefixPt: "Analise e resuma os pontos principais desta referência:",
          promptPrefixEn: "Analyze and summarize the key points of this reference:",
        },
      ],
    };
  }

  if (NUMBER_EXPR_RE.test(input) && /\d/.test(input)) {
    return {
      kind: "number",
      labelPt: "Número / Expressão",
      labelEn: "Number / Expression",
      suggestions: [
        { id: "ctx-calc", labelPt: "Calcular / Converter offline", labelEn: "Calculate / Convert offline", actionKind: "calculate" },
        { id: "ctx-copy-num", labelPt: "Copiar valor", labelEn: "Copy value", actionKind: "copy" },
      ],
    };
  }

  if (WINDOWS_FILE_RE.test(input)) {
    return {
      kind: "file",
      labelPt: "Caminho de arquivo",
      labelEn: "File path",
      suggestions: [
        { id: "ctx-copy-path", labelPt: "Copiar caminho", labelEn: "Copy path", actionKind: "copy" },
        { id: "ctx-file-info", labelPt: "Inspecionar nome e extensão", labelEn: "Inspect name & extension", actionKind: "info" },
      ],
    };
  }

  if (WINDOWS_FOLDER_RE.test(input)) {
    return {
      kind: "folder",
      labelPt: "Pasta local",
      labelEn: "Local folder",
      suggestions: [
        { id: "ctx-copy-folder", labelPt: "Copiar caminho da pasta", labelEn: "Copy folder path", actionKind: "copy" },
        { id: "ctx-folder-info", labelPt: "Usar em automação ou atalho", labelEn: "Use in automation or shortcut", actionKind: "info" },
      ],
    };
  }

  if (hasCodeHints(input)) {
    return {
      kind: "code",
      labelPt: "Trecho de código",
      labelEn: "Code snippet",
      suggestions: [
        {
          id: "ctx-code-explain",
          labelPt: "Explicar código",
          labelEn: "Explain code",
          actionKind: "prompt",
          promptPrefixPt: "Explique passo a passo o que este código faz e possíveis riscos:",
          promptPrefixEn: "Explain step by step what this code does and potential edge cases:",
        },
        {
          id: "ctx-code-review",
          labelPt: "Revisar qualidade e segurança",
          labelEn: "Review quality & security",
          actionKind: "prompt",
          promptPrefixPt: "Faça uma revisão técnica objetiva de legibilidade, desempenho e segurança:",
          promptPrefixEn: "Perform an objective technical review for readability, performance, and security:",
        },
        {
          id: "ctx-code-doc",
          labelPt: "Documentar código",
          labelEn: "Document code",
          actionKind: "prompt",
          promptPrefixPt: "Escreva documentação concisa e exemplos de uso para este código:",
          promptPrefixEn: "Write concise documentation and usage examples for this code:",
        },
      ],
    };
  }

  return {
    kind: "text",
    labelPt: "Texto",
    labelEn: "Text",
    suggestions: [
      {
        id: "ctx-text-fix",
        labelPt: "Corrigir gramática e clareza",
        labelEn: "Fix grammar & clarity",
        actionKind: "prompt",
        promptPrefixPt: "Revise clareza, ortografia e fluidez preservando o sentido original:",
        promptPrefixEn: "Proofread clarity, grammar, and flow while keeping the original meaning:",
      },
      {
        id: "ctx-text-translate",
        labelPt: "Traduzir",
        labelEn: "Translate",
        actionKind: "prompt",
        promptPrefixPt: "Traduza de forma natural e fiel:",
        promptPrefixEn: "Translate naturally and accurately:",
      },
      {
        id: "ctx-text-summarize",
        labelPt: "Resumir em tópicos",
        labelEn: "Summarize in bullets",
        actionKind: "prompt",
        promptPrefixPt: "Resuma o texto abaixo em tópicos objetivos:",
        promptPrefixEn: "Summarize the text below in concise bullet points:",
      },
    ],
  };
}
