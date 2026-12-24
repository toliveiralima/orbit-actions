/**
 * Saturnus Prompt Engine — 100% local, deterministic template interpolation,
 * structural prompt diagnostics, sensitive data detection, and contextual
 * assistant instruction preparation. Never invents fake AI outputs.
 */

export type PromptBuilderMode = "quick" | "guided" | "advanced";

export type PromptStyleTone = "direto" | "tecnico" | "didatico" | "criativo" | "executivo";

export type PromptOutputFormat =
  | "lista"
  | "tabela"
  | "texto"
  | "passo-a-passo"
  | "codigo"
  | "json"
  | "markdown";

export interface PromptBuilderState {
  mode: PromptBuilderMode;
  objective: string;
  role: string;
  context: string;
  audience: string;
  expectedOutcome: string;
  format: PromptOutputFormat | "";
  constraints: string;
  negativeInstructions: string;
  references: string;
  successCriteria: string;
  personalInstructions: string;
  projectContext: string;
  tone: PromptStyleTone;
  creativity: "baixa" | "equilibrada" | "alta";
  outputInEnglish: boolean;
  targetTool: string;
  selectedText: string;
}

export interface PromptTemplateVariable {
  name: string;
  label: string;
  required: boolean;
  defaultValue?: string;
  placeholder?: string;
}

export interface SensitiveDataWarning {
  kind: "email" | "cpf" | "api-key" | "token" | "phone" | "password";
  label: string;
  sample: string;
}

export interface PromptDiagnosticItem {
  id: string;
  label: string;
  status: "present" | "recommended" | "optional";
  detail: string;
  quickFixField?: keyof PromptBuilderState;
  quickFixQuestion?: string;
}

export interface PromptDiagnosticReport {
  completenessPercent: number;
  items: PromptDiagnosticItem[];
  clarifyingQuestions: string[];
  sensitiveWarnings: SensitiveDataWarning[];
}

const VARIABLE_REGEX = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const KNOWN_VARIABLE_LABELS: Record<string, string> = {
  objetivo: "Objetivo",
  especialidade: "Especialidade / Papel",
  contexto: "Contexto",
  publico: "Público-alvo",
  restricoes: "Restrições",
  formato: "Formato esperado",
  idioma: "Idioma",
  criterios: "Critérios de sucesso",
  texto_selecionado: "Texto selecionado",
  data_atual: "Data atual",
  hora_atual: "Hora atual",
  aplicativo_ativo: "Aplicativo ativo",
  nome_projeto: "Nome do projeto",
  conteudo_copiado: "Conteúdo copiado",
};

/**
 * Extracts all unique {{variable}} placeholders from a template string safely.
 * Never evaluates JavaScript, shell commands, or expressions.
 */
export function extractTemplateVariables(template: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  VARIABLE_REGEX.lastIndex = 0;
  while ((match = VARIABLE_REGEX.exec(template)) !== null) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      found.push(name);
    }
  }
  return found;
}

export function getVariableFriendlyLabel(varName: string): string {
  return (
    KNOWN_VARIABLE_LABELS[varName] ??
    varName.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}

export function getAutoSystemVariables(context?: {
  activeApp?: string;
  projectName?: string;
}): Record<string, string> {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    data_atual: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    hora_atual: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    aplicativo_ativo: context?.activeApp ?? "Saturnus Actio",
    nome_projeto: context?.projectName ?? "",
  };
}

/**
 * Deterministically substitutes {{variable}} tokens using literal string replacement.
 * Reports any unfilled variables cleanly without executing code.
 */
export function renderPromptTemplate(
  template: string,
  values: Record<string, string>,
  defaults: Record<string, string> = {},
): { rendered: string; missingVariables: string[] } {
  const missing = new Set<string>();
  const rendered = template.replace(VARIABLE_REGEX, (fullMatch, rawName: string) => {
    const provided = values[rawName]?.trim();
    if (provided) return provided;
    const fallback = defaults[rawName]?.trim();
    if (fallback) return fallback;
    missing.add(rawName);
    return fullMatch;
  });

  return {
    rendered,
    missingVariables: Array.from(missing),
  };
}

/**
 * Scans prompt text locally for potentially sensitive patterns (P28)
 * before the user copies or sends it to an external AI browser tool.
 */
export function detectSensitiveData(text: string): SensitiveDataWarning[] {
  const warnings: SensitiveDataWarning[] = [];
  if (!text.trim()) return warnings;

  const patterns: Array<{
    kind: SensitiveDataWarning["kind"];
    label: string;
    regex: RegExp;
  }> = [
    {
      kind: "api-key",
      label: "Possível chave de API (sk- / AIza / ghp_)",
      regex: /\b(?:sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,})\b/,
    },
    {
      kind: "token",
      label: "Possível token Bearer / JWT",
      regex: /\b(?:Bearer\s+[A-Za-z0-9\-._~+/]+=*|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/,
    },
    {
      kind: "password",
      label: "Possível senha declarada no texto",
      regex: /\b(?:senha|password|passwd|secret)\s*[:=]\s*\S{4,}/i,
    },
    {
      kind: "cpf",
      label: "Possível número de CPF",
      regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
    },
    {
      kind: "email",
      label: "Endereço de e-mail pessoal/corporativo",
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
    },
    {
      kind: "phone",
      label: "Número de telefone",
      regex: /(?:\+55\s?)?\(?\d{2}\)?\s?9?\d{4}-\d{4}\b/,
    },
  ];

  for (const p of patterns) {
    const m = text.match(p.regex);
    if (m) {
      const sample = m[0].length > 14 ? `${m[0].slice(0, 6)}…${m[0].slice(-4)}` : m[0];
      warnings.push({ kind: p.kind, label: p.label, sample });
    }
  }

  return warnings;
}

const FORMAT_LABELS: Record<PromptOutputFormat, string> = {
  lista: "Lista estruturada com tópicos objetivos",
  tabela: "Tabela comparativa organizada em colunas claras",
  texto: "Texto corrido bem estruturado em parágrafos curtos",
  "passo-a-passo": "Guia numerado passo a passo",
  codigo: "Código limpo e comentado com explicação objetiva",
  json: "JSON válido seguindo esquema explícito",
  markdown: "Documento em Markdown com seções e títulos",
};

const TONE_LABELS: Record<PromptStyleTone, string> = {
  direto: "Objetivo e direto ao ponto",
  tecnico: "Técnico, preciso e fundamentado",
  didatico: "Didático, claro e acessível",
  criativo: "Criativo e exploratório",
  executivo: "Executivo, conciso e orientado a decisão",
};

/**
 * Deterministic prompt assembly (P01, P02, P11, P13, P21, P22, P24, P25, P30, P34).
 * Transparently organizes user fields into a clear structured prompt.
 */
export function buildDeterministicPrompt(state: PromptBuilderState): string {
  const sections: string[] = [];

  if (state.role.trim()) {
    sections.push(`Papel / Especialidade:\nAtue como ${state.role.trim()}.`);
  }

  if (state.objective.trim()) {
    sections.push(`Objetivo:\n${state.objective.trim()}`);
  }

  if (state.projectContext.trim()) {
    sections.push(`Contexto do projeto:\n${state.projectContext.trim()}`);
  }

  if (state.context.trim()) {
    sections.push(`Contexto adicional:\n${state.context.trim()}`);
  }

  if (state.audience.trim()) {
    sections.push(`Público-alvo:\n${state.audience.trim()}`);
  }

  if (state.expectedOutcome.trim()) {
    sections.push(`Resultado esperado:\n${state.expectedOutcome.trim()}`);
  }

  if (state.selectedText.trim()) {
    sections.push(`Conteúdo de referência fornecido:\n"""\n${state.selectedText.trim()}\n"""`);
  }

  if (state.references.trim()) {
    sections.push(`Referências:\n${state.references.trim()}`);
  }

  const formatLine = state.format ? FORMAT_LABELS[state.format] : "";
  if (formatLine) {
    sections.push(`Formato de saída:\n${formatLine}.`);
  }

  if (state.constraints.trim() || state.negativeInstructions.trim()) {
    const rules: string[] = [];
    if (state.constraints.trim()) rules.push(state.constraints.trim());
    if (state.negativeInstructions.trim()) {
      rules.push(`Evitar explicitamente: ${state.negativeInstructions.trim()}`);
    }
    sections.push(`Restrições e limites:\n${rules.join("\n")}`);
  }

  if (state.successCriteria.trim()) {
    sections.push(`Critérios de sucesso:\n${state.successCriteria.trim()}`);
  }

  if (state.personalInstructions.trim()) {
    sections.push(`Preferências pessoais:\n${state.personalInstructions.trim()}`);
  }

  const styleLines: string[] = [];
  styleLines.push(`Tom: ${TONE_LABELS[state.tone]}.`);
  if (state.mode === "advanced") {
    styleLines.push(`Nível de criatividade: ${state.creativity}.`);
  }
  if (state.outputInEnglish) {
    styleLines.push("Idioma da resposta: responda inteiramente em inglês natural e profissional (English).");
  }
  if (state.targetTool && state.targetTool !== "generico") {
    styleLines.push(`Adaptação de estrutura: otimizado para revisão no destino ${state.targetTool}.`);
  }

  if (sections.length > 0) {
    sections.push(`Estilo e idioma:\n${styleLines.join(" ")}`);
  }

  return sections.join("\n\n").trim();
}

/**
 * Deterministically enhances a raw free-text prompt by organizing it into
 * explicit sections without inventing fake facts (P02).
 */
export function improvePromptStructure(rawPrompt: string): string {
  const trimmed = rawPrompt.trim();
  if (!trimmed) return "";

  if (trimmed.includes("Objetivo:") && trimmed.includes("Formato de saída:")) {
    return trimmed;
  }

  return [
    `Objetivo:\n${trimmed}`,
    "Requisitos de clareza:\n- Responda de forma estruturada e objetiva.\n- Indique eventuais premissas ou informações ausentes antes de concluir.",
    "Formato de saída:\n- Organize a resposta em tópicos claros com exemplos práticos quando aplicável.",
  ].join("\n\n");
}

/**
 * Evaluates structural completeness of a prompt (Tela 14 — P09, P10, P31).
 * Explicitly measures structural fields present, never promising AI answer quality.
 */
export function diagnosePromptStructure(
  state: PromptBuilderState,
  language: "pt-BR" | "en-US" = "pt-BR",
): PromptDiagnosticReport {
  const isEn = language === "en-US";
  const rawText = buildDeterministicPrompt(state) || state.objective;
  const isSimpleTask = state.objective.trim().length > 0 && state.objective.trim().length < 55 && state.mode === "quick";

  const items: PromptDiagnosticItem[] = [
    {
      id: "objective",
      label: isEn ? "Goal defined" : "Objetivo definido",
      status: state.objective.trim().length >= 8 ? "present" : "recommended",
      detail: state.objective.trim()
        ? isEn
          ? "Main task is clearly described."
          : "A tarefa principal está descrita."
        : isEn
          ? "Clearly describe what you want to produce or solve."
          : "Descreva claramente o que você deseja produzir ou resolver.",
      quickFixField: "objective",
      quickFixQuestion: isEn
        ? "What is the main outcome you need right now?"
        : "Qual é o resultado principal que você precisa agora?",
    },
    {
      id: "context",
      label: isEn ? "Context provided" : "Contexto informado",
      status: state.context.trim() || state.projectContext.trim() ? "present" : isSimpleTask ? "optional" : "recommended",
      detail:
        state.context.trim() || state.projectContext.trim()
          ? isEn
            ? "Background context is included."
            : "Há contexto para situar a tarefa."
          : isEn
            ? "Adding scenario or background reduces generic answers."
            : "Adicionar cenário ou ambiente reduz respostas genéricas.",
      quickFixField: "context",
      quickFixQuestion: isEn
        ? "Which project, scenario, or setting will this be used in?"
        : "Em qual projeto, cenário ou situação isso será usado?",
    },
    {
      id: "audience",
      label: isEn ? "Audience defined" : "Público-alvo definido",
      status: state.audience.trim() ? "present" : isSimpleTask ? "optional" : "recommended",
      detail: state.audience.trim()
        ? isEn
          ? `Tailored for: ${state.audience.trim()}.`
          : `Direcionado para: ${state.audience.trim()}.`
        : isEn
          ? "Naming the audience calibrates vocabulary and depth."
          : "Indicar para quem é a resposta ajuda a ajustar vocabulário e profundidade.",
      quickFixField: "audience",
      quickFixQuestion: isEn
        ? "Who will read or use this output?"
        : "Quem vai ler ou utilizar este resultado?",
    },
    {
      id: "format",
      label: state.format
        ? isEn
          ? "Format defined"
          : "Formato definido"
        : isEn
          ? "Format missing"
          : "Falta o formato",
      status: state.format ? "present" : "recommended",
      detail: state.format
        ? isEn
          ? `Selected format: ${state.format}.`
          : `Formato selecionado: ${state.format}.`
        : isEn
          ? "Pick whether you prefer bullets, table, prose, step-by-step, or code."
          : "Escolha se prefere lista, tabela, texto, passo a passo ou código.",
      quickFixField: "format",
      quickFixQuestion: isEn
        ? "How would you like the output formatted (list, table, prose, or code)?"
        : "Como quer receber a resposta (lista, tabela, texto ou código)?",
    },
    {
      id: "constraints",
      label: isEn ? "Limits & rules" : "Restrições e limites",
      status: state.constraints.trim() || state.negativeInstructions.trim() ? "present" : "optional",
      detail:
        state.constraints.trim() || state.negativeInstructions.trim()
          ? isEn
            ? "Explicit guardrails included."
            : "Restrições explícitas incluídas."
          : isEn
            ? "Optional: add length limits, things to avoid, or strict rules."
            : "Opcional: informe tamanho máximo, o que evitar ou padrões obrigatórios.",
      quickFixField: "constraints",
      quickFixQuestion: isEn
        ? "Is there anything to avoid or a length limit?"
        : "Existe algo que deve ser evitado ou um limite de tamanho?",
    },
    {
      id: "criteria",
      label: isEn ? "Success criteria" : "Critérios de sucesso",
      status: state.successCriteria.trim() || state.expectedOutcome.trim() ? "present" : "optional",
      detail:
        state.successCriteria.trim() || state.expectedOutcome.trim()
          ? isEn
            ? "Expected quality criteria filled."
            : "Critério de resultado esperado preenchido."
          : isEn
            ? "Optional: specify what makes the answer feel complete."
            : "Opcional: defina como avaliar se a resposta atendeu à necessidade.",
      quickFixField: "successCriteria",
    },
  ];

  const coreChecks = items.filter((item) => item.status !== "optional");
  const corePresent = coreChecks.filter((item) => item.status === "present").length;
  const optionalPresent = items.filter((item) => item.status === "present" && (item.id === "constraints" || item.id === "criteria")).length;
  const baseRatio = coreChecks.length > 0 ? corePresent / coreChecks.length : 1;
  const completenessPercent = Math.min(100, Math.round(baseRatio * 85 + optionalPresent * 7.5));

  const clarifyingQuestions = items
    .filter((item) => item.status === "recommended" && item.quickFixQuestion)
    .map((item) => item.quickFixQuestion!);

  return {
    completenessPercent,
    items,
    clarifyingQuestions,
    sensitiveWarnings: detectSensitiveData(rawText),
  };
}

export type ContextualAssistantActionId =
  | "improve-prompt"
  | "create-prompt"
  | "rewrite"
  | "translate"
  | "summarize"
  | "explain"
  | "fix-grammar"
  | "library";

export interface ContextualAssistantSlot {
  id: ContextualAssistantActionId;
  label: string;
  clock: string;
  angleDeg: number;
  description: string;
}

export const CONTEXTUAL_ASSISTANT_SLOTS: readonly ContextualAssistantSlot[] = [
  {
    id: "improve-prompt",
    label: "Melhorar",
    clock: "12h",
    angleDeg: -90,
    description: "Organiza e melhora a estrutura de um prompt existente.",
  },
  {
    id: "create-prompt",
    label: "Criar",
    clock: "1h30",
    angleDeg: -45,
    description: "Transforma uma ideia curta em um prompt estruturado.",
  },
  {
    id: "rewrite",
    label: "Reescrever",
    clock: "3h",
    angleDeg: 0,
    description: "Reescreve o texto selecionado com mais clareza e fluidez.",
  },
  {
    id: "translate",
    label: "Traduzir",
    clock: "4h30",
    angleDeg: 45,
    description: "Prepara instrução de tradução preservando contexto e termos técnicos.",
  },
  {
    id: "summarize",
    label: "Resumir",
    clock: "6h",
    angleDeg: 90,
    description: "Condensa pontos principais do trecho selecionado em tópicos.",
  },
  {
    id: "explain",
    label: "Explicar",
    clock: "7h30",
    angleDeg: 135,
    description: "Explica conceitos, código ou trechos complexos de forma didática.",
  },
  {
    id: "fix-grammar",
    label: "Corrigir",
    clock: "9h",
    angleDeg: 180,
    description: "Revisa ortografia, gramática e pontuação mantendo o tom original.",
  },
  {
    id: "library",
    label: "Modelos",
    clock: "10h30",
    angleDeg: 225,
    description: "Abre a biblioteca local de modelos de prompts.",
  },
];

/**
 * Prepares a deterministic instruction for the chosen AI tool when no local/external
 * LLM engine is active (Tela 03 — never fabricates AI answers).
 */
export function buildContextualAssistantInstruction(
  actionId: ContextualAssistantActionId,
  selectedText: string,
): string {
  const content = selectedText.trim();
  const block = content ? `\n\nTexto selecionado:\n"""\n${content}\n"""` : "\n\n[Cole aqui o texto selecionado]";

  switch (actionId) {
    case "improve-prompt":
      return `Reestruture o prompt abaixo para torná-lo mais claro, específico e com formato de saída explícito, sem inventar requisitos que não foram pedidos:${block}`;
    case "create-prompt":
      return `Com base na intenção abaixo, crie um prompt completo com objetivo, contexto, restrições e formato de saída esperado:${block}`;
    case "rewrite":
      return `Reescreva o texto abaixo melhorando clareza, concisão e ritmo, preservando o significado original:${block}`;
    case "translate":
      return `Traduza o texto abaixo (se estiver em português, traduza para inglês natural; se estiver em inglês, traduza para português brasileiro) preservando termos técnicos:${block}`;
    case "summarize":
      return `Resuma o conteúdo abaixo em até 5 tópicos objetivos destacando decisões, fatos e próximos passos:${block}`;
    case "explain":
      return `Explique o conteúdo abaixo de forma clara e didática, detalhando cada parte importante com um exemplo prático:${block}`;
    case "fix-grammar":
      return `Corrija erros de ortografia, gramática, concordância e pontuação no texto abaixo mantendo o tom original e liste brevemente o que foi ajustado:${block}`;
    case "library":
      return "Abrir Biblioteca de Prompts do Saturnus Actio.";
  }
}

export function createInitialPromptBuilderState(): PromptBuilderState {
  return {
    mode: "guided",
    objective: "",
    role: "",
    context: "",
    audience: "",
    expectedOutcome: "",
    format: "",
    constraints: "",
    negativeInstructions: "",
    references: "",
    successCriteria: "",
    personalInstructions: "",
    projectContext: "",
    tone: "direto",
    creativity: "equilibrada",
    outputInEnglish: false,
    targetTool: "ChatGPT",
    selectedText: "",
  };
}
